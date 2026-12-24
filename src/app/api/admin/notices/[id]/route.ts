import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.isSuperAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    await prisma.notice.deleteMany({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError(error, "DELETE /api/admin/notices/[id]");
  }
}
