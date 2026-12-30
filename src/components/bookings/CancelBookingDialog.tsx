"use client";

import { useState } from "react";
import { Dialog } from "@/src/components/admin/Dialog";
import { primaryButton } from "@/src/components/portal/ui";
import { formatAmount } from "@/src/lib/formatMoney";

type Props = {
  title: string;
  currency: string;
  paid: number;
  onClose: () => void;
  onCancel: (refund: string, note: string) => void;
  onDelete: () => void;
};

// For a booking the client has already paid something for.
export function CancelBookingDialog({ title, currency, paid, onClose, onCancel, onDelete }: Props) {
  const [refund, setRefund] = useState("");
  const [note, setNote] = useState("");
  const label = "block text-sm font-medium text-gray-700";
  const input = "mt-1 w-full border bg-white text-sm font-normal";
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onCancel(refund, note); }} className="space-y-4">
        <p className="text-sm text-gray-700">The client has paid {currency} {formatAmount(paid)}. How much are you giving back?</p>
        <label className={label}>Refund ({currency})
          <input type="number" min="0" max={paid} step="0.01" required autoFocus value={refund} onChange={(e) => setRefund(e.target.value)} className={input} />
        </label>
        <label className={label}>Note (optional)
          <input maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={input} />
        </label>
        <p className="text-sm text-gray-600">The booking is removed. The payments and the refund stay in Cancelled bookings and in your reports. If a vendor still has to be paid for it, add that under Expenses.</p>
        <div className="flex flex-wrap gap-2">
          <button className={primaryButton}>Cancel booking</button>
          <button type="button" onClick={onClose} className="rounded-lg border border-ink/15 px-4 py-2.5 text-sm font-semibold">Go back</button>
        </div>
      </form>
      <p className="mt-5 border-t border-ink/10 pt-4 text-sm text-gray-600">
        Entered by mistake?{" "}
        <button type="button" onClick={() => confirm("Delete the booking and its payments, with no record? This cannot be undone.") && onDelete()} className="font-semibold text-red-700 underline underline-offset-2">
          Delete it with its payments
        </button>
      </p>
    </Dialog>
  );
}
