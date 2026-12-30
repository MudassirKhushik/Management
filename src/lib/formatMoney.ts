// src/lib/formatMoney.ts

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

// For tight spots such as chart labels: 1234567 -> "1.2M"
export function formatShort(amount: number): string {
  const size = Math.abs(amount);
  const trim = (n: number) => String(Number(n.toFixed(1)));
  if (size >= 999_950) return `${trim(amount / 1_000_000)}M`;
  if (size >= 1_000) return `${trim(amount / 1_000)}K`;
  return String(Math.round(amount) || 0);
}

// 1234567 -> "Rs 1,234,567"
export function formatPKR(amount: number): string {
  const rounded = Math.round(amount) || 0; // || 0 also turns -0 into 0
  return `${rounded < 0 ? "-" : ""}Rs ${whole.format(Math.abs(rounded))}`;
}

const twoDecimals = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Exact amount without a currency sign: 1234567.5 -> "1,234,567.50"
export function formatAmount(amount: number): string {
  return twoDecimals.format(Math.round(amount * 100) / 100 || 0);
}
