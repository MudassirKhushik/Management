// src/lib/whatsapp.ts
//
// The number is kept exactly as the agency typed it. Nothing is added to it: an
// agency can be in any country.

import { BadRequestError } from "@/src/lib/validation";

export function readWhatsApp(value: unknown): string | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const digits = whatsAppDigits(text);
  if (!/^[+\d\s().-]+$/.test(text) || digits.length < 7 || digits.length > 15) {
    throw new BadRequestError("WhatsApp number can only have digits, spaces and a + at the start.");
  }
  return text;
}

// What a wa.me link needs: digits only, without + or a leading 00.
export function whatsAppDigits(number: string): string {
  return number.replace(/\D/g, "").replace(/^00/, "");
}
