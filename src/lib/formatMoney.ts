// src/lib/formatMoney.ts

const lakhGrouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

// 1234567 -> "Rs 12,34,567"
export function formatPKR(amount: number): string {
  const rounded = Math.round(amount) || 0; // || 0 also turns -0 into 0
  return `${rounded < 0 ? "-" : ""}Rs ${lakhGrouping.format(Math.abs(rounded))}`;
}
