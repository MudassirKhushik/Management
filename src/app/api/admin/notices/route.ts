import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { BadRequestError, routeError, str } from "@/src/lib/validation";

const ALL_AGENCIES = "all";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.isSuperAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const title = str(body.title).slice(0, 120);
    const message = str(body.message).slice(0, 2000);
    if (!title || !message) throw new BadRequestError("Please write a title and a message.");

    // Sending to everyone must be asked for by name, never by leaving it empty.
    const target = str(body.target);
    if (!target) throw new BadRequestError("Please choose who gets this notice.");
    if (target !== ALL_AGENCIES && !(await prisma.agency.findUnique({ where: { id: target }, select: { id: true } }))) {
      throw new BadRequestError("That agency no longer exists.");
    }

    const notice = await prisma.notice.create({
      data: { title, message, agencyId: target === ALL_AGENCIES ? null : target },
    });
    return NextResponse.json(notice, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/admin/notices");
  }
}
