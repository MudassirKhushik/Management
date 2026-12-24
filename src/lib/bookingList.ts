// src/lib/bookingList.ts
// One page of a Manage list. Searching and paging happen in the database.

import { prisma } from "@/src/lib/prisma";
import { loadBookings, loadPaid } from "@/src/lib/bookings";
import type { BookingKind } from "@/src/lib/bookingKinds";

export const PAGE_SIZE = 25;

export type BookingListRow = {
  id: string;
  voucherNumber: string | null;
  guestName: string;
  mobileNo: string;
  agentName: string;
  date: string;
  paymentStatus: string;
  currency: string;
  rate: number;
  items: string[];
  vendors: string[];
  sales: number; // PKR
  profit: number; // PKR
  remaining: number; // booking currency
};

function searchFilter(kind: BookingKind, q: string): Record<string, unknown> {
  if (!q) return {};
  const like = { contains: q, mode: "insensitive" as const };
  const inRows = (relation: string, ...fields: string[]) =>
    [...fields.map((f) => ({ [f]: like })), { vendor: { name: like } }].map((rule) => ({ [relation]: { some: rule } }));

  const rows = {
    package: [
      ...inRows("hotels", "hotelName", "city"),
      ...inRows("transportSegments", "sector"),
      ...inRows("flightSegments", "airline", "flightNo", "pnr"),
      ...inRows("visaEntries", "applicantName", "passportNumber"),
    ],
    hotel: inRows("hotels", "hotelName", "city"),
    transport: inRows("segments", "sector", "vehicle"),
    flight: inRows("segments", "airline", "flightNo", "pnr"),
    visa: inRows("entries", "applicantName", "passportNumber", "visaCategory"),
  }[kind];

  return {
    OR: [
      { guestName: like }, { mobileNo: like }, { agentName: like }, { voucherNumber: like }, { referenceNo: like },
      ...rows,
    ],
  };
}

function countBookings(agencyId: string, kind: BookingKind, filter: Record<string, unknown>) {
  const query = { where: { ...filter, agencyId } as { agencyId: string } };
  switch (kind) {
    case "package": return prisma.packageBooking.count(query);
    case "hotel": return prisma.hotelBooking.count(query);
    case "transport": return prisma.transportBooking.count(query);
    case "flight": return prisma.flightBooking.count(query);
    case "visa": return prisma.visaBooking.count(query);
  }
}

export async function getBookingList(agencyId: string, kind: BookingKind, q: string, page: number) {
  const filter = searchFilter(kind, q);
  const [total, bookings] = await Promise.all([
    countBookings(agencyId, kind, filter),
    loadBookings(agencyId, kind, filter, { skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  const paid = await loadPaid(agencyId, bookings);

  const rows: BookingListRow[] = bookings.map((b) => ({
    id: b.id,
    voucherNumber: b.voucherNumber,
    guestName: b.guestName,
    mobileNo: b.mobileNo,
    agentName: b.agentName,
    date: b.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }),
    paymentStatus: b.paymentStatus,
    currency: b.currency,
    rate: b.rate,
    items: b.lines.map((l) => l.label),
    vendors: [...new Set(b.lines.flatMap((l) => l.vendorName ?? []))],
    sales: b.sales,
    profit: b.profit,
    remaining: Math.max(0, b.net - paid(b)),
  }));
  return { rows, total };
}
