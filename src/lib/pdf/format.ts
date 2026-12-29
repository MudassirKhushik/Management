// src/lib/pdf/format.ts
// How dates and money are written on every invoice and voucher.

import { formatAmount } from "@/src/lib/formatMoney";

export const NONE = "-";

// Travel dates are calendar dates stored as midnight UTC. A moment such as
// "created at" is shown as the date it was in Pakistan.
export function pdfDate(value: string | Date | null, timeZone: "UTC" | "Asia/Karachi" = "UTC"): string {
  if (!value) return NONE;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return NONE;
  const day = date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone });
  return `${day} (${date.toLocaleDateString("en-GB", { weekday: "short", timeZone })})`;
}

export function pdfDateTime(value: string | Date): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? NONE : `${pdfDate(date)}\n${date.toISOString().slice(11, 16)}`;
}

export function pdfMoney(amount: number, currency: string): string {
  return `${currency} ${formatAmount(amount)}`;
}
