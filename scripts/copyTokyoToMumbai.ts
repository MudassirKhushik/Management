// scripts/copyTokyoToMumbai.ts
//
// Copies every row and every uploaded file from the Tokyo project to the
// Mumbai project. Run it yourself: npx tsx scripts/copyTokyoToMumbai.ts
//
// - Tokyo is only read, inside a read-only transaction.
// - Mumbai must be empty, apart from Super Admin logins made for testing. Those are
//   replaced by the logins from Tokyo.
// - The rows are written in one transaction, all or nothing.
// - Secrets are typed in when asked. They are not shown, saved or logged.

import { createInterface } from "node:readline";
import { Prisma, PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const TOKYO = "zzkkgsbbvhirtpqusnim";
const MUMBAI = "uozycdqfpkjgacpvapnc";
const BUCKET = "agency-media";
const TX = { timeout: 120_000, maxWait: 20_000 };

// Parents before children.
const TABLES = [
  "Agency", "User", "BankAccount", "Payment", "AgencySequence", "Vendor", "VendorPayment",
  "Package", "Inquiry", "Media",
  "PackageBooking", "HotelBooking", "TransportBooking", "FlightBooking", "VisaBooking",
  "HotelBookingEntry", "TransportSegment", "FlightSegment", "VisaEntry",
];
// Full image links are stored in these columns, so they carry the project's address.
const LINKS = [["Agency", "logoUrl"], ["Agency", "aboutImageUrl"], ["Media", "url"], ["Package", "imageUrl"]];

type StoredFile = { name: string; type: string | null };

function askSecret(question: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer.trim());
    });
    // Hide what is typed or pasted after the question itself has been printed.
    (rl as unknown as { _writeToOutput: () => void })._writeToOutput = () => {};
  });
}

function connect(url: string, project: string, label: string) {
  if (!url.includes(project)) throw new Error(`That is not the ${label} project's connection string.`);
  return new PrismaClient({ datasourceUrl: url });
}

async function count(db: Prisma.TransactionClient, table: string) {
  const [row] = await db.$queryRawUnsafe<{ n: number }[]>(`select count(*)::int as n from "${table}"`);
  return row.n;
}

async function assertEmpty(db: Prisma.TransactionClient) {
  for (const table of TABLES) {
    const rows = table === "User" ? await db.user.count({ where: { agencyId: { not: null } } }) : await count(db, table);
    if (rows > 0) {
      throw new Error(`Mumbai already has data in "${table}". Nothing was copied.`);
    }
  }
}

function readTokyo(tokyo: PrismaClient) {
  return tokyo.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("set transaction read only");
    const rows = new Map<string, string>();
    for (const table of TABLES) {
      const [row] = await tx.$queryRawUnsafe<{ data: string }[]>(
        `select coalesce(json_agg(t), '[]')::text as data from "${table}" t`
      );
      rows.set(table, row.data);
    }
    const files = await tx.$queryRawUnsafe<StoredFile[]>(
      `select name, metadata->>'mimetype' as type from storage.objects where bucket_id = $1 order by name`,
      BUCKET
    );
    return { rows, files };
  }, { ...TX, isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}

async function copyFiles(files: StoredFile[], mumbaiKey: string) {
  const bucket = createClient(`https://${MUMBAI}.supabase.co`, mumbaiKey).storage.from(BUCKET);
  for (const file of files) {
    const path = file.name.split("/").map(encodeURIComponent).join("/");
    const res = await fetch(`https://${TOKYO}.supabase.co/storage/v1/object/public/${BUCKET}/${path}`);
    if (!res.ok) throw new Error(`Could not download ${file.name} (${res.status}).`);
    const { error } = await bucket.upload(file.name, await res.arrayBuffer(), {
      contentType: file.type ?? undefined,
      upsert: true, // safe to run again after an interruption
    });
    if (error) throw new Error(`Could not upload ${file.name}: ${error.message}`);
  }
}

function writeMumbai(mumbai: PrismaClient, rows: Map<string, string>) {
  return mumbai.$transaction(async (tx) => {
    await assertEmpty(tx);
    await tx.user.deleteMany({ where: { isSuperAdmin: true, agencyId: null } });
    for (const [table, data] of rows) {
      const expected = (JSON.parse(data) as unknown[]).length;
      await tx.$executeRawUnsafe(
        `insert into "${table}" select * from json_populate_recordset(null::"${table}", $1::json)`,
        data
      );
      const copied = await count(tx, table);
      if (copied !== expected) throw new Error(`"${table}": expected ${expected} rows, got ${copied}.`);
      console.log(`  ${table}: ${copied}`);
    }
    for (const [table, column] of LINKS) {
      await tx.$executeRawUnsafe(
        `update "${table}" set "${column}" = replace("${column}", $1, $2) where "${column}" like '%' || $1 || '%'`,
        `${TOKYO}.supabase.co`,
        `${MUMBAI}.supabase.co`
      );
    }
  }, TX);
}

async function main() {
  console.log("Use the Session pooler connection strings (port 5432). Nothing you paste is shown.\n");
  const tokyo = connect(await askSecret("Tokyo connection string: "), TOKYO, "Tokyo");
  const mumbai = connect(await askSecret("Mumbai connection string: "), MUMBAI, "Mumbai");
  const mumbaiKey = await askSecret("Mumbai service_role key: ");

  try {
    await assertEmpty(mumbai);
    console.log("Reading Tokyo...");
    const { rows, files } = await readTokyo(tokyo);
    console.log(`Copying ${files.length} files...`);
    await copyFiles(files, mumbaiKey);
    console.log("Copying rows...");
    await writeMumbai(mumbai, rows);

    // Anything saved in Tokyo since it was read is not in Mumbai.
    const late: string[] = [];
    for (const [table, data] of rows) {
      if ((await count(tokyo, table)) !== (JSON.parse(data) as unknown[]).length) late.push(table);
    }
    if (late.length > 0) {
      console.log(`\nCopied, but Tokyo changed meanwhile in: ${late.join(", ")}. Do not switch the site. Ask for help first.`);
      return;
    }
    console.log("\nDone. Every table's row count matches Tokyo.");
  } finally {
    await Promise.all([tokyo.$disconnect(), mumbai.$disconnect()]);
  }
}

main().catch((error: Error) => {
  // Prisma connection errors name the host but never the password.
  console.error(`\nStopped: ${error.message}`);
  process.exit(1);
});
