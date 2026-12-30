import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { readPassenger } from "@/src/lib/groups";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

type RouteParams = { params: Promise<{ id: string; passengerId: string }> };
const missing = () => NextResponse.json({ error: "Passenger not found." }, { status: 404 });

export async function PUT(req: Request, { params }: RouteParams) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id: groupId, passengerId } = await params;
  try {
    const data = readPassenger(await req.json());
    const { count } = await prisma.groupPassenger.updateMany({ where: { id: passengerId, groupId, group: { agencyId } }, data });
    if (!count) return missing();
    if (data.roomNumber) await prisma.groupPassenger.updateMany({ where: { groupId, roomNumber: data.roomNumber }, data: { roomType: data.roomType } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError(error, "PUT /api/groups/[id]/passengers/[passengerId]");
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id: groupId, passengerId } = await params;
  try {
    const { count } = await prisma.groupPassenger.deleteMany({ where: { id: passengerId, groupId, group: { agencyId } } });
    return count ? NextResponse.json({ success: true }) : missing();
  } catch (error) {
    return routeError(error, "DELETE /api/groups/[id]/passengers/[passengerId]");
  }
}
