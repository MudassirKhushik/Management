// src/app/api/travelers/[id]/route.ts

import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { auth } from "../../../../../auth";
import { buildSectionCreates, packageRowsForVendorCheck } from "@/src/lib/sectionBuilders";
import { recomputeBookingPaymentStatus } from "@/src/lib/paymentHelpers";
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

    const booking = await prisma.packageBooking.findUnique({
      where: { id },
      include: { agent: { select: { name: true } },
        hotels: { include: { vendor: true } },
        transportSegments: { include: { vendor: true } },
        flightSegments: { include: { vendor: true } },
        visaEntries: { include: { vendor: true } },
      },
    });

    if (!booking || booking.agencyId !== session.user.agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const paid = await prisma.payment.aggregate({
      where: { bookingType: "package", bookingId: id, agencyId: session.user.agencyId },
      _sum: { amount: true },
    });

    return NextResponse.json({ ...booking, totalPaid: Number(paid._sum.amount ?? 0) });
  } catch (error) {
    return routeError(error, "GET /api/travelers/[id]");
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.packageBooking.findUnique({ where: { id } });
    if (!existing || existing.agencyId !== session.user.agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await request.json();

    if (body.includeHotels && (!body.exchangeRate || parseFloat(body.exchangeRate) <= 0)) {
      return NextResponse.json(
        { error: "Exchange rate is required when the package includes hotels." },
        { status: 400 }
      );
    }

    // Validate EVERYTHING before touching the database.
    const sections = buildSectionCreates(body);
    await assertVendorsOwned(session.user.agencyId, packageRowsForVendorCheck(body));
    const agent = await readBookingAgent(session.user.agencyId, body);

    // Wipe the four section types and recreate them from the payload in ONE
    // transaction — if anything fails, the booking keeps its old rows.
    const booking = await prisma.$transaction(
      async (tx) => {
        await tx.hotelBookingEntry.deleteMany({ where: { packageBookingId: id } });
        await tx.transportSegment.deleteMany({ where: { packageBookingId: id } });
        await tx.flightSegment.deleteMany({ where: { packageBookingId: id } });
        await tx.visaEntry.deleteMany({ where: { packageBookingId: id } });

        return tx.packageBooking.update({
          where: { id },
          data: {
            agentName: body.agentName,
            guestName: body.guestName,
            nationality: body.nationality,
            mobileNo: body.mobileNo || "",
            referenceNo: body.referenceNo || null,
            currency: "PKR", // only hotel bookings can be in another currency
            exchangeRate: num(body.exchangeRate, "Exchange rate") || 1,
            includeHotels: !!body.includeHotels,
            includeTransports: !!body.includeTransports,
            includeFlights: !!body.includeFlights,
            includeVisas: !!body.includeVisas,
            discount: num(body.discount, "Discount"),
            vatPercent: num(body.vatPercent, "VAT %", { max: 100 }),
            paymentType: body.paymentType || null,
            note: body.note || null,
            showBreakdown: !!body.showBreakdown,
            ...agent,
            // paymentStatus and voucherNumber deliberately NOT from the body.
            ...sections,
          },
          include: {
            hotels: { include: { vendor: true } },
            transportSegments: { include: { vendor: true } },
            flightSegments: { include: { vendor: true } },
            visaEntries: { include: { vendor: true } },
          },
        });
      },
      { timeout: 20000, maxWait: 10000 }
    );

    try {
      await recomputeBookingPaymentStatus("package", id);
    } catch (err) {
      console.warn("Skipped payment-status recompute after edit:", (err as Error).message);
    }

    return NextResponse.json(booking);
  } catch (error) {
    return routeError(error, "PUT /api/travelers/[id]");
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.packageBooking.findUnique({ where: { id } });
    if (!existing || existing.agencyId !== session.user.agencyId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.payment.deleteMany({ where: { bookingType: "package", bookingId: id } }),
      prisma.packageBooking.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError(error, "DELETE /api/travelers/[id]");
  }
}
