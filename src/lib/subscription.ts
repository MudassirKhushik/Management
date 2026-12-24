// src/lib/subscription.ts
//
// The one place that decides whether an agency's subscription is fine, in its
// warning days, or locked. Login (auth.ts), the proxy, the portal banner and
// the Super Admin pages all call this, so they can never disagree.
//
// No imports on purpose: this file is used in both server and browser code.

export const WARNING_DAYS = 5;

export const PAYMENT_METHODS = [
  "Bank Transfer",
  "Personal Account",
  "Cash",
  "JazzCash / Easypaisa",
  "Other",
] as const;

export type SubscriptionStatus = "none" | "ok" | "warning" | "locked";

const DAY_MS = 24 * 60 * 60 * 1000;
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000; // Pakistan is UTC+5 all year

// Due dates are plain calendar days, stored as midnight UTC.
export function toDay(value: Date | string): string {
  return new Date(value).toISOString().slice(0, 10);
}

export function todayInPakistan(now: Date = new Date()): string {
  return new Date(now.getTime() + PKT_OFFSET_MS).toISOString().slice(0, 10);
}

// "2026-01-31" + 1 month = "2026-02-28" (never spills into March).
export function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().slice(0, 10);
}

// Example, due 1 Jan: 1 Jan = ok, 2-6 Jan = warning (5 days), 7 Jan = locked.
export function getSubscriptionState(
  dueAt: Date | string | null | undefined,
  now: Date = new Date()
): { status: SubscriptionStatus; daysLeft: number | null } {
  if (!dueAt) return { status: "none", daysLeft: null };
  const overdue = Math.round(
    (Date.parse(todayInPakistan(now)) - Date.parse(toDay(dueAt))) / DAY_MS
  );
  if (overdue <= 0) return { status: "ok", daysLeft: null };
  if (overdue <= WARNING_DAYS) return { status: "warning", daysLeft: WARNING_DAYS - overdue + 1 };
  return { status: "locked", daysLeft: 0 };
}
