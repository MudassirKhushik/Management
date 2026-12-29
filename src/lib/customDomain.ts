// src/lib/customDomain.ts
import { BadRequestError } from "@/src/lib/validation";

// Accepts whatever gets pasted ("https://www.Agency.com/") and returns the bare
// domain ("agency.com"). Empty means "no custom domain".
export function normalizeDomain(value: unknown): string | null {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return null;
  const host = raw
    .replace(/^https?:\/\//, "")
    .split(/[/?#:]/)[0]
    .replace(/^www\./, "");
  if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(host)) {
    throw new BadRequestError("Custom domain is not valid. Example: agencyname.com");
  }
  return host;
}
