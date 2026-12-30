// src/lib/voucherAccess.ts
//
// A booking's PDF opens for its own agency. A voucher (never an invoice) also opens
// for a client who has the link the agency sent: the link carries a key that only
// this server can make, and that fits one booking only.

import { createHmac, timingSafeEqual } from "crypto";
import { auth } from "@/auth";
import type { BookingKind } from "@/src/lib/bookingKinds";

function signature(agencyId: string, kind: BookingKind, bookingId: string): string | null {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update(`voucher:${agencyId}:${kind}:${bookingId}`).digest("base64url").slice(0, 32);
}

export function voucherKey(agencyId: string, kind: BookingKind, bookingId: string): string | null {
  const sig = signature(agencyId, kind, bookingId);
  return sig && `${agencyId}.${sig}`;
}

// The agency whose booking this request may open, or null.
export async function pdfAgencyId(req: Request, kind: BookingKind, bookingId: string): Promise<string | null> {
  const { searchParams } = new URL(req.url);
  const [agencyId, given] = (searchParams.get("key") ?? "").split(".");
  if (agencyId && given && searchParams.get("type") === "voucher") {
    const expected = signature(agencyId, kind, bookingId);
    if (expected && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected))) return agencyId;
  }
  const session = await auth();
  return session?.user?.agencyId ?? null;
}
