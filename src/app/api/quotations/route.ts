import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { assertFeature } from "@/src/lib/planCheck";
import { prisma } from "@/src/lib/prisma";
import { readQuotation } from "@/src/lib/quotations";
import { getNextSequenceNumber } from "@/src/lib/sequenceHelpers";
import { routeError } from "@/src/lib/validation";

export async function POST(req: Request) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await assertFeature(agencyId, "quotations");
    const data = readQuotation(await req.json());
    const quoteNumber = await getNextSequenceNumber(agencyId, "quotation");
    const { id } = await prisma.quotation.create({ data: { agencyId, quoteNumber, ...data } });
    return NextResponse.json({ id, quoteNumber }, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/quotations");
  }
}
