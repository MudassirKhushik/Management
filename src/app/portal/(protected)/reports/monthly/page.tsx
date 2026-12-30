import { ExcelButton } from "@/src/components/portal/ExcelButton";
import { Panel } from "@/src/components/portal/Panel";
import { DateControls, DateField, Figures, ReportTable } from "@/src/components/reports/parts";
import { ReportPage } from "@/src/components/reports/ReportPage";
import { requireAgency } from "@/src/lib/requireAgency";
import { BOOKING_KINDS } from "@/src/lib/bookingKinds";
import { formatPKR, formatShort } from "@/src/lib/formatMoney";
import { change, monthRange, monthTitle, readMonth, shortDate, type ReportParams } from "@/src/lib/reportDates";
import { getPeriod, totalsBy, totalsByDay, totalsByKind } from "@/src/lib/reports";
import { addMonths, todayInPakistan } from "@/src/lib/subscription";

export default async function MonthlyReport({ searchParams }: { searchParams: ReportParams }) {
  const agencyId = await requireAgency();
  const month = readMonth((await searchParams).month);
  const range = monthRange(month);
  const monthBefore = addMonths(range.from, -1).slice(0, 7);
  const [period, before] = await Promise.all([getPeriod(agencyId, range), getPeriod(agencyId, monthRange(monthBefore))]);

  const { totals } = period;
  const today = todayInPakistan();
  const days = totalsByDay(period, { from: range.from, to: today.startsWith(month) ? today : range.to });
  const active = days.filter((d) => d.bookings > 0 || d.received !== 0 || d.out !== 0);
  const kinds = totalsByKind(period.bookings).filter((k) => k.count > 0);
  const spent = totalsBy(period.expenses, (e) => e.category, (e) => e.amount);
  const previous = monthTitle(monthBefore).split(" ")[0];

  return (
    <ReportPage
      agencyId={agencyId}
      excel={<ExcelButton what="monthly" query={{ month }} />}
      title="Monthly report"
      period={monthTitle(month)}
      controls={<DateControls><DateField label="Month" name="month" type="month" value={month} max={today.slice(0, 7)} /></DateControls>}
    >
      <Figures
        items={[
          { label: "Sales", amount: totals.sales, note: change(totals.sales, before.totals.sales, `All of ${previous}`) },
          { label: "Received", amount: totals.received, note: change(totals.received, before.totals.received, `All of ${previous}`) },
          { label: "Expenses", amount: totals.expenses, note: change(totals.expenses, before.totals.expenses, `All of ${previous}`) },
          { label: "Net profit", amount: totals.netProfit, note: change(totals.netProfit, before.totals.netProfit, `All of ${previous}`), strong: true },
        ]}
      />
      <DailyBars days={days} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ReportTable
          title="By booking type"
          rows={kinds}
          rowKey={(k) => k.kind}
          empty="No bookings this month."
          columns={[
            { name: "Type", value: (k) => BOOKING_KINDS[k.kind].name },
            { name: "Bookings", money: true, value: (k) => k.count, total: period.bookings.length },
            { name: "Sales", money: true, value: (k) => formatPKR(k.sales), total: formatPKR(totals.sales) },
            { name: "Profit", money: true, value: (k) => formatPKR(k.profit), total: formatPKR(totals.grossProfit) },
          ]}
        />
        <ReportTable
          title="Expenses by category"
          rows={spent}
          rowKey={(e) => e.name}
          empty="No expenses recorded this month."
          columns={[
            { name: "Category", value: (e) => e.name },
            { name: "Amount", money: true, value: (e) => formatPKR(e.amount), total: formatPKR(totals.expenses) },
          ]}
        />
      </div>
      <ReportTable
        title="Day by day"
        note="Days with no activity are left out"
        rows={active}
        rowKey={(d) => d.date}
        empty="No activity this month."
        columns={[
          { name: "Date", value: (d) => shortDate(d.date) },
          { name: "Bookings", money: true, value: (d) => d.bookings, total: period.bookings.length },
          { name: "Sales", money: true, value: (d) => formatPKR(d.sales), total: formatPKR(totals.sales) },
          { name: "Profit", money: true, value: (d) => formatPKR(d.profit), total: formatPKR(totals.grossProfit) },
          { name: "Received", money: true, value: (d) => formatPKR(d.received), total: formatPKR(totals.received) },
          { name: "Paid out", money: true, value: (d) => formatPKR(d.out), total: formatPKR(totals.paidOut) },
        ]}
      />
    </ReportPage>
  );
}

function DailyBars({ days }: { days: { date: string; sales: number }[] }) {
  const largest = Math.max(0, ...days.map((d) => d.sales));
  if (largest <= 0) return null;
  return (
    <Panel title="Sales per day" note={`Best day ${formatPKR(largest)}. The table below has every figure.`}>
      <div aria-hidden className="mx-5 mb-5">
        <div className="flex h-40 items-end gap-0.5 border-b border-ink/15 sm:gap-1">
          {days.map((d) => (
            <div key={d.date} title={`${shortDate(d.date)}: ${formatPKR(d.sales)}`} className="flex h-full flex-1 flex-col items-center justify-end">
              {d.sales === largest && <span className="whitespace-nowrap text-xs font-medium text-ink">{formatShort(d.sales)}</span>}
              <span className="w-full max-w-6 rounded-t bg-brand" style={{ height: `${(Math.max(0, d.sales) / largest) * 85}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-0.5 text-xs text-gray-600 sm:gap-1">
          {days.map((d, i) => <span key={d.date} className="flex-1 text-center">{i % 5 === 0 ? Number(d.date.slice(8)) : ""}</span>)}
        </div>
      </div>
    </Panel>
  );
}
