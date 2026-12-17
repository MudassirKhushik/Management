// src/lib/tenantChecks.ts
//
// Never trust an id that arrives from the browser. A vendorId on a booking
// row must belong to the SAME agency as the logged-in user — otherwise one
// agency could attach (and read back) another agency's vendor record.

import { prisma } from "@/src/lib/prisma";
import { BadRequestError } from "@/src/lib/validation";

export async function assertVendorsOwned(
  agencyId: string,
  rows: Array<{ vendorId?: unknown }> | undefined | null
) {
  const ids = Array.from(
    new Set(
      (rows || [])
        .map((r) => r?.vendorId)
        .filter((v): v is string => typeof v === "string" && v.length > 0)
    )
  );
  if (ids.length === 0) return;

  const owned = await prisma.vendor.count({ where: { id: { in: ids }, agencyId } });
  if (owned !== ids.length) {
    throw new BadRequestError("One or more selected vendors are invalid.");
  }
}
