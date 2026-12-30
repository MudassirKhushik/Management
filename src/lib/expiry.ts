// src/lib/expiry.ts
// When a visa's expiry date is shown in red.

import { todayInPakistan } from "@/src/lib/subscription";

const DAY_MS = 24 * 60 * 60 * 1000;
const WARN_DAYS = 30;

export function daysToExpiry(date: string | Date | null): number | null {
  if (!date) return null;
  const day = new Date(date).toISOString().slice(0, 10);
  return Math.round((Date.parse(day) - Date.parse(todayInPakistan())) / DAY_MS);
}

export function expiryIsNear(date: string | Date | null): boolean {
  const days = daysToExpiry(date);
  return days !== null && days <= WARN_DAYS;
}

// For lists: old bookings do not stay red for ever.
export function expiryNote(name: string, date: string | Date | null): string | null {
  const days = daysToExpiry(date);
  if (days === null || Math.abs(days) > WARN_DAYS) return null;
  if (days < 0) return `Visa expired: ${name}`;
  return `Visa expires ${days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`}: ${name}`;
}
