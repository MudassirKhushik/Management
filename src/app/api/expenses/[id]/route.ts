import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const { count } = await prisma.expense.deleteMany({ where: { id, agencyId: session.user.agencyId } });
    if (count === 0) return NextResponse.json({ error: "This expense no longer exists." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError(error, "DELETE /api/expenses/[id]");
  }
}
