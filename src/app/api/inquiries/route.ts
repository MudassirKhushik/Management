import { NextResponse } from "next/server";
import { planHas } from "@/src/lib/plans";
import { prisma } from "@/src/lib/prisma";
import { BadRequestError, routeError, str } from "@/src/lib/validation";

const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_HOUR = 60; // per agency; stops a script from flooding one inbox

// PUBLIC: any visitor can ask about a package. The agency is looked up from the
// package here, never taken from the browser.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const phone = str(body.phone);
    if (!/^[+\d][\d\s()-]{6,24}$/.test(phone)) throw new BadRequestError("Please enter a valid phone number.");
    const peopleCount = Number(body.peopleCount);
    if (!Number.isInteger(peopleCount) || peopleCount < 1 || peopleCount > 1000) {
      throw new BadRequestError("Please enter how many people are travelling.");
    }

    const pkg = await prisma.package.findUnique({
      where: { id: str(body.packageId) },
      select: { id: true, agencyId: true, agency: { select: { isActive: true, publicSiteEnabled: true, plan: true } } },
    });
    if (!pkg?.agency.isActive || !pkg.agency.publicSiteEnabled || !planHas(pkg.agency.plan, "website")) {
      return NextResponse.json({ error: "This package is no longer available." }, { status: 404 });
    }

    const recent = await prisma.inquiry.count({
      where: { agencyId: pkg.agencyId, createdAt: { gte: new Date(Date.now() - HOUR_MS) } },
    });
    if (recent >= MAX_PER_HOUR) {
      return NextResponse.json({ error: "Too many requests right now. Please try again later." }, { status: 429 });
    }

    await prisma.inquiry.create({ 
      data: {
        agencyId: pkg.agencyId,
        packageId: pkg.id,
        phone,
        peopleCount,
        travelDate: str(body.travelDate).slice(0, 60) || null,
        budget: str(body.budget).slice(0, 60) || null,
      },
    });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/inquiries");
  }
}
