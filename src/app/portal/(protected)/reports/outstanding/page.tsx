import Link from "next/link";
import { ExcelButton } from "@/src/components/portal/ExcelButton";
import { Figures, ReportTable } from "@/src/components/reports/parts";
import { ReportPage } from "@/src/components/reports/ReportPage";
import { requireAgency } from "@/src/lib/requireAgency";
import { BOOKING_KINDS } from "@/src/lib/bookingKinds";
import { formatPKR } from "@/src/lib/formatMoney";
import { longDate } from "@/src/lib/reportDates";
import { AGES, getOutstanding } from "@/src/lib/reports";
import { todayInPakistan } from "@/src/lib/subscription";

export default async function OutstandingReport() {
  const agencyId = await requireAgency();
  const { clients, payable } = await getOutstanding(agencyId);
  const due = (age?: string) => clients.reduce((sum, c) => (!age || c.age === age ? sum + c.due : sum), 0);
  const owed = payable.reduce((sum, v) => sum + v.balance, 0);
  const total = (pick: (c: (typeof clients)[number]) => number) => clients.reduce((sum, c) => sum + pick(c), 0);

  return (
    <ReportPage agencyId={agencyId} excel={<ExcelButton what="outstanding" />} title="Outstanding payments" period={`As of ${longDate(todayInPakistan())}`}>
      <Figures
        items={[
          { label: "To collect from clients", amount: due(), note: `${clients.length} unpaid ${clients.length === 1 ? "booking" : "bookings"}`, strong: true },
          ...AGES.map((age) => ({ label: age, amount: due(age), note: "since booking" })),
        ]}
      />
      <ReportTable
        title="Clients"
        note="Oldest first"
        rows={clients}
        rowKey={(c) => c.id}
        empty="Nothing to collect. Every booking is paid."
        columns={[
          { name: "Voucher", value: (c) => <Link href={`${BOOKING_KINDS[c.kind].path}/${c.id}/view`} className="font-medium underline-offset-2 hover:underline">{c.voucherNumber ?? "View"}</Link> },
          { name: "Guest", value: (c) => <>{c.guestName}<span className="block text-gray-600">{c.mobileNo}</span></> },
          { name: "Agent", value: (c) => c.agentName },
          { name: "Age", value: (c) => `${c.days} ${c.days === 1 ? "day" : "days"}` },
          { name: "Total", money: true, value: (c) => formatPKR(c.total), total: formatPKR(total((c) => c.total)) },
          { name: "Paid", money: true, value: (c) => formatPKR(c.paid), total: formatPKR(total((c) => c.paid)) },
          { name: "Remaining", money: true, value: (c) => <strong className="font-semibold">{formatPKR(c.due)}</strong>, total: formatPKR(due()) },
        ]}
      />
      <ReportTable
        title="Vendors to pay"
        note="Largest first"
        rows={payable}
        rowKey={(v) => v.id}
        empty="No vendor is waiting for payment."
        columns={[
          { name: "Vendor", value: (v) => <Link href={`/portal/vendors/${v.id}/view`} className="font-medium underline-offset-2 hover:underline">{v.name}</Link> },
          { name: "Vendor ID", value: (v) => v.vendorCode },
          { name: "Phone", value: (v) => v.phone },
          { name: "To pay", money: true, value: (v) => formatPKR(v.balance), total: formatPKR(owed) },
        ]}
      />
    </ReportPage>
  );
}
