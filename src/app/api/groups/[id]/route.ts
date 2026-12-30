import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { readGroup, readStays } from "@/src/lib/groups";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

type RouteParams = { params: Promise<{ id: string }> };
const missing = () => NextResponse.json({ error: "Group not found." }, { status: 404 });

export async function PUT(req: Request, { params }: RouteParams) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const { count } = await prisma.umrahGroup.updateMany({
      where: { id: (await params).id, agencyId },
      data: { ...readGroup(body), stays: readStays(body.stays) },
    });
    return count ? NextResponse.json({ success: true }) : missing();
  } catch (error) {
    return routeError(error, "PUT /api/groups/[id]");
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { count } = await prisma.umrahGroup.deleteMany({ where: { id: (await params).id, agencyId } });
    return count ? NextResponse.json({ success: true }) : missing();
  } catch (error) {
    return routeError(error, "DELETE /api/groups/[id]");
  }
}
