// src/lib/planCheck.ts
// The server side of the plans: what this agency may do, and its use this month.

import { cache } from "react";
import type { BookingKind } from "@/src/lib/bookingKinds";
import { monthKey, monthStart } from "@/src/lib/pakistanTime";
import { FEATURES, monthlyLimit, planHas, PLANS, type Feature } from "@/src/lib/plans";
import { prisma } from "@/src/lib/prisma";
import { BadRequestError } from "@/src/lib/validation";

export const getPlan = cache(async (agencyId: string): Promise<string> => {
  const agency = await prisma.agency.findUnique({ where: { id: agencyId }, select: { plan: true } });
  return agency?.plan ?? "basic";
});

export async function assertFeature(agencyId: string, feature: Feature) {
  if (!planHas(await getPlan(agencyId), feature)) {
    throw new BadRequestError(`${FEATURES[feature].name}: this is in the ${PLANS[FEATURES[feature].plan].name} plan.`);
  }
}

export async function bookingsThisMonth(agencyId: string): Promise<number> {
  const query = { where: { agencyId, createdAt: { gte: monthStart() } } };
  const counts = await Promise.all([
    prisma.packageBooking.count(query), prisma.hotelBooking.count(query), prisma.transportBooking.count(query),
    prisma.flightBooking.count(query), prisma.visaBooking.count(query),
  ]);
  return counts.reduce((sum, n) => sum + n, 0);
}

export const documentsThisMonth = (agencyId: string) =>
  prisma.documentUse.count({ where: { agencyId, month: monthKey(new Date()) } });

export async function assertBookingLimit(agencyId: string) {
  const limit = monthlyLimit(await getPlan(agencyId));
  if (limit !== null && (await bookingsThisMonth(agencyId)) >= limit) {
    throw new BadRequestError(`Your plan allows ${limit} bookings a month, and you have used them all. Contact MY Digital Solutions to upgrade.`);
  }
}

// Notes that an invoice or voucher was made. False = the month's limit is used up.
// Opening one that was already made this month is always allowed.
export async function recordDocument(agencyId: string, kind: BookingKind, bookingId: string, variant: string): Promise<boolean> {
  const key = { agencyId, month: monthKey(new Date()), document: `${kind}:${bookingId}:${variant}` };
  const limit = monthlyLimit(await getPlan(agencyId));
  if (limit !== null) {
    const known = await prisma.documentUse.findUnique({ where: { agencyId_month_document: key } });
    if (!known && (await documentsThisMonth(agencyId)) >= limit) return false;
  }
  await prisma.documentUse.createMany({ data: [key], skipDuplicates: true });
  return true;
}
