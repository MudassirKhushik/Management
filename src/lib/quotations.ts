// src/lib/quotations.ts
// A quotation keeps the package form as it was filled in, so it can become a booking.

import { emptyFlightRow, type FlightRow } from "@/src/lib/flightBookingTypes";
import { emptyHotelRow, type HotelRow } from "@/src/lib/hotelBookingTypes";
import { calculateFlightSegmentTotals, calculateFooterTotals, calculateHotelEntryTotals, calculatePackageLineItems, sumLineItems } from "@/src/lib/pricingCalculations";
import { prisma } from "@/src/lib/prisma";
import { toDay, todayInPakistan } from "@/src/lib/subscription";
import { emptyTransportRow, type TransportRow } from "@/src/lib/transportBookingTypes";
import { BadRequestError, num, reqDate, str } from "@/src/lib/validation";
import { emptyVisaRow, type VisaRow } from "@/src/lib/visaBookingTypes";

export type QuotationData = {
  exchangeRate: number;
  includeHotels: boolean;
  includeTransports: boolean;
  includeFlights: boolean;
  includeVisas: boolean;
  hotels: HotelRow[];
  transportSegments: TransportRow[];
  flightSegments: FlightRow[];
  visaEntries: VisaRow[];
  discount: number;
  vatPercent: number;
  note: string;
};

export type SavedQuotation = {
  id: string;
  quoteNumber: string;
  clientName: string;
  mobileNo: string;
  title: string;
  people: number;
  validUntil: string; // "YYYY-MM-DD"
  data: QuotationData;
};

const MAX_ROWS = 60;

// Keeps only the fields the form has, each with the type the form expects.
function readRows<T extends object>(rows: unknown, empty: () => T, name: string): T[] {
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, MAX_ROWS).map((row, i) =>
    Object.fromEntries(
      Object.entries(empty()).map(([key, blank]) => {
        const value = (row ?? {})[key];
        if (typeof blank === "number") return [key, num(value, `${name} ${i + 1}: ${key}`)];
        if (Array.isArray(blank)) return [key, Array.isArray(value) ? value.slice(0, MAX_ROWS).map((v) => str(v).slice(0, 120)) : blank];
        return [key, str(value).slice(0, 200)];
      })
    ) as T
  );
}

function linesOf(d: QuotationData) {
  return calculatePackageLineItems(
    {
      hotels: d.includeHotels ? d.hotels : [],
      transportSegments: d.includeTransports ? d.transportSegments : [],
      flightSegments: d.includeFlights ? d.flightSegments : [],
      visaEntries: d.includeVisas ? d.visaEntries : [],
    },
    d.exchangeRate
  );
}

export const quotationTotals = (d: QuotationData) =>
  calculateFooterTotals({ ...sumLineItems(linesOf(d)), discount: d.discount, vatPercent: d.vatPercent });

export function readQuotation(body: Record<string, unknown>) {
  const clientName = str(body.clientName).slice(0, 120);
  const title = str(body.title).slice(0, 120);
  if (!clientName) throw new BadRequestError("Client name is required.");
  if (!title) throw new BadRequestError("Write what the trip is, for example \"15 days Umrah\".");
  const people = num(body.people, "People", { max: 10_000 });
  if (!Number.isInteger(people) || people < 1) throw new BadRequestError("People must be a whole number, 1 or more.");

  const data: QuotationData = {
    exchangeRate: num(body.exchangeRate, "Exchange rate") || 1,
    includeHotels: !!body.includeHotels,
    includeTransports: !!body.includeTransports,
    includeFlights: !!body.includeFlights,
    includeVisas: !!body.includeVisas,
    hotels: readRows(body.hotels, emptyHotelRow, "Hotel"),
    transportSegments: readRows(body.transportSegments, emptyTransportRow, "Transport"),
    flightSegments: readRows(body.flightSegments, emptyFlightRow, "Flight"),
    visaEntries: readRows(body.visaEntries, emptyVisaRow, "Visa"),
    discount: num(body.discount, "Discount"),
    vatPercent: num(body.vatPercent, "VAT %", { max: 100 }),
    note: str(body.note).slice(0, 1000),
  };
  if (data.includeHotels) {
    data.hotels.forEach((h, i) => {
      if (calculateHotelEntryTotals(h).nights < 1) throw new BadRequestError(`Hotel ${i + 1}: enter check-in and check-out, the price needs the number of nights.`);
    });
  }
  const total = quotationTotals(data).netTotal;
  if (total <= 0) throw new BadRequestError("Enter the selling prices. The total is still 0.");

  return {
    clientName,
    title,
    people,
    data,
    mobileNo: str(body.mobileNo).slice(0, 40),
    validUntil: reqDate(body.validUntil, "Price valid until"),
    total: Math.round(total * 100) / 100,
  };
}

export async function findQuotation(agencyId: string, id: string): Promise<SavedQuotation | null> {
  const q = await prisma.quotation.findFirst({ where: { id, agencyId } });
  if (!q) return null;
  const { quoteNumber, clientName, mobileNo, title, people } = q;
  return { id, quoteNumber, clientName, mobileNo, title, people, validUntil: toDay(q.validUntil), data: q.data as unknown as QuotationData };
}

export type QuotationStatus = "Booked" | "Expired" | "Waiting";

export async function getQuotationList(agencyId: string) {
  const quotes = await prisma.quotation.findMany({ where: { agencyId }, orderBy: { createdAt: "desc" }, take: 300 });
  const bookings = await prisma.packageBooking.findMany({
    where: { agencyId, id: { in: quotes.flatMap((q) => q.bookingId ?? []) } },
    select: { id: true, voucherNumber: true },
  });
  const byId = new Map(bookings.map((b) => [b.id, b]));
  const today = todayInPakistan();
  return quotes.map((q) => {
    // If its booking was deleted, the quotation is open again.
    const booking = q.bookingId ? byId.get(q.bookingId) ?? null : null;
    const validUntil = toDay(q.validUntil);
    const status: QuotationStatus = booking ? "Booked" : validUntil < today ? "Expired" : "Waiting";
    return { ...q, total: Number(q.total), validUntil, booking, status };
  });
}

export type QuotationLine = { name: string; detail: string; quantity: string; amount: number };
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const text = (...parts: (string | false)[]) => parts.filter(Boolean).join(", ");

// What the client reads: selling prices only.
export function quotationLines(d: QuotationData): QuotationLine[] {
  const lines: QuotationLine[] = [];
  if (d.includeVisas) {
    const kinds = new Map<string, { n: number; amount: number }>();
    for (const v of d.visaEntries) {
      const old = kinds.get(v.visaCategory) ?? { n: 0, amount: 0 };
      kinds.set(v.visaCategory, { n: old.n + 1, amount: old.amount + v.sellingPrice });
    }
    for (const [kind, { n, amount }] of kinds) lines.push({ name: kind ? `${kind} visa` : "Visa", detail: "", quantity: count(n, "person", "people"), amount });
  }
  if (d.includeFlights) {
    for (const f of d.flightSegments) {
      lines.push({
        name: f.departureAirport && f.arrivalAirport ? `Flight ${f.departureAirport} to ${f.arrivalAirport}` : "Flight",
        detail: text(f.airline, f.travelClass, f.baggage && `baggage ${f.baggage}`),
        quantity: count(f.adults + f.children + f.infants, "person", "people"),
        amount: calculateFlightSegmentTotals(f).sellingTotal,
      });
    }
  }
  if (d.includeHotels) {
    for (const h of d.hotels) {
      const { nights, sellingTotal } = calculateHotelEntryTotals(h);
      lines.push({
        name: h.city ? `Hotel in ${h.city}` : "Hotel",
        detail: text(h.hotelName, h.roomType, h.mealPlan),
        quantity: `${count(nights, "night")}, ${count(h.rooms || 1, "room")}`,
        amount: sellingTotal * d.exchangeRate,
      });
    }
  }
  if (d.includeTransports) {
    for (const t of d.transportSegments) {
      lines.push({ name: "Transport", detail: text(t.sector, t.vehicle), quantity: count(t.qty || 1, "vehicle"), amount: t.sellingPrice });
    }
  }
  return lines;
}
