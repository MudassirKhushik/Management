import { PageBody, PageHeader } from "@/src/components/portal/ui";
import { prisma } from "@/src/lib/prisma";
import { PrintButton } from "./PrintButton";

type Props = { agencyId: string; title: string; period: string; controls?: React.ReactNode; excel?: React.ReactNode; children: React.ReactNode };

// Frame of every report. On paper it follows the invoice and the vendor ledger:
// logo and report name at the top, address at the end.
export async function ReportPage({ agencyId, title, period, controls, excel, children }: Props) {
  const agency = await prisma.agency.findUniqueOrThrow({
    where: { id: agencyId },
    select: { name: true, logoUrl: true, address: true, branches: true, licenseNo: true },
  });
  return (
    <PageBody>
      <div className="hidden items-start justify-between border-b-2 border-brand pb-4 print:flex">
        {agency.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={agency.logoUrl} alt={agency.name} className="h-16 w-auto max-w-56 object-contain" />
        ) : (
          <p className="text-2xl font-semibold text-ink">{agency.name}</p>
        )}
        <div className="text-right">
          <p className="text-2xl font-semibold text-brand">{title}</p>
          <p className="mt-1 text-sm text-ink">{period}</p>
          {agency.licenseNo && <p className="text-xs text-gray-600">License no. {agency.licenseNo}</p>}
        </div>
      </div>
      <div className="print:hidden"><PageHeader title={title} note={period}>{excel}<PrintButton /></PageHeader></div>
      {controls && <div className="print:hidden">{controls}</div>}
      {children}
      <div className="hidden break-inside-avoid border-t border-ink/20 pt-3 text-xs text-gray-600 print:block">
        <p className="font-semibold text-ink">{agency.name}</p>
        {[agency.address, agency.branches].map((text) => text && <p key={text}>{text.trim().replace(/\s*\n\s*/g, ", ")}</p>)}
      </div>
    </PageBody>
  );
}
