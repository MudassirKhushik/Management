// src/app/api/visa-bookings/[id]/pdf/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { limitReachedPage, pdfAccess } from "@/src/lib/voucherAccess";
import { renderToBuffer } from "@react-pdf/renderer";
import { VisaBookingDocument } from "@/src/lib/pdf/VisaBookingDocument";
import React from "react";
import { recordDocument } from "@/src/lib/planCheck";
import { voucherQr } from "@/src/lib/voucherQr";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const { agencyId, shared } = await pdfAccess(req, "visa", id);
  if (!agencyId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const variant: "invoice" | "voucher" = searchParams.get("type") === "voucher" ? "voucher" : "invoice";

  const booking = await prisma.visaBooking.findUnique({
    where: { id },
    include: { entries: { include: { vendor: true } } },
  });

  if (!booking || booking.agencyId !== agencyId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!shared && !(await recordDocument(agencyId, "visa", id, variant))) return limitReachedPage();

  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
    include: { bankAccounts: { orderBy: { position: "asc" } } },
  });
  if (!agency) {
    return NextResponse.json({ error: "Agency not found" }, { status: 404 });
  }

  const payments = await prisma.payment.findMany({
    where: { bookingType: "visa", bookingId: id },
    include: { bankAccount: true },
    orderBy: { paidOn: "asc" },
  });

  const verifyQrDataUri = variant === "voucher" ? await voucherQr(req.url, agency, "visa", id) : null;

  try {
    const buffer = await renderToBuffer(
      React.createElement(VisaBookingDocument, {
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
    console.error("Error rendering visa booking PDF:", err);
    return NextResponse.json({ error: "Could not generate PDF." }, { status: 500 });
  }
}
