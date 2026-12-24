// src/lib/dashboard.ts
//
// Everything the portal Dashboard shows, worked out on the server so the
// browser receives a few totals instead of every booking. All money is PKR.

import { prisma } from "@/src/lib/prisma";
import { calendarDay, lastMonthToDate, monthKey, monthStart } from "@/src/lib/pakistanTime";
import { addMonths } from "@/src/lib/subscription";
import {
  calculateFooterTotals,
  calculatePackageLineItems,
  sumLineItems,
  type PackageSectionsForCalc,
} from "@/src/lib/pricingCalculations";

export const UPCOMING_DAYS = 30;
const DUES_SHOWN = 50;
const TREND_MONTHS = 6;

export type BookingKind = "package" | "hotel" | "transport" | "flight" | "visa";

export type Due = {
  id: string;
  kind: BookingKind;
  voucherNumber: string | null;
  guestName: string;
  amount: number;
  href: string;
};

export type ArrivalEvent = {
  id: string;
  type: "hotel" | "transport" | "flight";
  guestName: string;
  label: string;
  detail: string;
  date: string; // "YYYY-MM-DD"
  time: string | null;
  href: string;
};

const PATHS: Record<BookingKind, string> = {
  package: "/portal/travelers",
  hotel: "/portal/hotel-bookings",
  transport: "/portal/transport-bookings",
  flight: "/portal/flight-bookings",
  visa: "/portal/visa-bookings",
};

type VendorRow = { vendorId: string | null };

type Booking = {
  kind: BookingKind;
  id: string;
  voucherNumber: string | null;
  guestName: string;
  createdAt: Date;
  discount: number;
  vatPercent: number;
  hotelRate: number; // PKR per unit of the hotel rows' currency
  paymentRate: number; // PKR per unit of what the client pays in
  sections: {
    hotels?: (NonNullable<PackageSectionsForCalc["hotels"]>[number] & VendorRow)[];
    transportSegments?: (NonNullable<PackageSectionsForCalc["transportSegments"]>[number] & VendorRow)[];
    flightSegments?: (NonNullable<PackageSectionsForCalc["flightSegments"]>[number] & VendorRow)[];
    visaEntries?: (NonNullable<PackageSectionsForCalc["visaEntries"]>[number] & VendorRow)[];
  };
};

async function loadBookings(agencyId: string): Promise<Booking[]> {
  const where = { agencyId };
  const [packages, hotels, transports, flights, visas] = await Promise.all([
    prisma.packageBooking.findMany({
      where,
      include: { hotels: true, transportSegments: true, flightSegments: true, visaEntries: true },
    }),
    prisma.hotelBooking.findMany({ where, include: { hotels: true } }),
    prisma.transportBooking.findMany({ where, include: { segments: true } }),
    prisma.flightBooking.findMany({ where, include: { segments: true } }),
    prisma.visaBooking.findMany({ where, include: { entries: true } }),
  ]);

  return [
    // A package is billed in PKR; only its hotel rows are in foreign currency.
    ...packages.map((b) => ({
      ...b, kind: "package" as const, hotelRate: b.exchangeRate || 1, paymentRate: 1, sections: b,
    })),
    // A hotel booking is billed and paid in its own currency, discount included.
    ...hotels.map((b) => ({
      ...b, kind: "hotel" as const, hotelRate: 1, paymentRate: b.exchangeRate || 1, sections: { hotels: b.hotels },
    })),
    ...transports.map((b) => ({
      ...b, kind: "transport" as const, hotelRate: 1, paymentRate: 1, sections: { transportSegments: b.segments },
    })),
    ...flights.map((b) => ({
      ...b, kind: "flight" as const, hotelRate: 1, paymentRate: 1, sections: { flightSegments: b.segments },
    })),
    ...visas.map((b) => ({
      ...b, kind: "visa" as const, hotelRate: 1, paymentRate: 1, sections: { visaEntries: b.entries },
    })),
  ];
}

function bookingTotals(b: Booking) {
  const totals = calculateFooterTotals({
    ...sumLineItems(calculatePackageLineItems(b.sections, b.hotelRate)),
    discount: b.discount,
    vatPercent: b.vatPercent,
  });
  return { sales: totals.netTotal * b.paymentRate, profit: totals.profit * b.paymentRate };
}

// What each vendor is owed for the rows of one booking.
function addVendorCosts(owed: Map<string, number>, b: Booking) {
  const { hotels = [], transportSegments = [], flightSegments = [], visaEntries = [] } = b.sections;
  const add = (row: VendorRow, sections: PackageSectionsForCalc) => {
    if (!row.vendorId) return;
    const cost = sumLineItems(calculatePackageLineItems(sections, b.hotelRate)).grossBuying * b.paymentRate;
    owed.set(row.vendorId, (owed.get(row.vendorId) ?? 0) + cost);
  };
  hotels.forEach((row) => add(row, { hotels: [row] }));
  transportSegments.forEach((row) => add(row, { transportSegments: [row] }));
  flightSegments.forEach((row) => add(row, { flightSegments: [row] }));
  visaEntries.forEach((row) => add(row, { visaEntries: [row] }));
}

export async function getDashboardSummary(agencyId: string) {
  const [bookings, payments, vendorPayments, inquiries] = await Promise.all([
    loadBookings(agencyId),
    prisma.payment.groupBy({
      by: ["bookingType", "bookingId"],
      where: { agencyId },
      _sum: { amount: true },
    }),
    prisma.vendorPayment.groupBy({ by: ["vendorId"], where: { agencyId }, _sum: { amount: true } }),
    prisma.inquiry.count({ where: { agencyId, createdAt: { gte: monthStart() } } }),
  ]);

  const paid = new Map(payments.map((p) => [`${p.bookingType}:${p.bookingId}`, p._sum.amount ?? 0]));
  const paidToVendor = new Map(vendorPayments.map((p) => [p.vendorId, p._sum.amount ?? 0]));
  const thisMonth = monthKey(new Date());

  // Oldest first, ending with the current month. Months without sales stay at 0.
  const trend = new Map<string, number>();
  for (let i = TREND_MONTHS - 1; i >= 0; i--) trend.set(addMonths(`${thisMonth}-01`, -i).slice(0, 7), 0);

  const salesByKind: Record<BookingKind, number> = { package: 0, hotel: 0, transport: 0, flight: 0, visa: 0 };
  const counts: Record<BookingKind, number> = { package: 0, hotel: 0, transport: 0, flight: 0, visa: 0 };
  const owedToVendor = new Map<string, number>();
  const dues: Due[] = [];
  const lastMonth = lastMonthToDate();
  let salesLastMonth = 0;
  let sales = 0;
  let profit = 0;

  for (const b of bookings) {
    const totals = bookingTotals(b);
    const month = monthKey(b.createdAt);
    const monthSales = trend.get(month);
    if (monthSales !== undefined) trend.set(month, monthSales + totals.sales);
    if (b.createdAt >= lastMonth.from && b.createdAt < lastMonth.to) salesLastMonth += totals.sales;
    if (month === thisMonth) {
      counts[b.kind] += 1;
      salesByKind[b.kind] += totals.sales;
      sales += totals.sales;
      profit += totals.profit;
    }

    const due = totals.sales - (paid.get(`${b.kind}:${b.id}`) ?? 0) * b.paymentRate;
    if (due >= 1) {
      dues.push({
        id: b.id,
        kind: b.kind,
        voucherNumber: b.voucherNumber,
        guestName: b.guestName,
        amount: due,
        href: `${PATHS[b.kind]}/${b.id}/view`,
      });
    }
    addVendorCosts(owedToVendor, b);
  }

  // Overpaid vendors do not reduce what is owed to the others.
  let payable = 0;
  let vendorsToPay = 0;
  for (const [vendorId, owed] of owedToVendor) {
    const balance = owed - (paidToVendor.get(vendorId) ?? 0);
    if (balance >= 1) {
      payable += balance;
      vendorsToPay += 1;
    }
  }

  dues.sort((a, b) => b.amount - a.amount);
  return {
    sales,
    salesLastMonth, // same days of last month
    profit,
    receivable: dues.reduce((sum, d) => sum + d.amount, 0),
    payable,
    vendorsToPay,
    counts,
    salesByKind,
    salesByMonth: Array.from(trend, ([month, amount]) => ({ month, amount })),
    inquiries,
    unpaidBookings: dues.length,
    topDues: dues.slice(0, DUES_SHOWN),
  };
}

export async function getArrivals(agencyId: string): Promise<ArrivalEvent[]> {
  const range = { gte: calendarDay(0), lt: calendarDay(UPCOMING_DAYS + 1) };
  const guest = { select: { guestName: true } };

  const [stays, transfers, flights] = await Promise.all([
    prisma.hotelBookingEntry.findMany({
      where: {
        AND: [
          { OR: [{ hotelBooking: { agencyId } }, { packageBooking: { agencyId } }] },
          { OR: [{ checkIn: range }, { checkOut: range }] },
        ],
      },
      include: { hotelBooking: guest, packageBooking: guest },
    }),
    prisma.transportSegment.findMany({
      where: { pickupDate: range, OR: [{ booking: { agencyId } }, { packageBooking: { agencyId } }] },
      include: { booking: guest, packageBooking: guest },
    }),
    prisma.flightSegment.findMany({
      where: { departureDateTime: range, OR: [{ booking: { agencyId } }, { packageBooking: { agencyId } }] },
      include: { booking: guest, packageBooking: guest },
    }),
  ]);

  const day = (d: Date) => d.toISOString().slice(0, 10);
  const inRange = (d: Date) => d >= range.gte && d < range.lt;
  const link = (kind: BookingKind, id: string | null, packageId: string | null) =>
    packageId ? `${PATHS.package}/${packageId}/view` : `${PATHS[kind]}/${id}/view`;

  const events: ArrivalEvent[] = [];
  for (const s of stays) {
    const base = {
      type: "hotel" as const,
      guestName: (s.hotelBooking ?? s.packageBooking)?.guestName ?? "",
      detail: `${s.hotelName}, ${s.city}`,
      time: null,
      href: link("hotel", s.hotelBookingId, s.packageBookingId),
    };
    if (inRange(s.checkIn)) events.push({ ...base, id: `in-${s.id}`, label: "Check-in", date: day(s.checkIn) });
    if (inRange(s.checkOut)) events.push({ ...base, id: `out-${s.id}`, label: "Check-out", date: day(s.checkOut) });
  }
  for (const t of transfers) {
    events.push({
      id: `transfer-${t.id}`,
      type: "transport",
      guestName: (t.booking ?? t.packageBooking)?.guestName ?? "",
      label: "Pickup",
      detail: `${t.sector}, ${t.vehicle}`,
      date: day(t.pickupDate),
      time: t.pickupTime || null,
      href: link("transport", t.transportBookingId, t.packageBookingId),
    });
  }
  for (const f of flights) {
    events.push({
      id: `flight-${f.id}`,
      type: "flight",
      guestName: (f.booking ?? f.packageBooking)?.guestName ?? "",
      label: "Flight",
      detail: `${f.airline} ${f.flightNo}, ${f.departureAirport} to ${f.arrivalAirport}`,
      date: day(f.departureDateTime),
      time: f.departureDateTime.toISOString().slice(11, 16),
      href: link("flight", f.flightBookingId, f.packageBookingId),
    });
  }
  return events.sort((a, b) => `${a.date} ${a.time ?? ""}`.localeCompare(`${b.date} ${b.time ?? ""}`));
}
