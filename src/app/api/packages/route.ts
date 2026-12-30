import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { PACKAGE_LIMIT, readPackage } from "@/src/lib/packageInput";
import { assertFeature } from "@/src/lib/planCheck";
import { prisma } from "@/src/lib/prisma";
import { BadRequestError, routeError } from "@/src/lib/validation";

export async function POST(req: Request) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await assertFeature(agencyId, "website");
    const data = readPackage(await req.json(), agencyId);
    if ((await prisma.package.count({ where: { agencyId } })) >= PACKAGE_LIMIT) {
      throw new BadRequestError(`You have reached the maximum of ${PACKAGE_LIMIT} packages. Remove one before adding another.`);
    }
    return NextResponse.json(await prisma.package.create({ data: { agencyId, ...data } }), { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/packages");
  }
}
