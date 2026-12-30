import Link from "next/link";
import { AgentForm } from "@/src/components/agents/AgentForm";
import { ExcelButton } from "@/src/components/portal/ExcelButton";
import { PageBody, PageHeader } from "@/src/components/portal/ui";
import { Panel } from "@/src/components/portal/Panel";
import { ReportTable } from "@/src/components/reports/parts";
import { getAgentList } from "@/src/lib/agents";
import { termsText } from "@/src/lib/commission";
import { formatPKR } from "@/src/lib/formatMoney";
import { requireAgency } from "@/src/lib/requireAgency";

export default async function AgentsPage() {
  const agents = await getAgentList(await requireAgency());
  const total = (pick: (a: (typeof agents)[number]) => number) => formatPKR(agents.reduce((sum, a) => sum + pick(a), 0));
  return (
    <PageBody>
      <PageHeader title="Agents" note="Who brought which sale, and how much commission is left to pay"><ExcelButton what="agents" /></PageHeader>
      <ReportTable
        title="All agents"
        rows={agents}
        rowKey={(a) => a.id}
        empty="No agents yet. Add one below, or while you make a booking."
        columns={[
          { name: "Agent", value: (a) => <><Link href={`/portal/agents/${a.id}`} className="font-semibold text-brand underline-offset-2 hover:underline">{a.name}</Link>{!a.isActive && <span className="block text-gray-600">Inactive</span>}</> },
          { name: "Usual commission", value: (a) => termsText(a) },
          { name: "Bookings", money: true, value: (a) => a.bookings, total: agents.reduce((sum, a) => sum + a.bookings, 0) },
          { name: "Sales", money: true, value: (a) => formatPKR(a.sales), total: total((a) => a.sales) },
          { name: "Commission", money: true, value: (a) => formatPKR(a.commission), total: total((a) => a.commission) },
          { name: "Paid", money: true, value: (a) => formatPKR(a.paid), total: total((a) => a.paid) },
          { name: "Remaining", money: true, value: (a) => <strong className="font-semibold">{formatPKR(a.remaining)}</strong>, total: total((a) => a.remaining) },
        ]}
      />
      <Panel title="Add an agent"><AgentForm /></Panel>
    </PageBody>
  );
}
