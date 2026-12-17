// src/app/api/travelers/route.ts
//
// PackageBooking = the combined wizard. Section toggles decide which entry
// types get rows; every entry model is shared with its standalone booking
// via nullable dual FKs. Vendor now lives per entry row (hotel/transport/
// flight/visa each carry their own vendorId) instead of one field on the
// whole booking — matching every other booking type.
// (Row builders now live in src/lib/sectionBuilders.ts.)

import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { auth } from "../../../../auth";
import { getNextSequenceNumber } from "@/src/lib/sequenceHelpers";
import { buildSectionCreates, packageRowsForVendorCheck } from "@/src/lib/sectionBuilders";
import { assertVendorsOwned } from "@/src/lib/tenantChecks";
import { num, routeError } from "@/src/lib/validation";

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookings = await prisma.packageBooking.findMany({
      where: { agencyId: session.user.agencyId },
      include: {
        hotels: { include: { vendor: true } },
        transportSegments: { include: { vendor: true } },
        flightSegments: { include: { vendor: true } },
        visaEntries: { include: { vendor: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const grouped = await prisma.payment.groupBy({
      by: ["bookingId"],
      where: {
        bookingType: "package",
        agencyId: session.user.agencyId,
        bookingId: { in: bookings.map((b) => b.id) },
      },
      _sum: { amount: true },
    });
    const paidMap = new Map(grouped.map((g) => [g.bookingId, g._sum.amount || 0]));

    return NextResponse.json(bookings.map((b) => ({ ...b, totalPaid: paidMap.get(b.id) || 0 })));
  } catch (error) {
    return routeError(error, "GET /api/travelers");
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session || !session.user?.agencyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    if (body.includeHotels && (!body.exchangeRate || parseFloat(body.exchangeRate) <= 0)) {
      return NextResponse.json(
        { error: "Exchange rate is required when the package includes hotels." },
        { status: 400 }
      );
    }

    const sections = buildSectionCreates(body); // validates every row first
    await assertVendorsOwned(session.user.agencyId, packageRowsForVendorCheck(body));

    const voucherNumber = await getNextSequenceNumber(session.user.agencyId, "package");

    const booking = await prisma.packageBooking.create({
      data: {
        agencyId: session.user.agencyId,
        voucherNumber,
        agentName: body.agentName,
        guestName: body.guestName,
        nationality: body.nationality,
        mobileNo: body.mobileNo || "",
        referenceNo: body.referenceNo || null,
        currency: body.currency || "PKR",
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
        paymentStatus: "Pending",
        ...sections,
      },
      include: {
        hotels: { include: { vendor: true } },
        transportSegments: { include: { vendor: true } },
        flightSegments: { include: { vendor: true } },
        visaEntries: { include: { vendor: true } },
      },
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/travelers");
  }
}
