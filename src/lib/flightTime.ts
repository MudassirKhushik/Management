// src/lib/flightTime.ts
//
// A flight time is what is printed on the ticket: the local time of that airport.
// It is stored with its digits unchanged (as if it were UTC) and must be read the
// same way everywhere, so no browser or server ever adds its own time zone.

// Digits from a datetime-local field, whatever time zone the server runs in.
export function parseFlightTime(value: unknown): string {
  const text = String(value ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(text) ? `${text}Z` : text;
}

// Stored value -> datetime-local field
export function flightTimeInput(iso: string | null | undefined): string {
  const date = new Date(iso ?? "");
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 16);
}

// "29 Dec 2026, 09:00"
export function formatFlightTime(value: string | Date): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC",
  });
}
