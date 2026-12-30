import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { readGroup } from "@/src/lib/groups";
import { assertFeature } from "@/src/lib/planCheck";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

export async function POST(req: Request) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await assertFeature(agencyId, "groups");
    const { id } = await prisma.umrahGroup.create({ data: { agencyId, ...readGroup(await req.json()) } });
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/groups");
  }
}
