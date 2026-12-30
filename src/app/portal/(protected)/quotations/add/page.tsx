import { PackageBookingForm } from "@/src/components/booking/PackageBookingForm";
import { findQuotation } from "@/src/lib/quotations";
import { requireAgency } from "@/src/lib/requireAgency";

// ?from=<id>: starts as a copy of that quotation.
export default async function AddQuotationPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const saved = typeof from === "string" ? await findQuotation(await requireAgency(), from) : null;
  return <PackageBookingForm key={saved?.id} mode="quotation" saved={saved ?? undefined} />;
}
