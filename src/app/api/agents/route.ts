import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { readAgent } from "@/src/lib/agentInput";
import { assertFeature } from "@/src/lib/planCheck";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

// The agent picker on the booking forms. Answers 400 if the plan has no agents.
export async function GET() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await assertFeature(agencyId, "agents");
    const agents = await prisma.agent.findMany({
      where: { agencyId },
      select: { id: true, name: true, isActive: true, commissionType: true, commissionValue: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(agents);
  } catch (error) {
    return routeError(error, "GET /api/agents");
  }
}

export async function POST(req: Request) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await assertFeature(agencyId, "agents");
    return NextResponse.json(await prisma.agent.create({ data: { agencyId, ...readAgent(await req.json()) } }), { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "An agent with this name already exists." }, { status: 409 });
    }
    return routeError(error, "POST /api/agents");
  }
}
