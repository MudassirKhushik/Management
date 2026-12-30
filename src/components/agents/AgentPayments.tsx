"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconTrash } from "@/src/components/portal/NavIcons";
import { primaryButton } from "@/src/components/portal/ui";
import { formatPKR } from "@/src/lib/formatMoney";
import { sendJson } from "@/src/lib/sendJson";
import { todayInPakistan } from "@/src/lib/subscription";

type Row = { id: string; amount: number; date: string; note: string | null };

export function AgentPayments({ agentId, payments }: { agentId: string; payments: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      router.refresh();
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await run(() => sendJson(`/api/agents/${agentId}/payments`, "POST", Object.fromEntries(new FormData(form))))) form.reset();
  }

  const label = "text-sm font-medium text-gray-700";
  const input = "mt-1 block w-full border bg-white text-sm font-normal";
  return (
    <>
      <form onSubmit={pay} className="flex flex-wrap items-end gap-3 px-5 pb-5">
        <label className={`${label} w-36`}>Amount (PKR)<input name="amount" type="number" min="0.01" step="0.01" required className={input} /></label>
        <label className={`${label} w-40`}>Paid on<input name="paidOn" type="date" required defaultValue={todayInPakistan()} className={input} /></label>
        <label className={`${label} min-w-40 flex-1`}>Note<input name="note" maxLength={200} className={input} /></label>
        <button disabled={busy} className={primaryButton}>Pay commission</button>
      </form>
      {error && <p role="alert" className="px-5 pb-4 text-sm font-medium text-red-700">{error}</p>}
      <ul>
        {payments.map((p) => (
          <li key={p.id} className="flex items-center gap-4 border-t border-ink/10 px-5 py-2 text-sm">
            <span className="shrink-0 tabular-nums text-gray-700">{p.date}</span>
            <span className="min-w-0 flex-1 truncate text-gray-600">{p.note}</span>
            <span className="font-medium tabular-nums text-ink">{formatPKR(p.amount)}</span>
            <IconAction
              label="Delete payment"
              disabled={busy}
              onClick={() => confirm(`Delete the payment of ${formatPKR(p.amount)}? This cannot be undone.`) && run(() => sendJson(`/api/agents/${agentId}/payments/${p.id}`, "DELETE"))}
            >
              <IconTrash />
            </IconAction>
          </li>
        ))}
      </ul>
    </>
  );
}
