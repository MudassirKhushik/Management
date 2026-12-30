// src/lib/sequenceHelpers.ts
//
// One counter per agency per purpose: H-100, VN-1000, LGR-100. Codes are never
// reused and never edited. Call this once, when the record is created.

import { prisma } from "@/src/lib/prisma";

export const SEQUENCE_CONFIG = {
  hotel: { prefix: "H", start: 100 },
  transport: { prefix: "T", start: 100 },
  flight: { prefix: "F", start: 100 },
  visa: { prefix: "V", start: 100 },
  package: { prefix: "FP", start: 100 },
  vendor: { prefix: "VN", start: 1000 },
  ledger: { prefix: "LGR", start: 100 },
  quotation: { prefix: "Q", start: 100 },
} as const;

export type SequenceKey = keyof typeof SEQUENCE_CONFIG;

// A single statement, so two people saving at the same moment can never be
// given the same number: the database makes the second one wait for the first.
export async function getNextSequenceNumber(agencyId: string, key: SequenceKey): Promise<string> {
  const { prefix, start } = SEQUENCE_CONFIG[key];
  const [row] = await prisma.$queryRaw<{ number: number }[]>`
    INSERT INTO "AgencySequence" ("id", "agencyId", "key", "nextNumber")
    VALUES (gen_random_uuid()::text, ${agencyId}, ${key}, ${start + 1}::int)
    ON CONFLICT ("agencyId", "key")
    DO UPDATE SET "nextNumber" = "AgencySequence"."nextNumber" + 1
    RETURNING "nextNumber" - 1 AS "number"`;
  return `${prefix}-${row.number}`;
}
