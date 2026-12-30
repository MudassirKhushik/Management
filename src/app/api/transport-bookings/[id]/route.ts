// src/app/api/transport-bookings/[id]/route.ts

import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { auth } from "../../../../../auth";
import { recomputeBookingPaymentStatus } from "@/src/lib/paymentHelpers";
import { transportRows } from "@/src/lib/sectionBuilders";
import { readBookingAgent } from "@/src/lib/agentInput";
import { assertVendorsOwned } from "@/src/lib/tenantChecks";
import { num, routeError } from "@/src/lib/validation";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const booking = await prisma.transportBooking.findUnique({
      where: { id },
      include: { agent: { select: { name: true } }, segments: { include: { vendor: true } } },
    });

    if (!booking || booking.agencyId !== session.user.agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const paid = await prisma.payment.aggregate({
      where: { bookingType: "transport", bookingId: id, agencyId: session.user.agencyId },
      _sum: { amount: true },
    });

    return NextResponse.json({ ...booking, totalPaid: Number(paid._sum.amount ?? 0) });
  } catch (error) {
    return routeError(error, "GET /api/transport-bookings/[id]");
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const agencyId = session.user.agencyId;

    const existing = await prisma.transportBooking.findUnique({ where: { id } });
    if (!existing || existing.agencyId !== agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await request.json();

    // Validate everything BEFORE touching the database.
    const segments = transportRows(body.segments);
    await assertVendorsOwned(agencyId, body.segments);
    const agent = await readBookingAgent(agencyId, body);

    // One transaction: if the update fails the old rows are NOT lost.
    const booking = await prisma.$transaction(
      async (tx) => {
        await tx.transportSegment.deleteMany({ where: { transportBookingId: id } });
        return tx.transportBooking.update({
          where: { id },
          data: {
            agentName: body.agentName,
            guestName: body.guestName,
            nationality: body.nationality,
            mobileNo: body.mobileNo || "",
            referenceNo: body.referenceNo || null,
            currency: "PKR", // only hotel bookings can be in another currency
            discount: num(body.discount, "Discount"),
            vatPercent: num(body.vatPercent, "VAT %", { max: 100 }),
            paymentType: body.paymentType || null,
            note: body.note || null,
            showBreakdown: !!body.showBreakdown,
            ...agent,
            // paymentStatus and voucherNumber are deliberately NOT taken from
            // the body — status is recomputed below, voucherNumber is set once.
            segments: { create: segments },
          },
          include: { segments: { include: { vendor: true } } },
        });
      },
      { timeout: 15000, maxWait: 10000 }
    );

    try {
      await recomputeBookingPaymentStatus("transport", id);
    } catch (err) {
      console.warn("Skipped payment-status recompute after edit:", (err as Error).message);
    }

    return NextResponse.json(booking);
  } catch (error) {
    return routeError(error, "PUT /api/transport-bookings/[id]");
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.transportBooking.findUnique({ where: { id } });
    if (!existing || existing.agencyId !== session.user.agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.payment.deleteMany({ where: { bookingType: "transport", bookingId: id } }),
      prisma.transportBooking.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError(error, "DELETE /api/transport-bookings/[id]");
  }
}
