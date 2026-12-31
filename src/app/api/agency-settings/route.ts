// src/app/api/agency-settings/route.ts

import { NextResponse } from "next/server";
import { auth } from "../../../../auth";
import { bookingsThisMonth, documentsThisMonth } from "@/src/lib/planCheck";
import { isPlan, monthlyLimit, PLANS } from "@/src/lib/plans";
import { prisma } from "@/src/lib/prisma";
import { BadRequestError, routeError } from "@/src/lib/validation";
import { readWhatsApp } from "@/src/lib/whatsapp";

export async function GET() {
  const session = await auth();
  if (!session?.user?.agencyId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const agency = await prisma.agency.findUnique({
    where: { id: session.user.agencyId },
    include: {
      media: { orderBy: { position: "asc" } },
      bankAccounts: { orderBy: { position: "asc" } },
    },
  });
  if (!agency) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const packageCount = await prisma.package.count({ where: { agencyId: agency.id } });

  const [bookings, documents] = await Promise.all([bookingsThisMonth(agency.id), documentsThisMonth(agency.id)]);

  return NextResponse.json({
    usage: { planKey: agency.plan, plan: isPlan(agency.plan) ? PLANS[agency.plan].name : agency.plan, limit: monthlyLimit(agency.plan), bookings, documents },
    name: agency.name,
    logoUrl: agency.logoUrl,
    aboutImageUrl: agency.aboutImageUrl,
    primaryColor: agency.primaryColor,
    cancellationPolicy: agency.cancellationPolicy,
    noShowPolicy: agency.noShowPolicy,
    importantContact: agency.importantContact,
    // Round 4 — Agency Info section
    address: agency.address,
    branches: agency.branches,
    licenseNo: agency.licenseNo,
    // Phase 1b — voucher-only contact split
    makkahContact: agency.makkahContact,
    madinahContact: agency.madinahContact,
    hotlineContact: agency.hotlineContact,
    whatsappNumber: agency.whatsappNumber,
    bankAccounts: agency.bankAccounts,
    carousel: agency.media.filter((m) => m.section === "carousel"),
    gallery: agency.media.filter((m) => m.section === "gallery"),
    packageCount,
    packageLimit: 20,
  });
}

// PUT — the singular policy fields only, all of them at once (a missing one is cleared).
// Bank accounts have their own routes (/api/bank-accounts) since there can be several of them.
export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user?.agencyId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  const updated = await prisma.agency.update({
    where: { id: session.user.agencyId },
    data: {
      cancellationPolicy: body.cancellationPolicy || null,
      noShowPolicy: body.noShowPolicy || null,
      importantContact: body.importantContact || null,
      // Round 4 — Agency Info section
      address: body.address || null,
      branches: body.branches || null,
      licenseNo: body.licenseNo || null,
      // Phase 1b — voucher-only contact split
      makkahContact: body.makkahContact || null,
      madinahContact: body.madinahContact || null,
      hotlineContact: body.hotlineContact || null,
    },
  });

  return NextResponse.json(updated);
}

// PATCH — only the WhatsApp number; every other setting stays as it is.
export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.agencyId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    if (typeof body.whatsappNumber !== "string") throw new BadRequestError("WhatsApp number is missing.");
    const { whatsappNumber } = await prisma.agency.update({
      where: { id: session.user.agencyId },
      data: { whatsappNumber: readWhatsApp(body.whatsappNumber) },
      select: { whatsappNumber: true },
    });
    return NextResponse.json({ whatsappNumber });
  } catch (error) {
    return routeError(error, "agency-settings PATCH");
  }
}
