import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { readPassenger } from "@/src/lib/groups";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const group = await prisma.umrahGroup.findFirst({ where: { id: (await params).id, agencyId }, select: { id: true } });
    if (!group) return NextResponse.json({ error: "Group not found." }, { status: 404 });
    const data = readPassenger(await req.json());
    await prisma.$transaction([
      prisma.groupPassenger.create({ data: { groupId: group.id, ...data } }),
      // Everyone in a room shares its type.
      prisma.groupPassenger.updateMany({ where: { groupId: group.id, roomNumber: data.roomNumber ?? -1 }, data: { roomType: data.roomType } }),
    ]);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/groups/[id]/passengers");
  }
}
