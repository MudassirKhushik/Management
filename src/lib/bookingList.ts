// src/lib/bookingList.ts
// One page of a Manage list. Searching and paging happen in the database.

import { prisma } from "@/src/lib/prisma";
import { loadBookings, loadPaid } from "@/src/lib/bookings";
import { clientWhatsApp } from "@/src/lib/clientMessages";
import { expiryNote } from "@/src/lib/expiry";
import { planHas } from "@/src/lib/plans";
import { voucherKey } from "@/src/lib/voucherAccess";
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
  paid: number; // booking currency
  warnings: string[];
  waNumber: string; // "" = not known
  voucherKey: string | null; // opens the voucher without a login; null = not in this plan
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

// Every booking that matches the search, not just one page.
export async function getBookingsForExport(agencyId: string, kind: BookingKind, q: string) {
  const bookings = await loadBookings(agencyId, kind, searchFilter(kind, q));
  const paid = await loadPaid(agencyId, bookings);
  return bookings.map((b) => ({ ...b, paid: paid(b) }));
}

export async function getBookingList(agencyId: string, kind: BookingKind, q: string, page: number) {
  const filter = searchFilter(kind, q);
  const [total, bookings, agency] = await Promise.all([
    countBookings(agencyId, kind, filter),
    loadBookings(agencyId, kind, filter, { skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.agency.findUnique({ where: { id: agencyId }, select: { whatsappNumber: true, plan: true } }),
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
    paid: paid(b),
    warnings: b.lines.flatMap((l) => expiryNote(l.label, l.expiryDate ?? null) ?? []),
    waNumber: clientWhatsApp(b.mobileNo, agency?.whatsappNumber ?? null),
    voucherKey: planHas(agency?.plan ?? "", "whatsapp") ? voucherKey(agencyId, kind, b.id) : null,
  }));
  return { rows, total };
}
