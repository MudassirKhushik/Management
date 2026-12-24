import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";
import { readVendorPayment } from "@/src/lib/vendorPaymentInput";

type RouteParams = { params: Promise<{ id: string; paymentId: string }> };

// The agency is part of every condition, so another agency's payment is simply not found.
async function ownPayment(params: RouteParams["params"]) {
  const session = await auth();
  const { id, paymentId } = await params;
  return session?.user?.agencyId ? { id: paymentId, vendorId: id, agencyId: session.user.agencyId } : null;
}

export async function PUT(request: Request, { params }: RouteParams) {
  const where = await ownPayment(params);
  if (!where) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { count } = await prisma.vendorPayment.updateMany({ where, data: readVendorPayment(await request.json()) });
    return count ? NextResponse.json({ success: true }) : NextResponse.json({ error: "Payment not found." }, { status: 404 });
  } catch (error) {
    return routeError(error, "PUT /api/vendors/[id]/payments/[paymentId]");
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const where = await ownPayment(params);
  if (!where) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { count } = await prisma.vendorPayment.deleteMany({ where });
    return count ? NextResponse.json({ success: true }) : NextResponse.json({ error: "Payment not found." }, { status: 404 });
  } catch (error) {
    return routeError(error, "DELETE /api/vendors/[id]/payments/[paymentId]");
  }
}
