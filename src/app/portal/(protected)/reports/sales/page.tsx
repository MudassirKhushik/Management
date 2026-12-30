import { ExcelButton } from "@/src/components/portal/ExcelButton";
import { DateControls, DateField, Figures, ReportTable } from "@/src/components/reports/parts";
import { ReportPage } from "@/src/components/reports/ReportPage";
import { requireAgency } from "@/src/lib/requireAgency";
import { BOOKING_KINDS } from "@/src/lib/bookingKinds";
import { formatPKR } from "@/src/lib/formatMoney";
import { change, rangeBefore, readRange, shortDate, type ReportParams } from "@/src/lib/reportDates";
import { getPeriod, totalsBy, totalsByKind } from "@/src/lib/reports";
import { todayInPakistan } from "@/src/lib/subscription";

export default async function SalesReport({ searchParams }: { searchParams: ReportParams }) {
  const agencyId = await requireAgency();
  const params = await searchParams;
  const range = readRange(params.from, params.to);
  const before = rangeBefore(range);
  const [{ bookings, totals }, previous] = await Promise.all([getPeriod(agencyId, range), getPeriod(agencyId, before)]);
  const kinds = totalsByKind(bookings).filter((k) => k.count > 0);
  const agents = totalsBy(bookings, (b) => b.agentName.trim() || "No agent", (b) => b.sales);
  const margin = totals.sales > 0 ? Math.round((totals.grossProfit / totals.sales) * 100) : 0;

  return (
    <ReportPage
      agencyId={agencyId}
      excel={<ExcelButton what="sales" query={range} />}
      title="Sales report"
      period={`${shortDate(range.from)} to ${shortDate(range.to)}`}
      controls={
        <DateControls>
          <DateField label="From" name="from" value={range.from} />
          <DateField label="To" name="to" value={range.to} max={todayInPakistan()} />
        </DateControls>
      }
    >
      <Figures
        items={[
          { label: "Sales", amount: totals.sales, note: change(totals.sales, previous.totals.sales, `${shortDate(before.from)} to ${shortDate(before.to)}`), strong: true },
          { label: "Cost", amount: totals.cost, note: totals.commission > 0 ? `Agent commission ${formatPKR(totals.commission)}` : undefined },
          { label: "Profit", amount: totals.grossProfit, note: `${margin}% of sales` },
          { label: "Average booking", amount: bookings.length ? totals.sales / bookings.length : 0, note: `${bookings.length} ${bookings.length === 1 ? "booking" : "bookings"}` },
        ]}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ReportTable
          title="By booking type"
          rows={kinds}
          rowKey={(k) => k.kind}
          empty="No sales in this period."
          columns={[
            { name: "Type", value: (k) => BOOKING_KINDS[k.kind].name },
            { name: "Bookings", money: true, value: (k) => k.count, total: bookings.length },
            { name: "Sales", money: true, value: (k) => formatPKR(k.sales), total: formatPKR(totals.sales) },
            { name: "Profit", money: true, value: (k) => formatPKR(k.profit), total: formatPKR(totals.grossProfit) },
          ]}
        />
        <ReportTable
          title="By agent"
          rows={agents}
          rowKey={(a) => a.name}
          empty="No sales in this period."
          columns={[
            { name: "Agent", value: (a) => a.name },
            { name: "Sales", money: true, value: (a) => formatPKR(a.amount), total: formatPKR(totals.sales) },
          ]}
        />
      </div>
      <ReportTable
        title="All bookings"
        rows={bookings}
        rowKey={(b) => b.id}
        empty="No sales in this period."
        columns={[
          { name: "Date", value: (b) => shortDate(todayInPakistan(b.createdAt)) },
          { name: "Voucher", value: (b) => b.voucherNumber },
          { name: "Guest", value: (b) => b.guestName },
          { name: "Type", value: (b) => BOOKING_KINDS[b.kind].name },
          { name: "Cost", money: true, value: (b) => formatPKR(b.cost), total: formatPKR(totals.cost) },
          { name: "Sales", money: true, value: (b) => formatPKR(b.sales), total: formatPKR(totals.sales) },
          ...(totals.commission > 0 ? [{ name: "Commission", money: true, value: (b: (typeof bookings)[number]) => formatPKR(b.commission), total: formatPKR(totals.commission) }] : []),
          { name: "Profit", money: true, value: (b) => formatPKR(b.profit), total: formatPKR(totals.grossProfit) },
        ]}
      />
    </ReportPage>
  );
}
