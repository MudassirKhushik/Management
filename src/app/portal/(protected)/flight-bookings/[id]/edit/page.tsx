import { FlightBookingForm } from "@/src/components/booking/FlightBookingForm";

export default async function EditFlightBookingPage({ params }: { params: Promise<{ id: string }> }) {
  return <FlightBookingForm id={(await params).id} />;
}
