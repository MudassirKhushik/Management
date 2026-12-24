import type { BookingKind } from "@/src/lib/dashboard";
import { formatPKR, formatShort } from "@/src/lib/formatMoney";
import { BOOKING_TYPES, KindIcon } from "./bookingTypes";

// Share of the largest value, 0-100. Negative totals (a discount above the price) draw no bar.
function percent(value: number, largest: number) {
  return largest > 0 ? (Math.max(0, value) / largest) * 100 : 0;
}

export function SalesByType({ sales }: { sales: Record<BookingKind, number> }) {
  const largest = Math.max(...Object.values(sales));
  const best = BOOKING_TYPES.find((t) => sales[t.kind] === largest);

  return (
    <section className="rounded-lg bg-white p-5">
      <h2 className="text-lg font-bold text-ink">
        {largest > 0 && best ? `Most sales this month: ${best.name}` : "Sales by type this month"}
      </h2>
      <ul className="mt-4 space-y-3">
        {BOOKING_TYPES.map(({ kind, name, color }) => (
          <li key={kind} className="flex items-center gap-3 text-sm">
            <KindIcon kind={kind} />
            <span className="w-20 shrink-0 text-ink">{name}</span>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span
                aria-hidden
                className="h-5 rounded-r"
                style={{ width: `${percent(sales[kind], largest) * 0.62}%`, backgroundColor: color }}
              />
              <span className="shrink-0 font-semibold tabular-nums text-ink">{formatPKR(sales[kind])}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SalesTrend({ months }: { months: { month: string; amount: number }[] }) {
  const largest = Math.max(...months.map((m) => m.amount));
  const monthName = (month: string) =>
    new Date(`${month}-01`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });

  return (
    <section className="flex flex-col rounded-lg bg-white p-5">
      <h2 className="text-lg font-bold text-ink">Sales, last {months.length} months</h2>
      <ol className="mt-4 flex min-h-52 flex-1 border-b border-ink/20">
        {months.map(({ month, amount }) => (
          <li key={month} className="flex flex-1 flex-col items-center justify-end" title={formatPKR(amount)}>
            <span className="sr-only">{monthName(month)}: {formatPKR(amount)}</span>
            <span aria-hidden className="mb-1 text-xs font-semibold tabular-nums text-ink">{formatShort(amount)}</span>
            <span
              aria-hidden
              className="w-6 rounded-t bg-ink"
              style={{ height: `${percent(amount, largest) * 0.85}%` }}
            />
          </li>
        ))}
      </ol>
      <div aria-hidden className="mt-2 flex text-sm text-gray-600">
        {months.map(({ month }, i) => (
          <span key={month} className="flex-1 text-center">
            {monthName(month)}
            {i === months.length - 1 && <span className="block text-xs">so far</span>}
          </span>
        ))}
      </div>
    </section>
  );
}
