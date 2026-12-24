// src/lib/pakistanTime.ts
//
// The servers run in UTC; the agencies work in Pakistan (UTC+5 all year).
// Two kinds of dates are stored, and they need different boundaries:
//   - calendar dates (check-in, pickup, flight time): the local date, saved as if it were UTC
//   - instants (createdAt): the real moment

import { addMonths, todayInPakistan } from "@/src/lib/subscription";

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

// The same number of days of last month as have passed of this one, so a month in
// progress is compared fairly: on 24 December this is 1 to 24 November.
export function lastMonthToDate(now: Date = new Date()): { from: Date; to: Date } {
  const today = todayInPakistan(now);
  const from = new Date(Date.parse(addMonths(`${today.slice(0, 7)}-01`, -1)) - PKT_OFFSET_MS);
  const sameDay = new Date(from.getTime() + Number(today.slice(8)) * DAY_MS);
  const monthEnd = monthStart(now);
  return { from, to: sameDay < monthEnd ? sameDay : monthEnd };
}

// The moment the current month began in Pakistan, for comparing with createdAt.
export function monthStart(now: Date = new Date()): Date {
  return new Date(Date.parse(`${todayInPakistan(now).slice(0, 7)}-01`) - PKT_OFFSET_MS);
}

// The moment a Pakistani calendar date ("YYYY-MM-DD") began, for comparing with createdAt.
export function dayStart(date: string): Date {
  return new Date(Date.parse(date) - PKT_OFFSET_MS);
}

export function nextDay(date: string, days = 1): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function lastDayOfMonth(month: string): string {
  return nextDay(addMonths(`${month}-01`, 1), -1);
}
