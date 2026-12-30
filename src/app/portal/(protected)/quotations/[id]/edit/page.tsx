import { notFound } from "next/navigation";
import { PackageBookingForm } from "@/src/components/booking/PackageBookingForm";
import { findQuotation } from "@/src/lib/quotations";
import { requireAgency } from "@/src/lib/requireAgency";

export default async function EditQuotationPage({ params }: { params: Promise<{ id: string }> }) {
  const saved = await findQuotation(await requireAgency(), (await params).id);
  if (!saved) notFound();
  return <PackageBookingForm mode="quotation" saved={saved} editing />;
}
