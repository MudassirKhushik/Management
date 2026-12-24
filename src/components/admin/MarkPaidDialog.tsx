"use client";

import { useState } from "react";
import { Dialog, dialogInput } from "./Dialog";
import { PAYMENT_METHODS, addMonths, toDay, todayInPakistan } from "@/src/lib/subscription";

export function MarkPaidDialog({
  agency,
  onClose,
  onSaved,
}: {
  agency: { id: string; name: string; subscriptionDueAt: string | null };
  onClose: () => void;
  onSaved: () => void;
}) {
  const today = todayInPakistan();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [paidOn, setPaidOn] = useState(today);
  // One month on from the current due date, so paying early or late never shifts
  // the billing day. Editable, e.g. for a yearly payment.
  const [paidUntil, setPaidUntil] = useState(
    addMonths(agency.subscriptionDueAt ? toDay(agency.subscriptionDueAt) : today, 1)
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/agencies/${agency.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, method, paidOn, paidUntil, note }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not save the payment.");
      }
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <Dialog title={`Mark ${agency.name} as paid`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm">
          <span className="block mb-1">Amount (PKR)</span>
          <input
            type="number"
            min="1"
            step="0.01"
            required
            autoFocus
            className={dialogInput}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="block mb-1">Paid through</span>
          <select className={dialogInput} value={method} onChange={(e) => setMethod(e.target.value)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="block mb-1">Payment date</span>
            <input
              type="date"
              required
              className={dialogInput}
              value={paidOn}
              onChange={(e) => setPaidOn(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="block mb-1">Next due date</span>
            <input
              type="date"
              required
              className={dialogInput}
              value={paidUntil}
              onChange={(e) => setPaidUntil(e.target.value)}
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="block mb-1">Note (optional)</span>
          <input
            className={dialogInput}
            placeholder="e.g. transaction ID"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg border px-4 py-2 text-sm">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-lg bg-[#D2232A] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Mark as paid"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
