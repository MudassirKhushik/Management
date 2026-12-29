// src/lib/voucherQr.ts
// The QR code on a voucher. It is drawn here, so no outside service is used or paid.

import QRCode from "qrcode";
import type { BookingKind } from "@/src/lib/bookingKinds";

type AgencyAddress = { slug: string; customDomain: string | null };

// The agency's own domain if it has one, then NEXT_PUBLIC_BASE_URL, then the address in use.
function baseUrl(requestUrl: string, agency: AgencyAddress): string {
  if (agency.customDomain) return `https://${agency.customDomain.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  return process.env.NEXT_PUBLIC_BASE_URL || new URL(requestUrl).origin;
}

// A voucher is still worth printing if its QR code fails, so this never throws.
export async function voucherQr(requestUrl: string, agency: AgencyAddress, kind: BookingKind, bookingId: string): Promise<string | null> {
  try {
    const url = `${baseUrl(requestUrl, agency)}/verify/${agency.slug}/${kind}/${bookingId}`;
    return await QRCode.toDataURL(url, { margin: 1, width: 300 });
  } catch (err) {
    console.error("Failed to generate the voucher QR code:", err);
    return null;
  }
}
