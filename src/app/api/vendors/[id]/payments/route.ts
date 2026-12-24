import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";
import { readVendorPayment } from "@/src/lib/vendorPaymentInput";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const vendor = await prisma.vendor.findFirst({ where: { id: (await params).id, agencyId }, select: { id: true } });
  if (!vendor) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const data = readVendorPayment(await request.json());
    return NextResponse.json(await prisma.vendorPayment.create({ data: { agencyId, vendorId: vendor.id, ...data } }), { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/vendors/[id]/payments");
  }
}
