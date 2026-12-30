// src/app/api/transport-bookings/route.ts

import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { auth } from "../../../../auth";
import { readBookingAgent } from "@/src/lib/agentInput";
import { assertBookingLimit } from "@/src/lib/planCheck";
import { getNextSequenceNumber } from "@/src/lib/sequenceHelpers";
import { transportRows } from "@/src/lib/sectionBuilders";
import { assertVendorsOwned } from "@/src/lib/tenantChecks";
import { num, routeError } from "@/src/lib/validation";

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

    await assertBookingLimit(agencyId);
    const agent = await readBookingAgent(agencyId, body);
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
        currency: "PKR", // only hotel bookings can be in another currency
        discount: num(body.discount, "Discount"),
        vatPercent: num(body.vatPercent, "VAT %", { max: 100 }),
        paymentType: body.paymentType || null,
        note: body.note || null,
        showBreakdown: !!body.showBreakdown,
        ...agent,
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
