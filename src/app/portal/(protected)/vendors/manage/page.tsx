import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { readListParams, type ListSearchParams } from "@/src/components/bookings/ManageBookings";
import { Pager } from "@/src/components/portal/Pager";
import { SearchBox } from "@/src/components/portal/SearchBox";
import { PageBody, PageHeader, primaryButton } from "@/src/components/portal/ui";
import { VendorTable } from "@/src/components/vendors/VendorTable";
import { getVendorList, VENDOR_PAGE_SIZE } from "@/src/lib/vendorList";

export default async function ManageVendorsPage({ searchParams }: { searchParams: ListSearchParams }) {
  const session = await auth();
  if (!session?.user?.agencyId) redirect("/portal/login");

  const { q, page } = readListParams(await searchParams);
  const { rows, total } = await getVendorList(session.user.agencyId, q, page);

  return (
    <PageBody>
      <PageHeader title="Vendors" note="All amounts are in PKR. Hotel purchases use the exchange rate saved on each booking.">
        <Link href="/portal/vendors/add" className={primaryButton}>Add vendor</Link>
      </PageHeader>
      <SearchBox initial={q} placeholder="Name, vendor ID, phone or country" />
      <VendorTable rows={rows} searching={q !== ""}>
        <Pager path="/portal/vendors/manage" q={q} page={page} pageSize={VENDOR_PAGE_SIZE} total={total} />
      </VendorTable>
    </PageBody>
  );
}
