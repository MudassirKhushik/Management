// src/lib/reportDates.ts
import { lastDayOfMonth, nextDay } from "@/src/lib/pakistanTime";
import { addMonths, todayInPakistan } from "@/src/lib/subscription";
import { dayParam } from "@/src/lib/validation";
import type { Range } from "@/src/lib/reports";

export type ReportParams = Promise<Record<string, string | string[] | undefined>>;

const MAX_DAYS = 366; // keeps one report from reading years of bookings at once

export function readMonth(value: unknown): string {
  return typeof value === "string" && dayParam(`${value}-01`) ? value : todayInPakistan().slice(0, 7);
}

export function monthRange(month: string): Range {
  return { from: `${month}-01`, to: lastDayOfMonth(month) };
}

// Defaults to this month so far. Swapped dates are put right.
export function readRange(from: unknown, to: unknown): Range {
  const today = todayInPakistan();
  let a = dayParam(from) ?? `${today.slice(0, 7)}-01`;
  let b = dayParam(to) ?? today;
  if (a > b) [a, b] = [b, a];
  const earliest = nextDay(b, 1 - MAX_DAYS);
  return { from: a < earliest ? earliest : a, to: b };
}

// What a range is compared with: the month before for a whole month, otherwise
// the same number of days just before it.
export function rangeBefore({ from, to }: Range): Range {
  const month = from.slice(0, 7);
  if (from.endsWith("-01") && to === lastDayOfMonth(month)) return monthRange(addMonths(from, -1).slice(0, 7));
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
  return { from: nextDay(from, -days), to: nextDay(from, -1) };
}

export function longDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
export function shortDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
export function monthTitle(month: string): string {
  return new Date(`${month}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function change(now: number, before: number, name: string): string {
  if (before === 0) return `${name}: Rs 0`;
  const inSentence = name[0].toLowerCase() + name.slice(1); // keeps month names as they are
  const percent = Math.round(((now - before) / Math.abs(before)) * 100);
  if (percent === 0) return `Same as ${inSentence}`;
  return `${Math.abs(percent)}% ${percent > 0 ? "more" : "less"} than ${inSentence}`;
}
