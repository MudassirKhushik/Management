"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QuickPaymentForm, { type QuickPaymentPayload } from "@/src/components/booking/QuickPaymentForm";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconCash, IconChat, IconCopy, IconEdit, IconEye, IconInvoice, IconTrash, IconVoucher } from "@/src/components/portal/NavIcons";
import { EmptyState, PaymentBadge } from "@/src/components/portal/ui";
import { BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import type { BookingListRow } from "@/src/lib/bookingList";
import { formatPKR } from "@/src/lib/formatMoney";
import { sendJson } from "@/src/lib/sendJson";
import { CancelBookingDialog } from "./CancelBookingDialog";
import { SendOnWhatsApp } from "./SendOnWhatsApp";

const ITEMS_SHOWN = 2;

type Props = { kind: BookingKind; rows: BookingListRow[]; searching: boolean; children: React.ReactNode };

export function BookingTable({ kind, rows, searching, children }: Props) {
  const router = useRouter();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<BookingListRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { name, path, api } = BOOKING_KINDS[kind];

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      setPayingId(null);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const pay = (id: string, payment: QuickPaymentPayload) =>
    run(() => sendJson("/api/payments", "POST", { bookingType: kind, bookingId: id, ...payment }));

  const labelOf = (row: BookingListRow) => [row.voucherNumber, row.guestName].filter(Boolean).join(", ");

  // With money received there is a choice to make; otherwise it is a plain delete.
  function remove(row: BookingListRow) {
    if (row.paid > 0) return setCancelling(row);
    if (confirm(`Delete booking ${labelOf(row)}? This cannot be undone.`)) run(() => sendJson(`${api}/${row.id}`, "DELETE"));
  }

  return (
    <section className="overflow-hidden rounded-xl border border-ink/10 bg-white shadow-xs">
      {error && <p role="alert" className="bg-red-50 px-5 py-3 text-sm font-medium text-red-800">{error}</p>}
      {rows.length === 0 ? (
        <EmptyState>{searching ? "Nothing matches your search." : `No ${name.toLowerCase()} bookings yet.`}</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[60rem] text-sm">
            <thead>
              <tr className="text-white [&>th]:bg-brand [&>th]:px-3 [&>th]:py-3 [&>th]:font-medium [&>th:first-child]:pl-5 [&>th:last-child]:pr-5">
                <th>Voucher</th>
                <th>Guest</th>
                <th>{name === "Package" ? "Includes" : "Details"}</th>
                <th className="text-right!">Sales</th>
                <th className="text-right!">Profit</th>
                <th className="text-right!">Remaining</th>
                <th className="text-right!">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <Fragment key={b.id}>
                  <tr className="border-t border-ink/10 align-top hover:bg-paper/60 [&>td]:px-3 [&>td]:py-3.5 [&>td:first-child]:pl-5 [&>td:last-child]:pr-5">
                    <td className="whitespace-nowrap">
                      <Link href={`${path}/${b.id}/view`} className="font-semibold text-brand underline-offset-2 hover:underline">
                        {b.voucherNumber ?? "View"}
                      </Link>
                      <span className="block text-gray-600">{b.date}</span>
                    </td>
                    <td className="min-w-36">
                      <span className="block font-medium text-ink">{b.guestName}</span>
                      <span className="block text-gray-600">{b.mobileNo}</span>
                      <span className="block text-gray-600">Agent: {b.agentName}</span>
                    </td>
                    <td className="min-w-52 text-gray-700">
                      {b.items.slice(0, ITEMS_SHOWN).map((item, i) => <span key={i} className="block">{item}</span>)}
                      {b.items.length > ITEMS_SHOWN && (
                        <span className="block text-gray-600">and {b.items.length - ITEMS_SHOWN} more</span>
                      )}
                      {b.warnings.map((w, i) => <span key={i} className="block font-semibold text-red-700">{w}</span>)}
                      {b.vendors.length > 0 && <span className="block text-gray-600">Vendor: {b.vendors.join(", ")}</span>}
                    </td>
                    <td className="whitespace-nowrap text-right font-medium tabular-nums text-ink">{formatPKR(b.sales)}</td>
                    <td className={`whitespace-nowrap text-right tabular-nums ${b.profit < 0 ? "text-red-700" : "text-emerald-700"}`}>
                      {formatPKR(b.profit)}
                    </td>
                    <td className="whitespace-nowrap text-right tabular-nums text-ink">
                      {formatPKR(b.remaining * b.rate)}
                      {b.currency !== "PKR" && b.remaining > 0 && (
                        <span className="block text-gray-600">{b.currency} {b.remaining.toLocaleString("en-US", { maximumFractionDigits: 2 })}</span>
                      )}
                      <span className="mt-1.5 block"><PaymentBadge status={b.paymentStatus} /></span>
                    </td>
                    <td>
                      <div className="-my-1.5 ml-auto grid w-32 grid-cols-4">
                        <IconAction label="Record payment" onClick={() => setPayingId(payingId === b.id ? null : b.id)}><IconCash /></IconAction>
                        {b.voucherKey ? (
                          <SendOnWhatsApp kind={kind} row={b} />
                        ) : (
                          <span className="relative">
                            <IconAction label="Send on WhatsApp: in the Pro plan" href="/portal/settings"><IconChat /></IconAction>
                            <span aria-hidden="true" className="pointer-events-none absolute right-1 top-1 size-2 rounded-full bg-amber-400" />
                          </span>
                        )}
                        <IconAction label="View" href={`${path}/${b.id}/view`}><IconEye /></IconAction>
                        <IconAction label="Edit" href={`${path}/${b.id}/edit`}><IconEdit /></IconAction>
                        <IconAction label="Copy booking" href={`${path}/${b.id}/edit?copy=1`}><IconCopy /></IconAction>
                        <IconAction label="Invoice PDF" href={`${api}/${b.id}/pdf?type=invoice`} newTab><IconInvoice /></IconAction>
                        <IconAction label="Voucher PDF" href={`${api}/${b.id}/pdf?type=voucher`} newTab><IconVoucher /></IconAction>
                        <IconAction label="Cancel or delete" onClick={() => remove(b)} disabled={busy}><IconTrash /></IconAction>
                      </div>
                    </td>
                  </tr>
                  {payingId === b.id && (
                    <tr className="border-t border-ink/10 bg-paper">
                      <td colSpan={7} className="px-5 py-4">
                        <QuickPaymentForm compact currency={b.currency} rate={b.rate} saving={busy} onSubmit={(p) => pay(b.id, p)} />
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
      {cancelling && (
        <CancelBookingDialog
          title={`Cancel ${labelOf(cancelling)}`}
          currency={cancelling.currency}
          paid={cancelling.paid}
          onClose={() => setCancelling(null)}
          onCancel={(refund, note) => {
            setCancelling(null);
            run(() => sendJson("/api/bookings/cancel", "POST", { bookingType: kind, bookingId: cancelling.id, refund, note }));
          }}
          onDelete={() => {
            setCancelling(null);
            run(() => sendJson(`${api}/${cancelling.id}`, "DELETE"));
          }}
        />
      )}
    </section>
  );
}
