import { Panel } from "@/src/components/portal/Panel";
import { DateControls, DateField } from "@/src/components/reports/parts";
import { ReportPage } from "@/src/components/reports/ReportPage";
import { requireAgency } from "@/src/lib/requireAgency";
import { BOOKING_KINDS } from "@/src/lib/bookingKinds";
import { formatPKR } from "@/src/lib/formatMoney";
import { rangeBefore, readRange, shortDate, type ReportParams } from "@/src/lib/reportDates";
import { getPeriod, totalsBy, totalsByKind, type Period } from "@/src/lib/reports";
import { todayInPakistan } from "@/src/lib/subscription";

export default async function ProfitAndLoss({ searchParams }: { searchParams: ReportParams }) {
  const agencyId = await requireAgency();
  const params = await searchParams;
  const range = readRange(params.from, params.to);
  const before = rangeBefore(range);
  const [now, previous] = await Promise.all([getPeriod(agencyId, range), getPeriod(agencyId, before)]);

  // Same lines in both columns, even if one period has none of them.
  const kinds = totalsByKind(now.bookings).map((k, i) => ({ now: k, previous: totalsByKind(previous.bookings)[i] }));
  const used = kinds.filter((k) => k.now.count + k.previous.count > 0);
  const byCategory = (p: Period) => new Map(totalsBy(p.expenses, (e) => e.category, (e) => e.amount).map((e) => [e.name, e.amount]));
  const [spentNow, spentBefore] = [byCategory(now), byCategory(previous)];
  const categories = [...new Set([...spentNow.keys(), ...spentBefore.keys()])];

  return (
    <ReportPage
      agencyId={agencyId}
      title="Profit and loss"
      period={`${shortDate(range.from)} to ${shortDate(range.to)}`}
      controls={
        <DateControls>
          <DateField label="From" name="from" value={range.from} />
          <DateField label="To" name="to" value={range.to} max={todayInPakistan()} />
        </DateControls>
      }
    >
      <Panel title="Statement" note="Bookings count on the day they were made. Sales include any tax charged.">
        <div className="overflow-x-auto border-t border-ink/10">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b-2 border-brand text-gray-700 [&>th]:px-3 [&>th]:py-3 [&>th]:font-medium [&>th:first-child]:pl-5 [&>th:last-child]:pr-5">
                <th>PKR</th>
                <th className="text-right!">This period</th>
                <th className="text-right!">{shortDate(before.from)} to {shortDate(before.to)}</th>
              </tr>
            </thead>
            <tbody>
              <Heading>Sales</Heading>
              {used.map((k) => <Line key={k.now.kind} name={BOOKING_KINDS[k.now.kind].name} now={k.now.sales} before={k.previous.sales} />)}
              <Line total name="Total sales" now={now.totals.sales} before={previous.totals.sales} />
              <Heading>Cost of bookings</Heading>
              {used.map((k) => <Line key={k.now.kind} name={BOOKING_KINDS[k.now.kind].name} now={k.now.cost} before={k.previous.cost} />)}
              <Line total name="Total cost" now={now.totals.cost} before={previous.totals.cost} />
              {(now.totals.commission > 0 || previous.totals.commission > 0) && (
                <Line name="Agent commission" now={now.totals.commission} before={previous.totals.commission} />
              )}
              <Line total name="Gross profit" now={now.totals.grossProfit} before={previous.totals.grossProfit} />
              {(now.totals.kept > 0 || previous.totals.kept > 0) && (
                <Line name="Kept from cancelled bookings" now={now.totals.kept} before={previous.totals.kept} />
              )}
              <Heading>Expenses</Heading>
              {categories.map((c) => <Line key={c} name={c} now={spentNow.get(c) ?? 0} before={spentBefore.get(c) ?? 0} />)}
              <Line total name="Total expenses" now={now.totals.expenses} before={previous.totals.expenses} />
            </tbody>
            <tfoot>
              <tr className="bg-brand text-base font-semibold text-white [&>td]:px-3 [&>td]:py-4 [&>td:first-child]:pl-5 [&>td:last-child]:pr-5">
                <td>{now.totals.netProfit < 0 ? "Net loss" : "Net profit"}</td>
                <td className="whitespace-nowrap text-right tabular-nums">{formatPKR(now.totals.netProfit)}</td>
                <td className="whitespace-nowrap text-right tabular-nums">{formatPKR(previous.totals.netProfit)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Panel>
    </ReportPage>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <tr className="border-t border-ink/10"><td colSpan={3} className="px-5 pb-1 pt-4 font-semibold text-ink">{children}</td></tr>;
}

function Line({ name, now, before, total }: { name: string; now: number; before: number; total?: boolean }) {
  return (
    <tr className={total ? "border-t border-ink/10 font-semibold text-ink" : "text-gray-700"}>
      <td className={`py-2 pr-3 ${total ? "pl-5" : "pl-9"}`}>{name}</td>
      <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatPKR(now)}</td>
      <td className="whitespace-nowrap py-2 pl-3 pr-5 text-right tabular-nums">{formatPKR(before)}</td>
    </tr>
  );
}
