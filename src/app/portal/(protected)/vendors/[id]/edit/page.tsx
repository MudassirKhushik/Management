import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBody, PageHeader, secondaryButton } from "@/src/components/portal/ui";
import { requireAgency } from "@/src/lib/requireAgency";
import { VendorForm } from "@/src/components/vendors/VendorForm";
import { VendorPayments } from "@/src/components/vendors/VendorPayments";
import { prisma } from "@/src/lib/prisma";

export default async function EditVendorPage({ params }: { params: Promise<{ id: string }> }) {
  const agencyId = await requireAgency();
  const vendor = await prisma.vendor.findFirst({
    where: { id: (await params).id, agencyId },
    include: { vendorPayments: { orderBy: [{ paidOn: "desc" }, { createdAt: "desc" }] } },
  });
  if (!vendor) notFound();
  const { vendorPayments, ...details } = vendor;
  return (
    <PageBody>
      <PageHeader title={`Edit ${vendor.name}`}>
        <Link href={`/portal/vendors/${vendor.id}/view`} className={secondaryButton}>View ledger</Link>
      </PageHeader>
      <VendorPayments
        vendorId={vendor.id}
        payments={vendorPayments.map((p) => ({ id: p.id, amount: p.amount, note: p.note, paidOn: p.paidOn.toISOString().slice(0, 10) }))}
      />
      <VendorForm vendor={details} />
    </PageBody>
  );
}
