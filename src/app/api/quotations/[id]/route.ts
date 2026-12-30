import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { readQuotation } from "@/src/lib/quotations";
import { routeError } from "@/src/lib/validation";

type RouteParams = { params: Promise<{ id: string }> };
const missing = () => NextResponse.json({ error: "Quotation not found." }, { status: 404 });

export async function PUT(req: Request, { params }: RouteParams) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { count } = await prisma.quotation.updateMany({ where: { id: (await params).id, agencyId }, data: readQuotation(await req.json()) });
    return count ? NextResponse.json({ success: true }) : missing();
  } catch (error) {
    return routeError(error, "PUT /api/quotations/[id]");
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { count } = await prisma.quotation.deleteMany({ where: { id: (await params).id, agencyId } });
    return count ? NextResponse.json({ success: true }) : missing();
  } catch (error) {
    return routeError(error, "DELETE /api/quotations/[id]");
  }
}
