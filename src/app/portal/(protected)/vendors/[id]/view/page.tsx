import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { Panel } from "@/src/components/portal/Panel";
import { Badge, EmptyState, PageBody, PageHeader, primaryButton, secondaryButton } from "@/src/components/portal/ui";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";
import { formatAmount, formatPKR } from "@/src/lib/formatMoney";
import { prisma } from "@/src/lib/prisma";
import { getVendorLedger } from "@/src/lib/vendorHelpers";

export default async function VendorViewPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/portal/login");

  const { id } = await params;
  const vendor = await prisma.vendor.findFirst({ where: { id, agencyId } });
  if (!vendor) notFound();
  const { entries, totalBought, totalPaid, remaining } = await getVendorLedger(agencyId, id);

  const contact = [vendor.vendorCode, vendor.country, vendor.phone, vendor.email, vendor.address].filter(Boolean).join(", ");
  const figures = [
    { label: "Bought", amount: totalBought },
    { label: "Paid", amount: totalPaid },
    { label: remaining < 0 ? "Vendor owes us" : "We owe vendor", amount: Math.abs(remaining) },
  ];

  return (
    <PageBody>
      <PageHeader title={vendor.name} note={contact}>
        <Link href="/portal/vendors/manage" className={secondaryButton}>All vendors</Link>
        <Link href={`/portal/vendors/${id}/edit`} className={primaryButton}>Edit and record payments</Link>
      </PageHeader>
      {!vendor.isActive && <Badge tone="plain">Inactive</Badge>}

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
        {figures.map((f) => (
          <div key={f.label} className="rounded-xl border border-ink/10 bg-white px-5 py-4 shadow-xs">
            <dt className="text-sm text-gray-600">{f.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-ink">{formatPKR(f.amount)}</dd>
          </div>
        ))}
      </dl>

      <Panel
        title="Ledger"
        note="Oldest first, in PKR"
        aside={
          <form action={`/api/vendors/${id}/ledger/pdf`} target="_blank" className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-medium text-gray-700">From<input type="date" name="from" className="mt-1 block border bg-white text-sm" /></label>
            <label className="text-sm font-medium text-gray-700">To<input type="date" name="to" className="mt-1 block border bg-white text-sm" /></label>
            <button className={primaryButton}>Print ledger</button>
          </form>
        }
      >
        {entries.length === 0 ? (
          <EmptyState>No transactions yet.</EmptyState>
        ) : (
          <div className="overflow-x-auto border-t border-ink/10">
            <table className="w-full min-w-[52rem] text-sm">
              <thead>
                <tr className="text-gray-600 [&>th]:px-3 [&>th]:py-3 [&>th]:font-medium [&>th:first-child]:pl-5 [&>th:last-child]:pr-5">
                  <th>Date</th><th>Description</th><th className="text-right!">Original amount</th>
                  <th className="text-right!">Bought</th><th className="text-right!">Paid</th><th className="text-right!">Balance</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={i} className="border-t border-ink/10 align-top tabular-nums [&>td]:px-3 [&>td]:py-3 [&>td:first-child]:pl-5 [&>td:last-child]:pr-5">
                    <td className="whitespace-nowrap text-gray-700">{formatDateDDMMYYYY(e.date)}</td>
                    <td><span className="text-ink">{e.title}</span>{e.detail && <span className="block text-gray-600">{e.detail}</span>}</td>
                    <td className="whitespace-nowrap text-right text-gray-600">
                      {e.foreign && e.foreign.currency !== "PKR" && `${e.foreign.currency} ${formatAmount(e.foreign.amount)} x ${Number(e.foreign.rate.toFixed(4))}`}
                    </td>
                    <td className="whitespace-nowrap text-right text-ink">{e.type === "purchase" && formatAmount(e.amount)}</td>
                    <td className="whitespace-nowrap text-right text-emerald-700">{e.type === "payment" && formatAmount(e.amount)}</td>
                    <td className="whitespace-nowrap text-right font-medium text-ink">{formatAmount(e.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </PageBody>
  );
}
