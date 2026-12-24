// src/lib/pakistanTime.ts
//
// The servers run in UTC; the agencies work in Pakistan (UTC+5 all year).
// Two kinds of dates are stored, and they need different boundaries:
//   - calendar dates (check-in, pickup, flight time): the local date, saved as if it were UTC
//   - instants (createdAt): the real moment

import { todayInPakistan } from "@/src/lib/subscription";

const DAY_MS = 24 * 60 * 60 * 1000;
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;

// Midnight of "today + n days", for comparing with stored calendar dates.
export function calendarDay(offsetDays: number, now: Date = new Date()): Date {
  return new Date(Date.parse(todayInPakistan(now)) + offsetDays * DAY_MS);
}

// The Pakistani month an instant falls in: "2026-12".
export function monthKey(instant: Date): string {
  return new Date(instant.getTime() + PKT_OFFSET_MS).toISOString().slice(0, 7);
}

// The moment the current month began in Pakistan, for comparing with createdAt.
export function monthStart(now: Date = new Date()): Date {
  return new Date(Date.parse(`${todayInPakistan(now).slice(0, 7)}-01`) - PKT_OFFSET_MS);
}
