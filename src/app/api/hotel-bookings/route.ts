import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { auth } from "../../../../auth";
import { getNextSequenceNumber } from "@/src/lib/sequenceHelpers";
import { hotelRows } from "@/src/lib/sectionBuilders";
import { assertVendorsOwned } from "@/src/lib/tenantChecks";
import { BadRequestError, num, routeError } from "@/src/lib/validation";

// ==========================================
// 1. GET HANDLER: Fetch all hotel bookings
// ==========================================
export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookings = await prisma.hotelBooking.findMany({
      where: { agencyId: session.user.agencyId },
      include: { hotels: { include: { vendor: true } } },
      orderBy: { createdAt: "desc" },
    });

    const paidTotals = await prisma.payment.groupBy({
      by: ["bookingId"],
      where: {
        bookingType: "hotel",
        agencyId: session.user.agencyId,
        bookingId: { in: bookings.map((b) => b.id) },
      },
      _sum: { amount: true },
    });
    const paidMap = new Map(paidTotals.map((p) => [p.bookingId, p._sum.amount || 0]));
    const withTotals = bookings.map((b) => ({ ...b, totalPaid: paidMap.get(b.id) || 0 }));

    return NextResponse.json(withTotals);
  } catch (error) {
    // Was `return NextResponse.json([])` — that made a database outage look
    // like "no bookings yet". Now it is a real error the UI can show.
    return routeError(error, "GET /api/hotel-bookings");
  }
}

// ==========================================
// 2. POST HANDLER: Create a new hotel booking
// ==========================================
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const agencyId = session.user.agencyId;

    const body = await request.json();

    const exchangeRate = num(body.exchangeRate, "Exchange rate");
    if (exchangeRate <= 0) throw new BadRequestError("Exchange rate is required");

    const hotels = hotelRows(body.hotels, "RO");
    await assertVendorsOwned(agencyId, body.hotels);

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
        currency: body.currency || "PKR",
        discount: num(body.discount, "Discount"),
        vatPercent: num(body.vatPercent, "VAT %", { max: 100 }),
        paymentType: body.paymentType || "Cash",
        note: body.note || null,
        // Never taken from the browser — status comes only from real payments.
        paymentStatus: "Pending",
        showBreakdown: !!body.showBreakdown,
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
