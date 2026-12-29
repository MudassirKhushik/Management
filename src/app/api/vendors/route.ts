import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { getNextSequenceNumber } from "@/src/lib/sequenceHelpers";
import { BadRequestError, routeError, str } from "@/src/lib/validation";

// The vendor picker on the booking forms.
export async function GET() {
  const session = await auth();
  if (!session?.user?.agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const vendors = await prisma.vendor.findMany({
    where: { agencyId: session.user.agencyId },
    select: { id: true, name: true, isActive: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(vendors);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const agencyId = session.user.agencyId;

  try {
    const body = await request.json();
    const name = str(body.name);
    if (!name) throw new BadRequestError("Vendor name is required.");

    const vendor = await prisma.vendor.create({
      data: {
        agencyId,
        vendorCode: await getNextSequenceNumber(agencyId, "vendor"),
        name,
        phone: str(body.phone) || null,
        email: str(body.email) || null,
        country: str(body.country) || null,
        address: str(body.address) || null,
        isActive: body.isActive !== false,
      },
    });
    return NextResponse.json(vendor, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A vendor with this name already exists." }, { status: 409 });
    }
    return routeError(error, "POST /api/vendors");
  }
}
