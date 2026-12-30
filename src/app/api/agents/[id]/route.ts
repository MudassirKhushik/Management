import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { readAgent } from "@/src/lib/agentInput";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

type RouteParams = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: RouteParams) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { count } = await prisma.agent.updateMany({ where: { id: (await params).id, agencyId }, data: readAgent(await req.json()) });
    return count ? NextResponse.json({ success: true }) : NextResponse.json({ error: "Agent not found." }, { status: 404 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "An agent with this name already exists." }, { status: 409 });
    }
    return routeError(error, "PUT /api/agents/[id]");
  }
}

// An agent with any history is only hidden, so the account stays complete.
export async function DELETE(_req: Request, { params }: RouteParams) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const where = { id: (await params).id, agencyId };
  try {
    const unused = { none: {} };
    const { count } = await prisma.agent.deleteMany({
      where: { ...where, payments: unused, packageBookings: unused, hotelBookings: unused, transportBookings: unused, flightBookings: unused, visaBookings: unused },
    });
    if (count) return NextResponse.json({ deactivated: false });
    const hidden = await prisma.agent.updateMany({ where, data: { isActive: false } });
    return hidden.count ? NextResponse.json({ deactivated: true }) : NextResponse.json({ error: "Agent not found." }, { status: 404 });
  } catch (error) {
    return routeError(error, "DELETE /api/agents/[id]");
  }
}
