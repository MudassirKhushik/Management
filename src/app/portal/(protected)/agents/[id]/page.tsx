import Link from "next/link";
import { notFound } from "next/navigation";
import { AgentForm } from "@/src/components/agents/AgentForm";
import { AgentPayments } from "@/src/components/agents/AgentPayments";
import { ExcelButton } from "@/src/components/portal/ExcelButton";
import { Panel } from "@/src/components/portal/Panel";
import { PageBody, PageHeader, primaryButton, secondaryButton } from "@/src/components/portal/ui";
import { Figures, ReportTable } from "@/src/components/reports/parts";
import { getAgentLedger } from "@/src/lib/agents";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";
import { formatAmount } from "@/src/lib/formatMoney";
import { prisma } from "@/src/lib/prisma";
import { requireAgency } from "@/src/lib/requireAgency";

export default async function AgentPage({ params }: { params: Promise<{ id: string }> }) {
  const agencyId = await requireAgency();
  const { id } = await params;
  const agent = await prisma.agent.findFirst({ where: { id, agencyId } });
  if (!agent) notFound();
  const { entries, payments, earned, paid, remaining } = await getAgentLedger(agencyId, id);
  const rows = entries.map((e, i) => ({ ...e, key: String(i) })).reverse();

  return (
    <PageBody>
      <PageHeader title={agent.name} note={agent.phone}>
        <Link href="/portal/agents" className={secondaryButton}>All agents</Link>
        <ExcelButton what="agent-ledger" query={{ id }} />
        <a href={`/api/agents/${id}/pdf`} target="_blank" rel="noopener noreferrer" className={primaryButton}>Statement PDF</a>
      </PageHeader>
      <Figures
        items={[
          { label: "Commission earned", amount: earned },
          { label: "Paid", amount: paid },
          { label: remaining < 0 ? "Agent owes us" : "Left to pay", amount: Math.abs(remaining), strong: true },
        ]}
      />
      <Panel title="Pay commission">
        <AgentPayments
          agentId={id}
          payments={[...payments].reverse().map((p) => ({ id: p.id, amount: Number(p.amount), date: formatDateDDMMYYYY(p.paidOn), note: p.note }))}
        />
      </Panel>
      <ReportTable
        title="Account"
        note="Newest first, in PKR"
        rows={rows}
        rowKey={(e) => e.key}
        empty="No bookings with this agent yet."
        columns={[
          { name: "Date", value: (e) => formatDateDDMMYYYY(e.date) },
          { name: "Entry", value: (e) => <>{e.title}{e.detail && <span className="block text-gray-600">{e.detail}</span>}</> },
          { name: "Commission", money: true, value: (e) => e.type === "purchase" && formatAmount(e.amount) },
          { name: "Paid", money: true, value: (e) => e.type === "payment" && formatAmount(e.amount) },
          { name: "Balance", money: true, value: (e) => formatAmount(e.balance) },
        ]}
      />
      <Panel title="Details"><AgentForm key={JSON.stringify(agent)} agent={agent} /></Panel>
    </PageBody>
  );
}
