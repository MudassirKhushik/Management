// src/lib/voucherAccess.ts
//
// A booking's PDF opens for its own agency. A voucher (never an invoice) also opens
// for a client who has the link the agency sent: the link carries a key that only
// this server can make, and that fits one booking only.

import { createHmac, timingSafeEqual } from "crypto";
import { auth } from "@/auth";
import type { BookingKind } from "@/src/lib/bookingKinds";

function signature(agencyId: string, kind: BookingKind | "quotation", bookingId: string): string | null {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update(`voucher:${agencyId}:${kind}:${bookingId}`).digest("base64url").slice(0, 32);
}

export function voucherKey(agencyId: string, kind: BookingKind | "quotation", bookingId: string): string | null {
  const sig = signature(agencyId, kind, bookingId);
  return sig && `${agencyId}.${sig}`;
}

// The agency whose booking this request may open, or null. `shared` = opened by a
// client from the link, not by the agency itself.
export async function pdfAccess(req: Request, kind: BookingKind | "quotation", id: string): Promise<{ agencyId: string | null; shared: boolean }> {
  const { searchParams } = new URL(req.url);
  const [agencyId, given] = (searchParams.get("key") ?? "").split(".");
  if (agencyId && given && (kind === "quotation" || searchParams.get("type") === "voucher")) {
    const expected = signature(agencyId, kind, id);
    if (expected && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
      return { agencyId, shared: true };
    }
  }
  const session = await auth();
  return { agencyId: session?.user?.agencyId ?? null, shared: false };
}

// Shown in the PDF's own tab, so it is a page and not an error code.
export function limitReachedPage() {
  return new Response(
    `<!doctype html><meta name="viewport" content="width=device-width"><title>Limit reached</title>
<body style="font-family:system-ui;max-width:32rem;margin:15vh auto;padding:0 1.5rem;color:#121212">
<h1>This month's PDF limit is used up</h1>
<p>Your plan has a monthly limit for new invoices and vouchers. PDFs you already made this month still open. To make more, contact MY Digital Solutions to upgrade.</p>`,
    { status: 403, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}
