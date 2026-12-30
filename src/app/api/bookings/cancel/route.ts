import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { ALL_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import { cancelBooking } from "@/src/lib/cancellations";
import { BadRequestError, routeError, str } from "@/src/lib/validation";

export async function POST(req: Request) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const kind = str(body.bookingType) as BookingKind;
    if (!ALL_KINDS.includes(kind)) throw new BadRequestError("Unknown booking type.");
    const done = await cancelBooking(agencyId, kind, str(body.bookingId), body);
    return done ? NextResponse.json({ success: true }) : NextResponse.json({ error: "Booking not found." }, { status: 404 });
  } catch (error) {
    return routeError(error, "POST /api/bookings/cancel");
  }
}
