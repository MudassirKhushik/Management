// src/app/api/visa-bookings/route.ts

import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { auth } from "../../../../auth";
import { readBookingAgent } from "@/src/lib/agentInput";
import { assertBookingLimit } from "@/src/lib/planCheck";
import { getNextSequenceNumber } from "@/src/lib/sequenceHelpers";
import { visaRows } from "@/src/lib/sectionBuilders";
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
    const entries = visaRows(body.entries);
    await assertVendorsOwned(agencyId, body.entries);

    await assertBookingLimit(agencyId);
    const agent = await readBookingAgent(agencyId, body);
    const voucherNumber = await getNextSequenceNumber(agencyId, "visa");

    const booking = await prisma.visaBooking.create({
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
        entries: { create: entries },
      },
      include: { entries: { include: { vendor: true } } },
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/visa-bookings");
  }
}
