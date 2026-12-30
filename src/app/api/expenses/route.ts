import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { assertFeature } from "@/src/lib/planCheck";
import { prisma } from "@/src/lib/prisma";
import { BadRequestError, num, reqDate, routeError, str } from "@/src/lib/validation";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await assertFeature(session.user.agencyId, "expenses");
    const body = await request.json();
    const category = str(body.category).slice(0, 60);
    if (!category) throw new BadRequestError("Please choose a category.");
    const amount = num(body.amount, "Amount", { max: 999_999_999_999 });
    if (amount === 0) throw new BadRequestError("Amount must be more than 0.");

    const expense = await prisma.expense.create({
      data: {
        agencyId: session.user.agencyId,
        category,
        amount,
        spentOn: reqDate(body.spentOn, "Date"),
        note: str(body.note).slice(0, 300) || null,
      },
    });
    return NextResponse.json(expense, { status: 201 });
  } catch (error) {
    return routeError(error, "POST /api/expenses");
  }
}
