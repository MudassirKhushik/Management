// src/components/booking/QuickPaymentForm.tsx
//
// Item 2: payment method toggle. Only shows the bank-account dropdown when
// "Bank Transfer" is selected — for "Cash" no bank account is attached.
// Reused by PaymentHistorySection (View/Edit pages) and the Manage page's
// inline quick-add row, so this logic lives in exactly one place.

"use client";

import { PkrNote } from "@/src/components/booking/PkrNote";
import { todayInPakistan } from "@/src/lib/subscription";
import { useEffect, useState } from "react";

const inputClass =
  "w-full border bg-white text-sm";
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

type BankAccount = {
  id: string;
  accountName: string | null;
  bankName: string | null;
  accountNo: string | null;
};

export type QuickPaymentPayload = {
  amountPkr: number;
  paidOn: string;
  bankAccountId: string | null;
  note: string | null;
};

export default function QuickPaymentForm({
  onSubmit,
  saving = false,
  compact = false,
  currency,
  rate = 1,
}: {
  onSubmit: (payload: QuickPaymentPayload) => Promise<void> | void;
  saving?: boolean;
  compact?: boolean;
  currency?: string; // of the booking; the amount itself is always typed in PKR
  rate?: number; // PKR for 1 unit of that currency
}) {
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(() => todayInPakistan());
  const [method, setMethod] = useState<"Cash" | "Bank Transfer">("Cash");
  const [bankAccountId, setBankAccountId] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/bank-accounts")
      .then((res) => (res.ok ? res.json() : []))
      .then(setBankAccounts)
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) {
      setError("Enter a valid amount.");
      return;
    }
    if (method === "Bank Transfer" && !bankAccountId) {
      setError("Select which bank account received this payment.");
      return;
    }
    await onSubmit({
      amountPkr: amt,
      paidOn,
      bankAccountId: method === "Bank Transfer" ? bankAccountId : null,
      note: note || null,
    });
    setAmount("");
    setNote("");
  }

  return (
    <form onSubmit={handleSubmit} className={`grid grid-cols-1 ${compact ? "sm:grid-cols-5" : "sm:grid-cols-4"} gap-3 items-end`}>
      <div>
        <label className={labelClass}>Amount received <strong className="font-bold text-ink">(PKR)</strong></label>
        <input type="number" step="0.01" placeholder="PKR" aria-label="Amount received in PKR" className={inputClass} value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Date</label>
        <input type="date" className={inputClass} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Payment Method</label>
        <select
          className={inputClass}
          value={method}
          onChange={(e) => setMethod(e.target.value as "Cash" | "Bank Transfer")}
        >
          <option value="Cash">Cash</option>
          <option value="Bank Transfer">Bank Transfer</option>
        </select>
      </div>
      {method === "Bank Transfer" && (
        <div>
          <label className={labelClass}>Bank Account</label>
          <select className={inputClass} value={bankAccountId} onChange={(e) => setBankAccountId(e.target.value)}>
            <option value="">Select account</option>
            {bankAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.bankName || acc.accountName || "Account"} {acc.accountNo ? `(${acc.accountNo})` : ""}
              </option>
            ))}
          </select>
          {bankAccounts.length === 0 && (
            <p className="text-xs text-gray-600 mt-1">Add a bank account in Settings first.</p>
          )}
        </div>
      )}
      <div>
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: "var(--brand)" }}
        >
          {saving ? "Adding..." : "Add Payment"}
        </button>
      </div>
      {!compact && (
        <div className="sm:col-span-4">
          <label className={labelClass}>Note (optional)</label>
          <input type="text" className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      )}
      <div className={`empty:hidden ${compact ? "sm:col-span-5" : "sm:col-span-4"}`}><PkrNote currency={currency} rate={rate} pkr={amount} /></div>
      {error && <p className="sm:col-span-5 text-red-700 text-sm font-medium">{error}</p>}
    </form>
  );
}
