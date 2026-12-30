import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ExcelButton } from "@/src/components/portal/ExcelButton";
import { Pager } from "@/src/components/portal/Pager";
import { SearchBox } from "@/src/components/portal/SearchBox";
import { PageBody, PageHeader, primaryButton } from "@/src/components/portal/ui";
import { BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import { getBookingList, PAGE_SIZE } from "@/src/lib/bookingList";
import { BookingTable } from "./BookingTable";

export type ListSearchParams = Promise<{ q?: string | string[]; page?: string | string[] }>;

export function readListParams({ q, page }: Awaited<ListSearchParams>) {
  return {
    q: (typeof q === "string" ? q : "").trim().slice(0, 100),
    page: Math.max(1, Math.trunc(Number(page)) || 1),
  };
}

// The Manage page of every booking type.
export async function ManageBookings({ kind, searchParams }: { kind: BookingKind; searchParams: ListSearchParams }) {
  const session = await auth();
  if (!session?.user?.agencyId) redirect("/portal/login");

  const { q, page } = readListParams(await searchParams);
  const { rows, total } = await getBookingList(session.user.agencyId, kind, q, page);
  const { name, path } = BOOKING_KINDS[kind];

  return (
    <PageBody>
      <PageHeader title={`${name} bookings`} note="Sales and profit are in PKR">
        <ExcelButton what={kind} query={{ q }} />
        <Link href={`${path}/add`} className={primaryButton}>Add {name.toLowerCase()} booking</Link>
      </PageHeader>
      <SearchBox key={kind} initial={q} placeholder="Guest, phone, agent, vendor or voucher no." />
      <BookingTable kind={kind} rows={rows} searching={q !== ""}>
        <Pager path={`${path}/manage`} q={q} page={page} pageSize={PAGE_SIZE} total={total} />
      </BookingTable>
    </PageBody>
  );
}
