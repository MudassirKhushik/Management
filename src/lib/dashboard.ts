// src/lib/dashboard.ts
//
// Everything the portal Dashboard shows, worked out on the server so the
// browser receives a few totals instead of every booking. All money is PKR.

import { prisma } from "@/src/lib/prisma";
import { loadAllBookings, loadPaid, UNPAID } from "@/src/lib/bookings";
import { BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import { calendarDay, lastMonthToDate, monthKey, monthStart } from "@/src/lib/pakistanTime";
import { addMonths } from "@/src/lib/subscription";
import { getVendorBalances } from "@/src/lib/vendorHelpers";

export const UPCOMING_DAYS = 30;
const DUES_SHOWN = 50;
const TREND_MONTHS = 6;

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

export async function getDashboardSummary(agencyId: string) {
  const thisMonth = monthKey(new Date());
  const firstMonth = addMonths(`${thisMonth}-01`, 1 - TREND_MONTHS).slice(0, 7);
  const trendStart = monthStart(new Date(`${firstMonth}-02`));

  // Old bookings that are fully paid change nothing here, so they are never read.
  const [bookings, balances, inquiries] = await Promise.all([
    loadAllBookings(agencyId, { OR: [{ createdAt: { gte: trendStart } }, ...UNPAID!] }),
    getVendorBalances(agencyId),
    prisma.inquiry.count({ where: { agencyId, createdAt: { gte: monthStart() } } }),
  ]);
  const paid = await loadPaid(agencyId, bookings);

  // Oldest first, ending with the current month. Months without sales stay at 0.
  const trend = new Map<string, number>();
  for (let i = 0; i < TREND_MONTHS; i++) trend.set(addMonths(`${firstMonth}-01`, i).slice(0, 7), 0);

  const salesByKind: Record<BookingKind, number> = { package: 0, hotel: 0, transport: 0, flight: 0, visa: 0 };
  const counts: Record<BookingKind, number> = { ...salesByKind };
  const lastMonth = lastMonthToDate();
  let salesLastMonth = 0;
  let sales = 0;
  let profit = 0;

  for (const b of bookings) {
    const month = monthKey(b.createdAt);
    const monthSales = trend.get(month);
    if (monthSales !== undefined) trend.set(month, monthSales + b.sales);
    if (b.createdAt >= lastMonth.from && b.createdAt < lastMonth.to) salesLastMonth += b.sales;
    if (month === thisMonth) {
      counts[b.kind] += 1;
      salesByKind[b.kind] += b.sales;
      sales += b.sales;
      profit += b.profit;
    }
  }

  const dues = bookings
    .map((b) => ({
      id: b.id,
      kind: b.kind,
      voucherNumber: b.voucherNumber,
      guestName: b.guestName,
      amount: (b.net - paid(b)) * b.rate,
      href: `${BOOKING_KINDS[b.kind].path}/${b.id}/view`,
    }))
    .filter((d) => d.amount >= 1)
    .sort((a, b) => b.amount - a.amount);

  // Overpaid vendors do not reduce what is owed to the others.
  const owing = [...balances.values()].filter((v) => v.remaining >= 1);

  return {
    sales,
    salesLastMonth, // same days of last month
    profit,
    receivable: dues.reduce((sum, d) => sum + d.amount, 0),
    payable: owing.reduce((sum, v) => sum + v.remaining, 0),
    vendorsToPay: owing.length,
    counts,
    salesByKind,
    salesByMonth: Array.from(trend, ([month, amount]) => ({ month, amount })),
    inquiries,
    unpaidBookings: dues.length,
    topDues: dues.slice(0, DUES_SHOWN),
  };
}

export async function getArrivals(
  agencyId: string,
  range = { gte: calendarDay(0), lt: calendarDay(UPCOMING_DAYS + 1) }
): Promise<ArrivalEvent[]> {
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
    packageId ? `${BOOKING_KINDS.package.path}/${packageId}/view` : `${BOOKING_KINDS[kind].path}/${id}/view`;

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
