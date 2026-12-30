import Link from "next/link";
import { GroupForm } from "@/src/components/groups/GroupForm";
import { Panel } from "@/src/components/portal/Panel";
import { PageBody, PageHeader } from "@/src/components/portal/ui";
import { ReportTable } from "@/src/components/reports/parts";
import { roomsOf } from "@/src/lib/groups";
import { prisma } from "@/src/lib/prisma";
import { shortDate } from "@/src/lib/reportDates";
import { requireAgency } from "@/src/lib/requireAgency";
import { toDay } from "@/src/lib/subscription";

export default async function GroupsPage() {
  const agencyId = await requireAgency();
  const groups = await prisma.umrahGroup.findMany({
    where: { agencyId },
    include: { passengers: { select: { name: true, passportNumber: true, roomNumber: true, roomType: true } } },
    orderBy: { departOn: "desc" },
    take: 200,
  });
  return (
    <PageBody>
      <PageHeader title="Umrah groups" note="Passenger and rooming lists for the airline, visa office and hotels" />
      <Panel title="Add a group"><GroupForm /></Panel>
      <ReportTable
        title="All groups"
        rows={groups}
        rowKey={(g) => g.id}
        empty="No groups yet."
        columns={[
          { name: "Group", value: (g) => <Link href={`/portal/groups/${g.id}`} className="font-semibold text-brand underline-offset-2 hover:underline">{g.name}</Link> },
          { name: "Departure", value: (g) => shortDate(toDay(g.departOn)) },
          { name: "Return", value: (g) => shortDate(toDay(g.returnOn)) },
          { name: "Passengers", money: true, value: (g) => g.passengers.length },
          { name: "Rooms", money: true, value: (g) => roomsOf(g.passengers).length },
        ]}
      />
    </PageBody>
  );
}
