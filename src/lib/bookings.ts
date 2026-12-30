// src/lib/bookings.ts
//
// The five booking tables have different columns. This file reads any of them
// into one shape with its totals worked out, so the Dashboard, the Manage pages
// and the reports all show the same figures. All totals are PKR unless said.

import type { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import {
  calculateFlightSegmentTotals,
  calculateFooterTotals,
  calculateHotelEntryTotals,
  sumLineItems,
} from "@/src/lib/pricingCalculations";
import type { BookingKind } from "@/src/lib/bookingKinds";
import { commissionOf } from "@/src/lib/commission";

export type BookingLine = {
  type: "hotel" | "transport" | "flight" | "visa";
  label: string;
  vendorName: string | null;
  buying: number; // in the booking's billing currency
  selling: number;
  expiryDate?: Date | null; // visas only
};

export type Booking = {
  id: string;
  kind: BookingKind;
  voucherNumber: string | null;
  guestName: string;
  mobileNo: string;
  agentName: string;
  createdAt: Date;
  paymentStatus: string;
  currency: string; // what the client is billed and pays in
  rate: number; // PKR for 1 unit of that currency
  net: number; // what the client owes in total, in that currency
  sales: number;
  cost: number;
  commission: number; // what the agent earns
  profit: number; // after commission
  agentId: string | null;
  commissionType: string | null;
  commissionValue: number;
  lines: BookingLine[];
};

// Only columns that all five tables share.
export type BookingFilter = {
  createdAt?: { gte?: Date; lt?: Date };
  OR?: ({ createdAt: { gte: Date } } | { paymentStatus: null } | { paymentStatus: { not: string } })[];
  id?: { in: string[] };
  agentId?: string | { not: null };
};

type Page = { skip: number; take: number };

const vendor = { select: { name: true } } as const;

const INCLUDE = {
  package: {
    hotels: { include: { vendor } },
    transportSegments: { include: { vendor } },
    flightSegments: { include: { vendor } },
    visaEntries: { include: { vendor } },
  },
  hotel: { hotels: { include: { vendor } } },
  transport: { segments: { include: { vendor } } },
  flight: { segments: { include: { vendor } } },
  visa: { entries: { include: { vendor } } },
} as const;

type HotelRow = Prisma.HotelBookingEntryGetPayload<{ include: { vendor: typeof vendor } }>;
type TransportRow = Prisma.TransportSegmentGetPayload<{ include: { vendor: typeof vendor } }>;
type FlightRow = Prisma.FlightSegmentGetPayload<{ include: { vendor: typeof vendor } }>;
type VisaRow = Prisma.VisaEntryGetPayload<{ include: { vendor: typeof vendor } }>;

const hotelLine = (row: HotelRow, rate = 1): BookingLine => {
  const t = calculateHotelEntryTotals(row);
  return {
    type: "hotel",
    label: `${row.hotelName}, ${row.city}`,
    vendorName: row.vendor?.name ?? null,
    buying: t.buyingTotal * rate,
    selling: t.sellingTotal * rate,
  };
};
const transportLine = (row: TransportRow): BookingLine => ({
  type: "transport",
  label: `${row.sector} (${row.vehicle})`,
  vendorName: row.vendor?.name ?? null,
  buying: row.buyingCost,
  selling: row.sellingPrice,
});
const flightLine = (row: FlightRow): BookingLine => {
  const t = calculateFlightSegmentTotals(row);
  return {
    type: "flight",
    label: `${row.airline} ${row.flightNo}, ${row.departureAirport} to ${row.arrivalAirport}`,
    vendorName: row.vendor?.name ?? null,
    buying: t.buyingTotal,
    selling: t.sellingTotal,
  };
};
const visaLine = (row: VisaRow): BookingLine => ({
  type: "visa",
  label: `${row.applicantName} (${row.visaCategory})`,
  vendorName: row.vendor?.name ?? null,
  buying: row.buyingCost,
  selling: row.sellingPrice,
  expiryDate: row.expiryDate,
});

type Header = {
  id: string;
  voucherNumber: string | null;
  guestName: string;
  mobileNo: string;
  agentName: string;
  createdAt: Date;
  paymentStatus: string | null;
  discount: number;
  vatPercent: number;
  agentId: string | null;
  commissionType: string | null;
  commissionValue: number;
};

function toBooking(kind: BookingKind, b: Header, lines: BookingLine[], currency = "PKR", rate = 1): Booking {
  const totals = calculateFooterTotals({
    ...sumLineItems(lines.map((l) => ({ buyingCost: l.buying, sellingPrice: l.selling }))),
    discount: b.discount,
    vatPercent: b.vatPercent,
  });
  const commission = commissionOf(b, totals.profit * rate);
  return {
    id: b.id,
    kind,
    voucherNumber: b.voucherNumber,
    guestName: b.guestName,
    mobileNo: b.mobileNo,
    agentName: b.agentName,
    createdAt: b.createdAt,
    paymentStatus: b.paymentStatus ?? "Pending",
    currency,
    rate,
    net: totals.netTotal,
    sales: totals.netTotal * rate,
    cost: totals.grossBuying * rate,
    commission,
    profit: totals.profit * rate - commission,
    agentId: b.agentId,
    commissionType: b.commissionType,
    commissionValue: b.commissionValue,
    lines,
  };
}

export async function loadBookings(
  agencyId: string,
  kind: BookingKind,
  filter: BookingFilter & Record<string, unknown> = {},
  page?: Page
): Promise<Booking[]> {
  // The search conditions differ per table, so they are built by the caller.
  const query = { where: { ...filter, agencyId } as { agencyId: string }, orderBy: { createdAt: "desc" as const }, ...page };

  switch (kind) {
    case "package": {
      const rows = await prisma.packageBooking.findMany({ ...query, include: INCLUDE.package });
      // Billed in PKR; only its hotel rows are entered in foreign currency.
      return rows.map((b) =>
        toBooking(kind, b, [
          ...b.hotels.map((h) => hotelLine(h, b.exchangeRate || 1)),
          ...b.transportSegments.map(transportLine),
          ...b.flightSegments.map(flightLine),
          ...b.visaEntries.map(visaLine),
        ])
      );
    }
    case "hotel": {
      const rows = await prisma.hotelBooking.findMany({ ...query, include: INCLUDE.hotel });
      return rows.map((b) => toBooking(kind, b, b.hotels.map((h) => hotelLine(h)), b.currency, b.exchangeRate || 1));
    }
    case "transport": {
      const rows = await prisma.transportBooking.findMany({ ...query, include: INCLUDE.transport });
      return rows.map((b) => toBooking(kind, b, b.segments.map(transportLine)));
    }
    case "flight": {
      const rows = await prisma.flightBooking.findMany({ ...query, include: INCLUDE.flight });
      return rows.map((b) => toBooking(kind, b, b.segments.map(flightLine)));
    }
    case "visa": {
      const rows = await prisma.visaBooking.findMany({ ...query, include: INCLUDE.visa });
      return rows.map((b) => toBooking(kind, b, b.entries.map(visaLine)));
    }
  }
}

export async function loadAllBookings(agencyId: string, filter: BookingFilter): Promise<Booking[]> {
  const kinds: BookingKind[] = ["package", "hotel", "transport", "flight", "visa"];
  const lists = await Promise.all(kinds.map((kind) => loadBookings(agencyId, kind, filter)));
  return lists.flat().sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

const paidKey = (kind: string, id: string) => `${kind}:${id}`;

// What the client has paid for each booking, in the booking's own currency.
export async function loadPaid(agencyId: string, bookings: Booking[]) {
  const sums = await prisma.payment.groupBy({
    by: ["bookingType", "bookingId"],
    where: { agencyId, bookingId: { in: bookings.map((b) => b.id) } },
    _sum: { amount: true },
  });
  const paid = new Map(sums.map((s) => [paidKey(s.bookingType, s.bookingId), s._sum.amount ?? 0]));
  return (b: Booking) => paid.get(paidKey(b.kind, b.id)) ?? 0;
}

export const UNPAID: BookingFilter["OR"] = [{ paymentStatus: null }, { paymentStatus: { not: "Paid" } }];
