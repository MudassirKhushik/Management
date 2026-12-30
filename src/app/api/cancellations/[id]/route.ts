import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { readRefund } from "@/src/lib/cancellations";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

// Corrects the refund, for example when the rest is given back later.
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const row = await prisma.cancellation.findFirst({ where: { id: (await params).id, agencyId } });
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const { refund } = await req.json();
    await prisma.cancellation.update({ where: { id: row.id }, data: { refundAmount: readRefund(refund, Number(row.paidAmount)) } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError(error, "PUT /api/cancellations/[id]");
  }
}
