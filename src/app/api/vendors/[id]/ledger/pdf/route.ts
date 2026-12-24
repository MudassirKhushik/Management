export const runtime = "nodejs";

import React from "react";
import { NextResponse } from "next/server";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { auth } from "@/auth";
import { VendorLedgerDocument } from "@/src/lib/pdf/VendorLedgerDocument";
import { prisma } from "@/src/lib/prisma";
import { getNextSequenceNumber } from "@/src/lib/sequenceHelpers";
import { todayInPakistan } from "@/src/lib/subscription";
import { dayParam } from "@/src/lib/validation";
import { getVendorLedger, ledgerForPeriod } from "@/src/lib/vendorHelpers";

// ?from=YYYY-MM-DD&to=YYYY-MM-DD, both optional.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const [vendor, agency] = await Promise.all([
    prisma.vendor.findFirst({ where: { id, agencyId } }),
    prisma.agency.findUnique({ where: { id: agencyId } }),
  ]);
  if (!vendor || !agency) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const query = new URL(req.url).searchParams;
  const from = dayParam(query.get("from"));
  const to = dayParam(query.get("to"));

  try {
    const { entries } = await getVendorLedger(agencyId, id);
    const statement = {
      ...ledgerForPeriod(entries, from, to),
      from,
      to,
      printedOn: todayInPakistan(),
      ledgerNumber: await getNextSequenceNumber(agencyId, "ledger"),
    };
    const document = React.createElement(VendorLedgerDocument, { vendor, agency, statement });
    const pdf = await renderToBuffer(document as unknown as React.ReactElement<DocumentProps>);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="ledger-${vendor.vendorCode ?? id}.pdf"`,
      },
    });
  } catch (err) {
    console.error("[vendor ledger pdf]", err);
    return NextResponse.json({ error: "Could not make the PDF. Please try again." }, { status: 500 });
  }
}
