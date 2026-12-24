// src/lib/whatsapp.ts
//
// WhatsApp numbers are stored as digits only, with the country code
// ("923001234567"), because that is what a wa.me link needs.
// Used in both server and browser code.

import { BadRequestError } from "@/src/lib/validation";

// Accepts "0300 1234567", "+92 300-1234567", "0092300..." or "300 1234567".
// A number without a country code is taken as a Pakistani mobile.
// Empty means "no WhatsApp number".
export function normalizeWhatsApp(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  let digits = raw.replace(/[\s().-]/g, "").replace(/^\+/, "").replace(/^00/, "");
  if (/^03\d{9}$/.test(digits)) digits = `92${digits.slice(1)}`;
  else if (/^3\d{9}$/.test(digits) && !raw.startsWith("+")) digits = `92${digits}`;
  digits = digits.replace(/^920(3\d{9})$/, "92$1"); // "+92 0300..." is a common typo
  if (!/^[1-9]\d{9,14}$/.test(digits) || (digits.startsWith("923") && digits.length !== 12)) {
    throw new BadRequestError("WhatsApp number is not valid. Example: 0300 1234567 or +92 300 1234567");
  }
  return digits;
}
