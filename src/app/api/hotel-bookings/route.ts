import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { auth } from "../../../../auth";
import { readBookingAgent } from "@/src/lib/agentInput";
import { assertBookingLimit } from "@/src/lib/planCheck";
import { getNextSequenceNumber } from "@/src/lib/sequenceHelpers";
import { hotelRows } from "@/src/lib/sectionBuilders";
import { assertVendorsOwned } from "@/src/lib/tenantChecks";
import { BadRequestError, num, routeError, str } from "@/src/lib/validation";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const agencyId = session.user.agencyId;

    const body = await request.json();

    const currency = str(body.currency) || "PKR";
    const exchangeRate = currency === "PKR" ? 1 : num(body.exchangeRate, "Exchange rate");
    if (exchangeRate <= 0) throw new BadRequestError("Exchange rate is required");

    const hotels = hotelRows(body.hotels, "RO");
    await assertVendorsOwned(agencyId, body.hotels);

    await assertBookingLimit(agencyId);
    const agent = await readBookingAgent(agencyId, body);
    const voucherNumber = await getNextSequenceNumber(agencyId, "hotel");

    const booking = await prisma.hotelBooking.create({
      data: {
        agencyId,
        agentName: body.agentName,
        guestName: body.guestName,
        nationality: body.nationality,
        mobileNo: body.mobileNo || "",
        referenceNo: body.referenceNo || null,
        voucherNumber,
        currency,
        discount: num(body.discount, "Discount"),
        vatPercent: num(body.vatPercent, "VAT %", { max: 100 }),
        paymentType: body.paymentType || "Cash",
        note: body.note || null,
        // Never taken from the browser — status comes only from real payments.
        paymentStatus: "Pending",
        showBreakdown: !!body.showBreakdown,
        ...agent,
        exchangeRate,
        hotels: { create: hotels },
      },
      include: { hotels: { include: { vendor: true } } },
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/hotel-bookings");
  }
}
