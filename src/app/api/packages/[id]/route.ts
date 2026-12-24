import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { removeFile } from "@/src/lib/mediaFiles";
import { readPackage } from "@/src/lib/packageInput";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

type RouteParams = { params: Promise<{ id: string }> };

async function findOwnPackage(params: RouteParams["params"]) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const pkg = await prisma.package.findFirst({ where: { id: (await params).id, agencyId } });
  if (!pkg) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  return { pkg };
}

export async function GET(_req: Request, { params }: RouteParams) {
  const { pkg, error } = await findOwnPackage(params);
  return error ?? NextResponse.json(pkg);
}

export async function PUT(req: Request, { params }: RouteParams) {
  const { pkg, error } = await findOwnPackage(params);
  if (error) return error;
  try {
    const data = readPackage(await req.json(), pkg.agencyId, pkg.imageUrl);
    const updated = await prisma.package.update({ where: { id: pkg.id }, data });
    if (pkg.imageUrl !== updated.imageUrl) await removeFile(pkg.imageUrl, pkg.agencyId);
    return NextResponse.json(updated);
  } catch (err) {
    return routeError(err, "PUT /api/packages/[id]");
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const { pkg, error } = await findOwnPackage(params);
  if (error) return error;
  try {
    // Inquiries point at the package, so they go with it.
    await prisma.$transaction([
      prisma.inquiry.deleteMany({ where: { packageId: pkg.id } }),
      prisma.package.delete({ where: { id: pkg.id } }),
    ]);
    await removeFile(pkg.imageUrl, pkg.agencyId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return routeError(err, "DELETE /api/packages/[id]");
  }
}
