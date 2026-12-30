"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { primaryButton } from "@/src/components/portal/ui";
import { sendJson } from "@/src/lib/sendJson";

export type AgentRow = { id: string; name: string; phone: string | null; commissionType: string | null; commissionValue: number; isActive: boolean };

// Adds an agent, or edits one.
export function AgentForm({ agent }: { agent?: AgentRow }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  const [type, setType] = useState(agent?.commissionType ?? "percent");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setSaving(true);
    setMessage(null);
    try {
      await sendJson(agent ? `/api/agents/${agent.id}` : "/api/agents", agent ? "PUT" : "POST", {
        ...Object.fromEntries(data),
        isActive: !agent || data.has("isActive"),
      });
      if (!agent) form.reset();
      setMessage({ text: "Saved.", bad: false });
      router.refresh();
    } catch (err) {
      setMessage({ text: (err as Error).message, bad: true });
    } finally {
      setSaving(false);
    }
  }

  const label = "text-sm font-medium text-gray-700";
  const input = "mt-1 block w-full border bg-white text-sm font-normal";
  return (
    <form onSubmit={save} className="p-5 pt-0">
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${label} min-w-48 flex-1`}>Name<input name="name" required maxLength={120} defaultValue={agent?.name} className={input} /></label>
        <label className={`${label} w-44`}>Phone<input name="phone" type="tel" defaultValue={agent?.phone ?? ""} className={input} /></label>
        <label className={`${label} w-52`}>Usual commission
          <select name="commissionType" value={type} onChange={(e) => setType(e.target.value)} className={input}>
            <option value="percent">Percent of the profit</option>
            <option value="fixed">Fixed amount in Rs</option>
          </select>
        </label>
        <label className={`${label} w-32`}>{type === "percent" ? "Percent" : "Amount (Rs)"}
          <input name="commissionValue" type="number" min="0" step="0.01" max={type === "percent" ? 100 : undefined} defaultValue={agent?.commissionValue || ""} className={input} />
        </label>
        <button disabled={saving} className={primaryButton}>{saving ? "Saving..." : agent ? "Save" : "Add agent"}</button>
      </div>
      {agent && (
        <label className="mt-3 flex items-center gap-2 text-sm font-medium text-gray-700">
          <input name="isActive" type="checkbox" defaultChecked={agent.isActive} className="size-4 accent-brand" />Active: offered on new bookings
        </label>
      )}
      <p className="mt-2 text-sm text-gray-600">The commission can be left empty. It is only a suggestion: each booking can have its own.</p>
      {message && <p role="status" className={`mt-2 text-sm font-medium ${message.bad ? "text-red-700" : "text-emerald-700"}`}>{message.text}</p>}
    </form>
  );
}
