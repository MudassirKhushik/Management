import Link from "next/link";
import { Badge, PageBody, PageHeader, primaryButton } from "@/src/components/portal/ui";
import { QuotationActions } from "@/src/components/quotations/QuotationActions";
import { ReportTable } from "@/src/components/reports/parts";
import { clientWhatsApp } from "@/src/lib/clientMessages";
import { formatPKR } from "@/src/lib/formatMoney";
import { prisma } from "@/src/lib/prisma";
import { getQuotationList } from "@/src/lib/quotations";
import { shortDate } from "@/src/lib/reportDates";
import { requireAgency } from "@/src/lib/requireAgency";
import { todayInPakistan } from "@/src/lib/subscription";
import { voucherKey } from "@/src/lib/voucherAccess";

const TONE = { Booked: "good", Expired: "plain", Waiting: "warn" } as const;

export default async function QuotationsPage() {
  const agencyId = await requireAgency();
  const [quotes, agency] = await Promise.all([
    getQuotationList(agencyId),
    prisma.agency.findUniqueOrThrow({ where: { id: agencyId }, select: { name: true, whatsappNumber: true } }),
  ]);
  return (
    <PageBody>
      <PageHeader title="Quotations" note="Rates you have sent to clients before they book">
        <Link href="/portal/quotations/add" className={primaryButton}>New quotation</Link>
      </PageHeader>
      <ReportTable
        title="All quotations"
        note="Not counted in sales, profit or reports until it becomes a booking"
        rows={quotes}
        rowKey={(q) => q.id}
        empty="No quotations yet."
        columns={[
          { name: "Quote", value: (q) => <span className="whitespace-nowrap"><strong className="font-semibold">{q.quoteNumber}</strong><span className="block text-gray-600">{shortDate(todayInPakistan(q.createdAt))}</span></span> },
          { name: "Client", value: (q) => <>{q.clientName}<span className="block text-gray-600">{q.mobileNo}</span></> },
          { name: "Trip", value: (q) => <>{q.title}<span className="block text-gray-600">{q.people} {q.people === 1 ? "person" : "people"}</span></> },
          { name: "Total", money: true, value: (q) => formatPKR(q.total) },
          {
            name: "Status",
            value: (q) => (
              <>
                <Badge tone={TONE[q.status]}>{q.status}</Badge>
                <span className="mt-1 block whitespace-nowrap text-gray-600">
                  {q.booking ? <Link href={`/portal/travelers/${q.booking.id}/view`} className="underline underline-offset-2">{q.booking.voucherNumber ?? "View booking"}</Link> : `Valid till ${shortDate(q.validUntil)}`}
                </span>
              </>
            ),
          },
          {
            name: "",
            value: (q) => (
              <QuotationActions
                quote={{ id: q.id, quoteNumber: q.quoteNumber, clientName: q.clientName, title: q.title }}
                agencyName={agency.name}
                shareKey={voucherKey(agencyId, "quotation", q.id)}
                waNumber={clientWhatsApp(q.mobileNo, agency.whatsappNumber)}
                canBook={!q.booking}
              />
            ),
          },
        ]}
      />
    </PageBody>
  );
}
