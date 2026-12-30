import { PackageBookingForm } from "@/src/components/booking/PackageBookingForm";
import { findQuotation } from "@/src/lib/quotations";
import { requireAgency } from "@/src/lib/requireAgency";

// ?quotation=<id>: the form starts with the details of that quotation.
export default async function AddPackageBookingPage({ searchParams }: { searchParams: Promise<{ quotation?: string }> }) {
  const { quotation } = await searchParams;
  const saved = typeof quotation === "string" ? await findQuotation(await requireAgency(), quotation) : null;
  return <PackageBookingForm key={saved?.id} saved={saved ?? undefined} />;
}
