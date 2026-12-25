// src/app/api/travelers/[id]/pdf/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { auth } from "../../../../../../auth";
import { renderToBuffer } from "@react-pdf/renderer";
import { PackageBookingDocument } from "@/src/lib/pdf/PackageBookingDocument";
import React from "react";
import { voucherQr } from "@/src/lib/voucherQr";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.agencyId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const variant: "invoice" | "voucher" = searchParams.get("type") === "voucher" ? "voucher" : "invoice";

  const booking = await prisma.packageBooking.findUnique({
    where: { id },
    include: {
      hotels: { include: { vendor: true } },
      transportSegments: { include: { vendor: true } },
      flightSegments: { include: { vendor: true } },
      visaEntries: { include: { vendor: true } },
    },
  });

  if (!booking || booking.agencyId !== session.user.agencyId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const agency = await prisma.agency.findUnique({
    where: { id: session.user.agencyId },
    include: { bankAccounts: { orderBy: { position: "asc" } } },
  });
  if (!agency) {
    return NextResponse.json({ error: "Agency not found" }, { status: 404 });
  }

  const payments = await prisma.payment.findMany({
    where: { bookingType: "package", bookingId: id },
    include: { bankAccount: true },
    orderBy: { paidOn: "asc" },
  });

  const verifyQrDataUri = variant === "voucher" ? await voucherQr(req.url, agency, "package", id) : null;

  try {
    const buffer = await renderToBuffer(
      React.createElement(PackageBookingDocument, {
        booking: { ...booking, payments },
        agency,
        variant,
        verifyQrDataUri,
        showBreakdown: booking.showBreakdown,
      }) as any
    );

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${variant}-${booking.voucherNumber || id.slice(0, 8)}.pdf"`,
      },
    });
  } catch (err) {
    console.error("Error rendering package booking PDF:", err);
    return NextResponse.json({ error: "Could not generate PDF." }, { status: 500 });
  }
}
