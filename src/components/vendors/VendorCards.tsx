"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconCash, IconEdit, IconEye, IconInvoice, IconTrash } from "@/src/components/portal/NavIcons";
import { Badge } from "@/src/components/portal/ui";
import { formatPKR } from "@/src/lib/formatMoney";
import { sendJson } from "@/src/lib/sendJson";
import type { VendorBalance } from "@/src/lib/vendorHelpers";
import type { VendorListRow } from "@/src/lib/vendorList";
import { VendorPaymentForm } from "./VendorPaymentForm";

function BalanceText({ balance }: { balance: VendorBalance }) {
  if (balance.tier === "toPay") return <span className="font-semibold text-red-700">To pay {formatPKR(balance.remaining)}</span>;
  if (balance.tier === "toReceive") return <span className="font-semibold text-emerald-700">To receive {formatPKR(-balance.remaining)}</span>;
  return <span className="text-gray-600">{balance.tier === "settled" ? "Settled" : "No transactions"}</span>;
}

type Props = { rows: VendorListRow[]; searching: boolean; children: React.ReactNode };

export function VendorCards({ rows, searching, children }: Props) {
  const router = useRouter();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setMessage(null);
    try {
      setMessage({ text: await action(), bad: false });
      router.refresh();
    } catch (err) {
      setMessage({ text: (err as Error).message, bad: true });
    } finally {
      setBusy(false);
    }
  }

  function remove(v: VendorListRow) {
    if (!confirm(`Remove ${v.name}? A vendor with bookings or payments is made inactive, so its ledger is kept.`)) return;
    run(async () => {
      const result = await sendJson<{ deactivated?: boolean }>(`/api/vendors/${v.id}`, "DELETE");
      return result.deactivated ? `${v.name} is now inactive. Its ledger is kept.` : `${v.name} was removed.`;
    });
  }

  return (
    <div className="space-y-4">
      {message && (
        <p role="status" className={`rounded-lg px-5 py-3 text-sm font-medium ${message.bad ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>
          {message.text}
        </p>
      )}
      {rows.length === 0 ? (
        <p className="rounded-xl border border-ink/10 bg-white px-5 py-14 text-center text-gray-600 shadow-xs">
          {searching ? "Nothing matches your search." : "No vendors yet."}
        </p>
      ) : (
        <ul className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((v) => (
            <li key={v.id} className="overflow-hidden rounded-xl border border-ink/10 bg-white shadow-xs">
              <div className="flex items-start justify-between gap-3 px-5 pt-5">
                <div className="min-w-0">
                  <Link href={`/portal/vendors/${v.id}/view`} className="block truncate text-lg font-semibold text-ink underline-offset-2 hover:text-brand hover:underline">{v.name}</Link>
                  <p className="text-sm text-gray-600">{[v.vendorCode, v.country].filter(Boolean).join(", ") || "No vendor ID"}</p>
                  <p className="min-h-5 text-sm text-gray-600">{v.phone}</p>
                </div>
                <Badge tone={v.isActive ? "good" : "plain"}>{v.isActive ? "Active" : "Inactive"}</Badge>
              </div>

              <div className="px-5 pb-4 pt-3">
                <p className="text-xl tabular-nums"><BalanceText balance={v.balance} /></p>
                <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-ink/10 pt-3 text-sm">
                  <div><dt className="text-gray-600">Bought</dt><dd className="font-medium tabular-nums text-ink">{formatPKR(v.balance.owed)}</dd></div>
                  <div><dt className="text-gray-600">Paid</dt><dd className="font-medium tabular-nums text-ink">{formatPKR(v.balance.paid)}</dd></div>
                </dl>
              </div>

              <div className="flex items-center justify-between border-t border-ink/10 bg-paper/60 py-2 pl-5 pr-3">
                <a
                  href={`/api/vendors/${v.id}/ledger/pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Print ledger of ${v.name}`}
                  className="flex items-center gap-2 text-sm font-semibold text-brand underline-offset-2 hover:underline"
                >
                  <IconInvoice />Print ledger
                </a>
                <span className="flex">
                  <IconAction label="Record payment" onClick={() => setPayingId(payingId === v.id ? null : v.id)}><IconCash /></IconAction>
                  <IconAction label="View" href={`/portal/vendors/${v.id}/view`}><IconEye /></IconAction>
                  <IconAction label="Edit" href={`/portal/vendors/${v.id}/edit`}><IconEdit /></IconAction>
                  <IconAction label="Delete" onClick={() => remove(v)} disabled={busy}><IconTrash /></IconAction>
                </span>
              </div>
              {payingId === v.id && (
                <div className="border-t border-ink/10 px-5 py-4"><VendorPaymentForm vendorId={v.id} onDone={() => setPayingId(null)} /></div>
              )}
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && <div className="overflow-hidden rounded-xl border border-ink/10 bg-white shadow-xs">{children}</div>}
    </div>
  );
}
