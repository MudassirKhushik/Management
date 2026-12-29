"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { primaryButton, secondaryButton } from "@/src/components/portal/ui";
import { sendJson } from "@/src/lib/sendJson";
import { todayInPakistan } from "@/src/lib/subscription";

export type VendorPaymentRow = { id: string; amount: number; paidOn: string; note: string | null };
type Props = { vendorId: string; payment?: VendorPaymentRow; onDone?: () => void };

// Records a payment to a vendor, or edits one.
export function VendorPaymentForm({ vendorId, payment, onDone }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setSaving(true);
    setError("");
    try {
      const url = `/api/vendors/${vendorId}/payments`;
      await sendJson(payment ? `${url}/${payment.id}` : url, payment ? "PUT" : "POST", Object.fromEntries(new FormData(form)));
      form.reset();
      router.refresh();
      onDone?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const label = "text-sm font-medium text-gray-700";
  const input = "mt-1 block w-full border bg-white text-sm font-normal";
  return (
    <form onSubmit={save}>
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${label} w-36`}>Amount (PKR)
          <input name="amount" type="number" step="0.01" min="0.01" required defaultValue={payment?.amount} className={input} />
        </label>
        <label className={`${label} w-40`}>Paid on
          <input name="paidOn" type="date" required defaultValue={payment?.paidOn ?? todayInPakistan()} className={input} />
        </label>
        <label className={`${label} min-w-40 flex-1`}>Note
          <input name="note" maxLength={200} defaultValue={payment?.note ?? ""} className={input} />
        </label>
        <button disabled={saving} className={primaryButton}>{saving ? "Saving..." : payment ? "Save" : "Record payment"}</button>
        {payment && <button type="button" onClick={onDone} className={secondaryButton}>Cancel</button>}
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}
    </form>
  );
}
