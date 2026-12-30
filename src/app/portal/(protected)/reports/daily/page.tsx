import { ExcelButton } from "@/src/components/portal/ExcelButton";
import { BOOKING_KINDS } from "@/src/lib/bookingKinds";
import { getArrivals } from "@/src/lib/dashboard";
import { formatPKR } from "@/src/lib/formatMoney";
import { nextDay } from "@/src/lib/pakistanTime";
import { longDate, type ReportParams } from "@/src/lib/reportDates";
import { getPeriod, totalsBy } from "@/src/lib/reports";
import { todayInPakistan } from "@/src/lib/subscription";
import { dayParam } from "@/src/lib/validation";
import { DateControls, DateField, Figures, ReportTable } from "@/src/components/reports/parts";
import { ReportPage } from "@/src/components/reports/ReportPage";
import { requireAgency } from "@/src/lib/requireAgency";

export default async function DailyReport({ searchParams }: { searchParams: ReportParams }) {
  const agencyId = await requireAgency();
  const date = dayParam((await searchParams).date) ?? todayInPakistan();
  const [{ bookings, receipts, paidOut, paidToAgents, refunds, expenses, totals }, arrivals] = await Promise.all([
    getPeriod(agencyId, { from: date, to: date }),
    getArrivals(agencyId, { gte: new Date(date), lt: new Date(nextDay(date)) }),
  ]);
  const methods = totalsBy(receipts, (r) => r.method, (r) => r.amount);

  return (
    <ReportPage
      agencyId={agencyId}
      excel={<ExcelButton what="daily" query={{ date }} />}
      title="Daily report"
      period={longDate(date)}
      controls={<DateControls><DateField label="Date" name="date" value={date} max={todayInPakistan()} /></DateControls>}
    >
      <Figures
        items={[
          { label: "Sales", amount: totals.sales, note: `${bookings.length} ${bookings.length === 1 ? "booking" : "bookings"}` },
          { label: "Profit on sales", amount: totals.grossProfit },
          { label: "Received", amount: totals.received, note: methods.map((m) => `${m.name} ${formatPKR(m.amount)}`).join(", ") },
          { label: "Left after payments", amount: totals.netCash, note: `Paid out ${formatPKR(totals.paidOut)}`, strong: true },
        ]}
      />
      <ReportTable
        title="Bookings made"
        rows={bookings}
        rowKey={(b) => b.id}
        empty="No bookings were made on this day."
        columns={[
          { name: "Voucher", value: (b) => b.voucherNumber },
          { name: "Guest", value: (b) => b.guestName },
          { name: "Type", value: (b) => BOOKING_KINDS[b.kind].name },
          { name: "Agent", value: (b) => b.agentName },
          { name: "Cost", money: true, value: (b) => formatPKR(b.cost), total: formatPKR(totals.cost) },
          { name: "Sales", money: true, value: (b) => formatPKR(b.sales), total: formatPKR(totals.sales) },
          ...(totals.commission > 0 ? [{ name: "Commission", money: true, value: (b: (typeof bookings)[number]) => formatPKR(b.commission), total: formatPKR(totals.commission) }] : []),
          { name: "Profit", money: true, value: (b) => formatPKR(b.profit), total: formatPKR(totals.grossProfit) },
        ]}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ReportTable
          title="Money received"
          rows={receipts}
          rowKey={(r) => r.id}
          empty="Nothing was received."
          columns={[
            { name: "Guest", value: (r) => <>{r.name}<span className="block text-gray-600">{r.reference}</span></> },
            { name: "Into", value: (r) => r.method },
            { name: "Amount", money: true, value: (r) => formatPKR(r.amount), total: formatPKR(totals.received) },
          ]}
        />
        <ReportTable
          title="Money paid out"
          rows={[...paidOut.map((p) => ({ ...p, kind: "Vendor" })), ...expenses.map((e) => ({ ...e, name: e.category, method: e.note ?? "", kind: "Expense" })), ...paidToAgents.map((p) => ({ ...p, kind: "Agent" })), ...refunds.map((r) => ({ ...r, kind: "Refund" }))]}
          rowKey={(p) => p.id}
          empty="Nothing was paid out."
          columns={[
            { name: "Paid to", value: (p) => <>{p.name}<span className="block text-gray-600">{p.method}</span></> },
            { name: "Type", value: (p) => p.kind },
            { name: "Amount", money: true, value: (p) => formatPKR(p.amount), total: formatPKR(totals.paidOut) },
          ]}
        />
      </div>
      <ReportTable
        title="Arrivals and departures"
        rows={arrivals}
        rowKey={(a) => a.id}
        empty="No check-ins, check-outs, pickups or flights."
        columns={[
          { name: "Event", value: (a) => a.label },
          { name: "Guest", value: (a) => a.guestName },
          { name: "Details", value: (a) => a.detail },
          { name: "Time", value: (a) => a.time },
        ]}
      />
    </ReportPage>
  );
}
