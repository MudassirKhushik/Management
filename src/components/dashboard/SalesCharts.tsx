import type { BookingKind } from "@/src/lib/bookingKinds";
import { formatPKR, formatShort } from "@/src/lib/formatMoney";
import { BOOKING_TYPES, KindIcon } from "./bookingTypes";
import { Panel } from "@/src/components/portal/Panel";

// Share of the largest value, 0-100. Negative totals (a discount above the price) draw no bar.
function percent(value: number, largest: number) {
  return largest > 0 ? (Math.max(0, value) / largest) * 100 : 0;
}

export function SalesByType({ sales }: { sales: Record<BookingKind, number> }) {
  const largest = Math.max(...Object.values(sales));
  const best = BOOKING_TYPES.find((t) => sales[t.kind] === largest);

  return (
    <Panel
      title="Sales by booking type"
      note={largest > 0 && best ? `${best.name} bookings brought in the most this month` : "No sales yet this month"}
    >
      <ul className="flex flex-1 flex-col justify-between gap-4 px-5 pb-5">
        {BOOKING_TYPES.map(({ kind, name }) => (
          <li key={kind} className="flex items-center gap-3">
            <KindIcon kind={kind} tone="brand" />
            <div className="min-w-0 flex-1">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">{name}</span>
                <span className="font-semibold tabular-nums text-ink">{formatPKR(sales[kind])}</span>
              </div>
              <div aria-hidden className="mt-1.5 h-2 rounded-full bg-ink/5">
                <div className="h-full rounded-full bg-brand" style={{ width: `${percent(sales[kind], largest)}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function SalesTrend({ months }: { months: { month: string; amount: number }[] }) {
  const largest = Math.max(...months.map((m) => m.amount));
  const monthName = (month: string) =>
    new Date(`${month}-01`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }).slice(0, 3);

  return (
    <Panel title="Monthly sales" note={`Last ${months.length} months, current month so far`}>
      <ol className="mx-5 flex min-h-56 flex-1 gap-2 border-b border-ink/15 sm:gap-4">
        {months.map(({ month, amount }, i) => (
          <li key={month} className="flex flex-1 flex-col items-center justify-end" title={formatPKR(amount)}>
            <span className="sr-only">{monthName(month)}: {formatPKR(amount)}</span>
            <span aria-hidden className="mb-1.5 whitespace-nowrap text-xs font-medium tabular-nums text-ink">
              {formatShort(amount)}
            </span>
            <span
              aria-hidden
              className={`w-full max-w-12 rounded-t-md bg-brand ${i < months.length - 1 ? "opacity-35" : ""}`}
              style={{ height: `${percent(amount, largest) * 0.86}%` }}
            />
          </li>
        ))}
      </ol>
      <div aria-hidden className="mx-5 mb-5 mt-2 flex gap-2 text-sm text-gray-600 sm:gap-4">
        {months.map(({ month }, i) => (
          <span key={month} className={`flex-1 text-center ${i === months.length - 1 ? "font-semibold text-ink" : ""}`}>
            {monthName(month)}
          </span>
        ))}
      </div>
    </Panel>
  );
}
