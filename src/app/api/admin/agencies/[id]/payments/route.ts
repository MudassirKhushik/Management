// src/app/api/admin/agencies/[id]/payments/route.ts
//
// Subscription payments an agency made to us. Super Admin only.
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/src/lib/prisma";
import { PAYMENT_METHODS } from "@/src/lib/subscription";
import { BadRequestError, num, reqDate, routeError, str } from "@/src/lib/validation";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.isSuperAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const payments = await prisma.subscriptionPayment.findMany({
    where: { agencyId: id },
    orderBy: [{ paidOn: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(payments);
}

// POST = mark as paid: saves the payment and moves the due date, together.
export async function POST(req: Request, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.isSuperAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();

    const amount = num(body.amount, "Amount", { max: 9_999_999_999 });
    if (amount === 0) throw new BadRequestError("Amount must be more than 0.");
    const method = str(body.method);
    if (!(PAYMENT_METHODS as readonly string[]).includes(method)) {
      throw new BadRequestError("Please choose a payment method.");
    }
    const paidOn = reqDate(body.paidOn, "Payment date");
    const paidUntil = reqDate(body.paidUntil, "Next due date");
    if (paidUntil <= paidOn) {
      throw new BadRequestError("Next due date must be after the payment date.");
    }

    const agency = await prisma.agency.findUnique({ where: { id }, select: { id: true } });
    if (!agency) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [payment] = await prisma.$transaction([
      prisma.subscriptionPayment.create({
        data: { agencyId: id, amount, method, paidOn, paidUntil, note: str(body.note) || null },
      }),
      prisma.agency.update({ where: { id }, data: { subscriptionDueAt: paidUntil } }),
    ]);
    return NextResponse.json(payment);
  } catch (error) {
    return routeError(error, "admin/agencies/payments POST");
  }
}
