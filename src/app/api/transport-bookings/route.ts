// src/app/api/transport-bookings/route.ts

import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { auth } from "../../../../auth";
import { getNextSequenceNumber } from "@/src/lib/sequenceHelpers";
import { transportRows } from "@/src/lib/sectionBuilders";
import { assertVendorsOwned } from "@/src/lib/tenantChecks";
import { num, routeError } from "@/src/lib/validation";

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookings = await prisma.transportBooking.findMany({
      where: { agencyId: session.user.agencyId },
      include: { segments: { include: { vendor: true } } },
      orderBy: { createdAt: "desc" },
    });

    const grouped = await prisma.payment.groupBy({
      by: ["bookingId"],
      where: {
        bookingType: "transport",
        agencyId: session.user.agencyId,
        bookingId: { in: bookings.map((b) => b.id) },
      },
      _sum: { amount: true },
    });
    const paidMap = new Map(grouped.map((g) => [g.bookingId, g._sum.amount || 0]));

    return NextResponse.json(bookings.map((b) => ({ ...b, totalPaid: paidMap.get(b.id) || 0 })));
  } catch (error) {
    return routeError(error, "GET /api/transport-bookings");
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const agencyId = session.user.agencyId;

    const body = await request.json();
    const segments = transportRows(body.segments);
    await assertVendorsOwned(agencyId, body.segments);

    const voucherNumber = await getNextSequenceNumber(agencyId, "transport");

    const booking = await prisma.transportBooking.create({
      data: {
        agencyId,
        voucherNumber,
        agentName: body.agentName,
        guestName: body.guestName,
        nationality: body.nationality,
        mobileNo: body.mobileNo || "",
        referenceNo: body.referenceNo || null,
        currency: body.currency || "PKR",
        discount: num(body.discount, "Discount"),
        vatPercent: num(body.vatPercent, "VAT %", { max: 100 }),
        paymentType: body.paymentType || null,
        note: body.note || null,
        showBreakdown: !!body.showBreakdown,
        paymentStatus: "Pending",
        segments: { create: segments },
      },
      include: { segments: { include: { vendor: true } } },
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/transport-bookings");
  }
}
