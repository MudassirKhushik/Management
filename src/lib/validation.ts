// src/lib/validation.ts
//
// Tiny server-side validation helpers (no new dependency). A route builds
// its data first; if anything is wrong a BadRequestError is thrown and
// routeError() turns it into a clean 400. Anything else becomes a generic
// 500 — database/Prisma error text is logged on the server, never sent to
// the browser.

import { NextResponse } from "next/server";

export class BadRequestError extends Error {}

// Trimmed string, never undefined/null (previously `undefined` crashed Prisma).
export function str(value: unknown): string {
  return value === undefined || value === null ? "" : String(value).trim();
}

// No real price or payment is this large; a longer number is a typing mistake
// that would ruin every report it lands in.
const MAX_AMOUNT = 999_999_999;

// Money / rates / percentages: empty -> 0, otherwise a finite number from 0 to max.
export function num(value: unknown, label: string, opts: { max?: number } = {}): number {
  if (value === undefined || value === null || value === "") return 0;
  const n = typeof value === "number" ? value : Number(String(value).replace(/,/g, "").trim());
  if (!Number.isFinite(n) || n < 0) {
    throw new BadRequestError(`${label} must be a valid number, 0 or more.`);
  }
  const max = opts.max ?? MAX_AMOUNT;
  if (n > max) {
    throw new BadRequestError(`${label} cannot be more than ${max.toLocaleString("en-US")}.`);
  }
  return n;
}

// Counts (rooms, adults, qty ...). Same rule the old code had: 0/empty falls back.
export function int(value: unknown, label: string, fallback: number): number {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) {
    throw new BadRequestError(`${label} must be a whole number, 0 or more.`);
  }
  return n === 0 ? fallback : n;
}

export function reqDate(value: unknown, label: string): Date {
  if (!value) throw new BadRequestError(`${label} is required.`);
  const d = new Date(value as string);
  if (Number.isNaN(d.getTime())) throw new BadRequestError(`${label} is not a valid date.`);
  return d;
}

export function optDate(value: unknown, label: string): Date | null {
  if (!value) return null;
  return reqDate(value, label);
}

export function routeError(error: unknown, label: string) {
  if (error instanceof BadRequestError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  console.error(`[${label}]`, error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

// A calendar date from a page address, or null if it is missing or not a real date.
export function dayParam(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}
