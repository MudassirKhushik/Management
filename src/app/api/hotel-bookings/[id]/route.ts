// src/app/api/hotel-bookings/[id]/route.ts

import { NextResponse } from "next/server";
import { auth } from "../../../../../auth";
import { prisma } from "@/src/lib/prisma";
import { recomputeBookingPaymentStatus } from "@/src/lib/paymentHelpers";
import { hotelRows } from "@/src/lib/sectionBuilders";
import { readBookingAgent } from "@/src/lib/agentInput";
import { assertVendorsOwned } from "@/src/lib/tenantChecks";
import { BadRequestError, num, routeError, str } from "@/src/lib/validation";

// GET single booking
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.agencyId) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const booking = await prisma.hotelBooking.findUnique({
      where: { id },
      include: { agent: { select: { name: true } }, hotels: { include: { vendor: true } } },
    });

    if (!booking || booking.agencyId !== session.user.agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json(booking);
  } catch (error) {
    return routeError(error, "GET /api/hotel-bookings/[id]");
  }
}

// PUT: full update
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.agencyId) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }
  const agencyId = session.user.agencyId;
  const { id } = await params;

  try {
    const existing = await prisma.hotelBooking.findUnique({ where: { id } });
    if (!existing || existing.agencyId !== agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await request.json();

    const currency = str(body.currency) || "PKR";
    const exchangeRate = currency === "PKR" ? 1 : num(body.exchangeRate, "Exchange rate");
    if (exchangeRate <= 0) throw new BadRequestError("Exchange rate is required");

    // Validate EVERYTHING before touching the database.
    const hotels = hotelRows(body.hotels, null);
    await assertVendorsOwned(agencyId, body.hotels);
    const agent = await readBookingAgent(agencyId, body);

    // delete-old-rows + write-new-rows in ONE transaction: if anything fails,
    // the booking keeps its old rows instead of being left empty.
    const booking = await prisma.$transaction(
      async (tx) => {
        await tx.hotelBookingEntry.deleteMany({ where: { hotelBookingId: id } });
        return tx.hotelBooking.update({
          where: { id },
          data: {
            agentName: body.agentName,
            guestName: body.guestName,
            nationality: body.nationality,
            mobileNo: body.mobileNo || "",
            referenceNo: body.referenceNo || null,
            currency,
            discount: num(body.discount, "Discount"),
            vatPercent: num(body.vatPercent, "VAT %", { max: 100 }),
            paymentType: body.paymentType || null,
            note: body.note || null,
            // paymentStatus is NOT taken from the body — recomputed below.
            showBreakdown: !!body.showBreakdown,
            ...agent,
            exchangeRate,
            hotels: { create: hotels },
          },
          include: { hotels: { include: { vendor: true } } },
        });
      },
      { timeout: 15000, maxWait: 10000 }
    );

    // Totals may have changed, so re-check Pending / Partially Paid / Paid.
    try {
      await recomputeBookingPaymentStatus("hotel", id);
    } catch (err) {
      console.warn("Skipped payment-status recompute after edit:", (err as Error).message);
    }

    return NextResponse.json(booking);
  } catch (error) {
    return routeError(error, "PUT /api/hotel-bookings/[id]");
  }
}

// PATCH: quick single-field update. paymentStatus can no longer be set by
// hand here — it is derived from the payment ledger only.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.agencyId) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const existing = await prisma.hotelBooking.findUnique({ where: { id } });
    if (!existing || existing.agencyId !== session.user.agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await request.json();
    const booking = await prisma.hotelBooking.update({
      where: { id },
      data: {
        ...(body.showBreakdown !== undefined ? { showBreakdown: !!body.showBreakdown } : {}),
      },
    });

    return NextResponse.json(booking);
  } catch (error) {
    return routeError(error, "PATCH /api/hotel-bookings/[id]");
  }
}

// DELETE — payments are removed together with the booking (they used to be
// left behind as orphan rows on hotel bookings).
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.agencyId) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const existing = await prisma.hotelBooking.findUnique({ where: { id } });
    if (!existing || existing.agencyId !== session.user.agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.payment.deleteMany({ where: { bookingType: "hotel", bookingId: id } }),
      prisma.hotelBooking.delete({ where: { id } }),
    ]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError(error, "DELETE /api/hotel-bookings/[id]");
  }
}
