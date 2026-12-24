import { PageBody, PageHeader } from "@/src/components/portal/ui";
import { prisma } from "@/src/lib/prisma";
import { PrintButton } from "./PrintButton";

type Props = { agencyId: string; title: string; period: string; controls?: React.ReactNode; children: React.ReactNode };

// Frame of every report: on screen the date controls, on paper the agency's name.
export async function ReportPage({ agencyId, title, period, controls, children }: Props) {
  const agency = await prisma.agency.findUniqueOrThrow({
    where: { id: agencyId },
    select: { name: true, logoUrl: true, address: true },
  });
  return (
    <PageBody>
      <div className="hidden items-center justify-between border-b-2 border-brand pb-3 print:flex">
        <div>
          <p className="text-lg font-semibold text-ink">{agency.name}</p>
          {agency.address && <p className="text-xs text-gray-600">{agency.address}</p>}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {agency.logoUrl && <img src={agency.logoUrl} alt="" className="h-12 w-auto object-contain" />}
      </div>
      <PageHeader title={title} note={period}><PrintButton /></PageHeader>
      {controls && <div className="print:hidden">{controls}</div>}
      {children}
    </PageBody>
  );
}
