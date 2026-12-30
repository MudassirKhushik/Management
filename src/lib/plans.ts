// src/lib/plans.ts
//
// The three plans: what each one includes and its monthly limits. To move a
// feature or change a limit, change it here only. Safe to import in browser code.

export const PLANS = {
  basic: { name: "Basic", monthly: 50 },
  pro: { name: "Pro", monthly: 250 },
  advanced: { name: "Advanced", monthly: null }, // no limit
} as const;

export type Plan = keyof typeof PLANS;
const ORDER: Plan[] = ["basic", "pro", "advanced"];

// The lowest plan that has each feature. Anything not listed is in every plan.
export const FEATURES = {
  website: { name: "Your public website", plan: "pro" },
  quotations: { name: "Quotations", plan: "pro" },
  whatsapp: { name: "Vouchers and reminders on WhatsApp", plan: "pro" },
  expenses: { name: "Expenses", plan: "pro" },
  monthlyReport: { name: "Monthly report", plan: "pro" },
  reports: { name: "Sales, profit and outstanding reports", plan: "advanced" },
  groups: { name: "Umrah groups", plan: "advanced" },
  agents: { name: "Agents and commission", plan: "advanced" },
} as const satisfies Record<string, { name: string; plan: Plan }>;

export type Feature = keyof typeof FEATURES;

export const isPlan = (value: unknown): value is Plan => typeof value === "string" && value in PLANS;

export function planHas(plan: string, feature: Feature): boolean {
  // An unknown plan name must never lock a paying agency out.
  return !isPlan(plan) || ORDER.indexOf(plan) >= ORDER.indexOf(FEATURES[feature].plan);
}

export function monthlyLimit(plan: string): number | null {
  return isPlan(plan) ? PLANS[plan].monthly : null;
}
