"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconTrash } from "@/src/components/portal/NavIcons";
import { Panel } from "@/src/components/portal/Panel";
import { EmptyState, primaryButton } from "@/src/components/portal/ui";
import { EXPENSE_CATEGORIES } from "@/src/lib/expenses";
import { formatPKR } from "@/src/lib/formatMoney";
import { sendJson } from "@/src/lib/sendJson";
import { todayInPakistan } from "@/src/lib/subscription";

type Expense = { id: string; category: string; note: string | null; amount: number; date: string };

export function ExpenseManager({ expenses, period }: { expenses: Expense[]; period: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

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

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const saved = await run(() => sendJson("/api/expenses", "POST", Object.fromEntries(new FormData(form))));
    if (saved) form.reset();
  }

  const label = "block text-sm font-medium text-gray-700";
  const input = "mt-1 w-full border bg-white text-sm font-normal";
  return (
    <>
      <Panel title="Add an expense" note="Office costs only. Payments to vendors are recorded on the vendor.">
        <form onSubmit={add} className="grid grid-cols-1 items-end gap-4 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.6fr_auto]">
          <label className={label}>Category
            <select name="category" className={input}>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className={label}>Amount (PKR)<input name="amount" type="number" step="0.01" min="0.01" required className={input} /></label>
          <label className={label}>Date<input name="spentOn" type="date" defaultValue={todayInPakistan()} required className={input} /></label>
          <label className={label}>Note (optional)<input name="note" maxLength={300} className={input} /></label>
          <button disabled={busy} className={primaryButton}>{busy ? "Saving..." : "Add expense"}</button>
        </form>
        {error && <p role="alert" className="px-5 pb-5 text-sm font-medium text-red-700">{error}</p>}
      </Panel>

      <Panel title={period} note={expenses.length > 0 ? `Total ${formatPKR(total)}` : undefined}>
        {expenses.length === 0 ? (
          <EmptyState>No expenses recorded for this month.</EmptyState>
        ) : (
          <ul className="divide-y divide-ink/10 border-t border-ink/10">
            {expenses.map((e) => (
              <li key={e.id} className="flex items-center gap-4 px-5 py-2.5 text-sm">
                <span className="w-24 shrink-0 text-gray-600">{e.date}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-medium text-ink">{e.category}</span>
                  {e.note && <span className="block truncate text-gray-600">{e.note}</span>}
                </span>
                <span className="font-semibold tabular-nums text-ink">{formatPKR(e.amount)}</span>
                <IconAction
                  label={`Delete ${e.category}`}
                  disabled={busy}
                  onClick={() => confirm(`Delete this ${e.category} expense of ${formatPKR(e.amount)}?`) && run(() => sendJson(`/api/expenses/${e.id}`, "DELETE"))}
                >
                  <IconTrash />
                </IconAction>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
