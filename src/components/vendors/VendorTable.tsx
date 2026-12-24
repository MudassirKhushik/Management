"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconCash, IconEdit, IconEye, IconPrint, IconTrash } from "@/src/components/portal/NavIcons";
import { Badge, EmptyState } from "@/src/components/portal/ui";
import { formatPKR } from "@/src/lib/formatMoney";
import { sendJson } from "@/src/lib/sendJson";
import type { VendorBalance } from "@/src/lib/vendorHelpers";
import type { VendorListRow } from "@/src/lib/vendorList";
import { VendorPaymentForm } from "./VendorPaymentForm";

export function BalanceText({ balance }: { balance: VendorBalance }) {
  if (balance.tier === "toPay") return <span className="font-semibold text-red-700">To pay {formatPKR(balance.remaining)}</span>;
  if (balance.tier === "toReceive") return <span className="font-semibold text-emerald-700">To receive {formatPKR(-balance.remaining)}</span>;
  return <span className="text-gray-600">{balance.tier === "settled" ? "Settled" : "No transactions"}</span>;
}

type Props = { rows: VendorListRow[]; searching: boolean; children: React.ReactNode };

export function VendorTable({ rows, searching, children }: Props) {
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
    <section className="overflow-hidden rounded-xl border border-ink/10 bg-white shadow-xs">
      {message && (
        <p role="status" className={`px-5 py-3 text-sm font-medium ${message.bad ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>
          {message.text}
        </p>
      )}
      {rows.length === 0 ? (
        <EmptyState>{searching ? "Nothing matches your search." : "No vendors yet."}</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-sm">
            <thead>
              <tr className="text-gray-600 [&>th]:px-3 [&>th]:py-3 [&>th]:font-medium [&>th:first-child]:pl-5 [&>th:last-child]:pr-5">
                <th>Vendor</th>
                <th>Phone</th>
                <th>Status</th>
                <th className="text-right!">Bought</th>
                <th className="text-right!">Paid</th>
                <th className="text-right!">Balance</th>
                <th className="text-right!">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <Fragment key={v.id}>
                  <tr className="border-t border-ink/10 hover:bg-paper/60 [&>td]:px-3 [&>td]:py-3 [&>td:first-child]:pl-5 [&>td:last-child]:pr-5">
                    <td>
                      <Link href={`/portal/vendors/${v.id}/view`} className="font-semibold text-ink underline-offset-2 hover:underline">{v.name}</Link>
                      <span className="block text-gray-600">{[v.vendorCode, v.country].filter(Boolean).join(", ")}</span>
                    </td>
                    <td className="text-gray-700">{v.phone}</td>
                    <td><Badge tone={v.isActive ? "good" : "plain"}>{v.isActive ? "Active" : "Inactive"}</Badge></td>
                    <td className="whitespace-nowrap text-right tabular-nums text-ink">{formatPKR(v.balance.owed)}</td>
                    <td className="whitespace-nowrap text-right tabular-nums text-ink">{formatPKR(v.balance.paid)}</td>
                    <td className="whitespace-nowrap text-right tabular-nums"><BalanceText balance={v.balance} /></td>
                    <td>
                      <div className="flex justify-end">
                        <IconAction label="Record payment" onClick={() => setPayingId(payingId === v.id ? null : v.id)}><IconCash /></IconAction>
                        <IconAction label="View" href={`/portal/vendors/${v.id}/view`}><IconEye /></IconAction>
                        <IconAction label="Edit" href={`/portal/vendors/${v.id}/edit`}><IconEdit /></IconAction>
                        <IconAction label="Print ledger" href={`/api/vendors/${v.id}/ledger/pdf`} newTab><IconPrint /></IconAction>
                        <IconAction label="Delete" onClick={() => remove(v)} disabled={busy}><IconTrash /></IconAction>
                      </div>
                    </td>
                  </tr>
                  {payingId === v.id && (
                    <tr className="border-t border-ink/10 bg-paper">
                      <td colSpan={7} className="px-5 py-4">
                        <VendorPaymentForm vendorId={v.id} onDone={() => setPayingId(null)} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {children}
    </section>
  );
}
