import { FlightBookingForm } from "@/src/components/booking/FlightBookingForm";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ copy?: string }> };

export default async function EditFlightBookingPage({ params, searchParams }: Props) {
  const { id } = await params;
  return (await searchParams).copy === "1" ? <FlightBookingForm copyId={id} /> : <FlightBookingForm id={id} />;
}
