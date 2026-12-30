import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";
import { readVendorPayment } from "@/src/lib/vendorPaymentInput";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const agent = await prisma.agent.findFirst({ where: { id: (await params).id, agencyId }, select: { id: true } });
    if (!agent) return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    await prisma.agentPayment.create({ data: { agencyId, agentId: agent.id, ...readVendorPayment(await req.json()) } });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/agents/[id]/payments");
  }
}
