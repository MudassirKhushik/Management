// src/lib/commission.ts
//
// What an agent earns on a booking: a percentage of the profit, or a fixed amount
// in PKR. It is agreed per booking and saved on it, so changing an agent's usual
// rate never changes an old booking. Safe to import in browser code.

import { round2 } from "@/src/lib/pricingCalculations";

export type CommissionType = "percent" | "fixed";
export type CommissionTerms = { agentId?: string | null; commissionType?: string | null; commissionValue?: number | string | null };

// `profit` is before commission. A booking without a profit earns no percentage.
export function commissionOf(terms: CommissionTerms, profit: number): number {
  const value = Number(terms.commissionValue) || 0;
  if (!terms.agentId || value <= 0) return 0;
  if (terms.commissionType === "fixed") return value;
  return terms.commissionType === "percent" ? round2((Math.max(0, profit) * value) / 100) : 0;
}

export function termsText({ commissionType, commissionValue }: CommissionTerms): string {
  const value = Number(commissionValue) || 0;
  if (!commissionType || value <= 0) return "Not set";
  return commissionType === "percent" ? `${value}% of profit` : `Rs ${value.toLocaleString("en-US")} per booking`;
}
