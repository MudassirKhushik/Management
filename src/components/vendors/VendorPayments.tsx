"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconEdit, IconTrash } from "@/src/components/portal/NavIcons";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";
import { formatPKR } from "@/src/lib/formatMoney";
import { sendJson } from "@/src/lib/sendJson";
import { VendorPaymentForm, type VendorPaymentRow } from "./VendorPaymentForm";

export function VendorPayments({ vendorId, payments }: { vendorId: string; payments: VendorPaymentRow[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);

  async function remove(p: VendorPaymentRow) {
    if (!confirm(`Delete the payment of ${formatPKR(p.amount)}? This cannot be undone.`)) return;
    try {
      await sendJson(`/api/vendors/${vendorId}/payments/${p.id}`, "DELETE");
      router.refresh();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  return (
    <section className="rounded-xl border border-ink/10 bg-white shadow-xs">
      <div className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-ink">Payments to this vendor</h2>
        <VendorPaymentForm vendorId={vendorId} />
      </div>
      {payments.length === 0 ? (
        <p className="border-t border-ink/10 px-5 py-8 text-center text-gray-600">No payments yet.</p>
      ) : (
        <ul className="max-h-96 overflow-y-auto">
          {payments.map((p) => (
            <li key={p.id} className="border-t border-ink/10 px-5 py-3 text-sm">
              {editing === p.id ? (
                <VendorPaymentForm vendorId={vendorId} payment={p} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex items-center gap-4">
                  <span className="shrink-0 tabular-nums text-gray-700">{formatDateDDMMYYYY(p.paidOn)}</span>
                  <span className="min-w-0 flex-1 truncate text-gray-600">{p.note}</span>
                  <span className="font-medium tabular-nums text-ink">{formatPKR(p.amount)}</span>
                  <span className="flex">
                    <IconAction label="Edit payment" onClick={() => setEditing(p.id)}><IconEdit /></IconAction>
                    <IconAction label="Delete payment" onClick={() => remove(p)}><IconTrash /></IconAction>
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
