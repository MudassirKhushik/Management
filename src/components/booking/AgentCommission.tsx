"use client";

import { useEffect, useState } from "react";
import { primaryButton, secondaryButton } from "@/src/components/portal/ui";
import { useAgencyTheme } from "@/src/hooks/useAgencyTheme";
import { commissionOf, termsText } from "@/src/lib/commission";
import { formatPKR } from "@/src/lib/formatMoney";
import { sendJson } from "@/src/lib/sendJson";
import type { FooterData } from "@/src/lib/sharedBookingFields";

type Agent = { id: string; name: string; isActive: boolean; commissionType: string | null; commissionValue: number };
type Props = {
  value: FooterData;
  onChange: (field: keyof FooterData, newValue: string | number) => void;
  profit: number; // PKR, before commission
};

const NEW = "__new__";
const label = "block text-sm font-medium text-gray-700";
const input = "mt-1.5 w-full border bg-white text-sm font-normal";

// Which agent brought this booking and what was agreed for it. Staff only: it is
// never printed on an invoice or voucher.
export function AgentCommission({ value, onChange, profit }: Props) {
  const [agents, setAgents] = useState<Agent[] | null>(null); // null = still loading
  const { agencyName } = useAgencyTheme();
  const [newName, setNewName] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/agents")
      .then((res) => (res.ok ? res.json() : null))
      .then(setAgents)
      .catch(() => {});
  }, []);

  if (!agents) return null;

  function choose(agent: Agent | undefined) {
    onChange("agentId", agent?.id ?? "");
    onChange("commissionType", agent?.commissionType ?? "percent");
    onChange("commissionValue", agent?.commissionValue ?? 0);
  }

  async function add() {
    setError("");
    try {
      const agent = await sendJson<Agent>("/api/agents", "POST", { name: newName });
      setAgents((list) => [...(list ?? []), agent]);
      choose(agent);
      setNewName(null);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const chosen = agents.find((a) => a.id === value.agentId);
  const commission = commissionOf(value, profit);

  return (
    <section className="rounded-xl border border-ink/10 bg-white p-5 shadow-xs">
      <h2 className="text-base font-semibold text-ink">Agent and commission</h2>
      <p className="mb-4 mt-0.5 text-sm text-gray-600">Only for your own accounts. It is not printed on the invoice or voucher.</p>

      {newName === null ? (
        <label className={label}>Agent
          <select
            className={input}
            value={value.agentId}
            onChange={(e) => (e.target.value === NEW ? setNewName("") : choose(agents.find((a) => a.id === e.target.value)))}
          >
            <option value="">{agencyName} (direct, no commission)</option>
            {agents.filter((a) => a.isActive || a.id === value.agentId).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            <option value={NEW}>+ Add new agent</option>
          </select>
        </label>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <label className={`${label} min-w-52 flex-1`}>New agent&apos;s name
            <input autoFocus maxLength={120} className={input} value={newName} onChange={(e) => setNewName(e.target.value)} />
          </label>
          <button type="button" onClick={add} disabled={!newName.trim()} className={primaryButton}>Save agent</button>
          <button type="button" onClick={() => setNewName(null)} className={secondaryButton}>Cancel</button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}

      {value.agentId && (
        <>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className={label}>Commission for this booking
              <select className={input} value={value.commissionType} onChange={(e) => { onChange("commissionType", e.target.value); onChange("commissionValue", 0); }}>
                <option value="percent">Percent of the profit</option>
                <option value="fixed">Fixed amount in Rs</option>
              </select>
            </label>
            <label className={label}>{value.commissionType === "percent" ? "Percent" : "Amount (Rs)"}
              <input
                type="number" min="0" step="0.01" max={value.commissionType === "percent" ? 100 : undefined}
                className={input}
                value={value.commissionValue || ""}
                onChange={(e) => onChange("commissionValue", parseFloat(e.target.value) || 0)}
              />
            </label>
          </div>
          {chosen?.commissionType && (
            <p className="mt-2 text-sm text-gray-600">Usual rate of {chosen.name}: {termsText(chosen)}. Change it here if you agreed something else for this booking.</p>
          )}
          <dl className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-paper p-4 text-sm">
            <div><dt className="text-gray-600">Profit</dt><dd className="font-semibold tabular-nums text-ink">{formatPKR(profit)}</dd></div>
            <div><dt className="text-gray-600">Commission</dt><dd className="font-semibold tabular-nums text-red-700">{formatPKR(commission)}</dd></div>
            <div><dt className="text-gray-600">Your profit</dt><dd className="font-semibold tabular-nums text-emerald-700">{formatPKR(profit - commission)}</dd></div>
          </dl>
        </>
      )}
    </section>
  );
}
