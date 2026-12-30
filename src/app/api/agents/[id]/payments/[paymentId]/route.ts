import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; paymentId: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id, paymentId } = await params;
  try {
    const { count } = await prisma.agentPayment.deleteMany({ where: { id: paymentId, agentId: id, agencyId } });
    return count ? NextResponse.json({ success: true }) : NextResponse.json({ error: "Payment not found." }, { status: 404 });
  } catch (error) {
    return routeError(error, "DELETE /api/agents/[id]/payments/[paymentId]");
  }
}
