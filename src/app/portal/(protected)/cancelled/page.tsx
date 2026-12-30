import { EditRefund } from "@/src/components/bookings/EditRefund";
import { PageBody, PageHeader } from "@/src/components/portal/ui";
import { ReportTable } from "@/src/components/reports/parts";
import { BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";
import { formatAmount } from "@/src/lib/formatMoney";
import { prisma } from "@/src/lib/prisma";
import { requireAgency } from "@/src/lib/requireAgency";

export default async function CancelledPage() {
  const agencyId = await requireAgency();
  const rows = await prisma.cancellation.findMany({ where: { agencyId }, orderBy: { createdAt: "desc" }, take: 500 });
  return (
    <PageBody>
      <PageHeader title="Cancelled bookings" note="Bookings that were cancelled after the client had paid something" />
      <ReportTable
        title="Refunds"
        note="What you kept counts as profit on the day of the cancellation"
        rows={rows}
        rowKey={(c) => c.id}
        empty="No cancelled bookings with payments."
        columns={[
          { name: "Cancelled", value: (c) => formatDateDDMMYYYY(c.cancelledOn) },
          { name: "Voucher", value: (c) => <>{c.voucherNumber}<span className="block text-gray-600">{BOOKING_KINDS[c.bookingType as BookingKind]?.name}</span></> },
          { name: "Guest", value: (c) => <>{c.guestName}<span className="block text-gray-600">{c.mobileNo}</span></> },
          { name: "Note", value: (c) => c.note },
          { name: "Paid", money: true, value: (c) => `${c.currency} ${formatAmount(Number(c.paidAmount))}` },
          { name: "Refunded", money: true, value: (c) => `${c.currency} ${formatAmount(Number(c.refundAmount))}` },
          { name: "Kept", money: true, value: (c) => `${c.currency} ${formatAmount(Number(c.paidAmount) - Number(c.refundAmount))}` },
          { name: "", value: (c) => <EditRefund id={c.id} refund={Number(c.refundAmount)} currency={c.currency} /> },
        ]}
      />
    </PageBody>
  );
}
