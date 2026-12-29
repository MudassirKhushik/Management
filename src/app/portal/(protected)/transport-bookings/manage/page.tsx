import { ManageBookings, type ListSearchParams } from "@/src/components/bookings/ManageBookings";

export default function Page({ searchParams }: { searchParams: ListSearchParams }) {
  return <ManageBookings kind="transport" searchParams={searchParams} />;
}
