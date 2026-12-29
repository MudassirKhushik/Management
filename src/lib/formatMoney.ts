// src/lib/formatMoney.ts

const lakhGrouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

// For tight spots such as chart labels: 1234567 -> "12.3 lakh"
export function formatShort(amount: number): string {
  const size = Math.abs(amount);
  const trim = (n: number) => String(Number(n.toFixed(1)));
  if (size >= 9_995_000) return `${trim(amount / 10_000_000)} crore`;
  if (size >= 99_950) return `${trim(amount / 100_000)} lakh`;
  if (size >= 1_000) return `${trim(amount / 1_000)}K`;
  return String(Math.round(amount) || 0);
}

// 1234567 -> "Rs 12,34,567"
export function formatPKR(amount: number): string {
  const rounded = Math.round(amount) || 0; // || 0 also turns -0 into 0
  return `${rounded < 0 ? "-" : ""}Rs ${lakhGrouping.format(Math.abs(rounded))}`;
}

const twoDecimals = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Exact amount without a currency sign: 1234567.5 -> "12,34,567.50"
export function formatAmount(amount: number): string {
  return twoDecimals.format(Math.round(amount * 100) / 100 || 0);
}
