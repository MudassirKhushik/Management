// src/lib/vendorHelpers.ts
//
// What WE owe each vendor. Separate from client payments and never shown on a
// client's invoice or voucher.
//
// Every figure is PKR. A hotel purchase is entered in the booking's currency and
// converted with the exchange rate saved on THAT booking, never today's rate.
// Each purchase is rounded to 2 decimals before it is added up, so the lines
// printed on a ledger always add up to the total printed under them.

import { prisma } from "@/src/lib/prisma";
import { toDay, todayInPakistan } from "@/src/lib/subscription";
import { calculateFlightSegmentTotals, calculateHotelEntryTotals } from "@/src/lib/pricingCalculations";

export type VendorLedgerEntry = {
  type: "purchase" | "payment";
  date: string; // Pakistani calendar date, "YYYY-MM-DD"
  title: string;
  detail: string | null;
  amount: number;
  balance: number; // what is owed after this line
  foreign: { currency: string; amount: number; rate: number } | null; // hotel purchases only
};

export type VendorTier = "toPay" | "toReceive" | "settled" | "none";

// 15 digits first, as Postgres does, so 156815.925 is .93 here and in the query below.
const round2 = (n: number) => Math.round(Number((n * 100).toPrecision(15))) / 100;

export function vendorBalanceTier(owed: number, paid: number): VendorTier {
  if (owed <= 0 && paid <= 0) return "none";
  const remaining = round2(owed - paid);
  if (remaining > 0) return "toPay";
  if (remaining < 0) return "toReceive";
  return "settled";
}

export type VendorBalance = { owed: number; paid: number; remaining: number; tier: VendorTier };

// Balances of all vendors of an agency (or just one) in a single query, however
// many bookings there are. Same formula as getVendorLedger below.
export async function getVendorBalances(agencyId: string, vendorId?: string): Promise<Map<string, VendorBalance>> {
  const only = vendorId ?? null;
  const rows = await prisma.$queryRaw<{ id: string; owed: number; paid: number }[]>`
    WITH v AS (
      SELECT "id" FROM "Vendor" WHERE "agencyId" = ${agencyId} AND (${only}::text IS NULL OR "id" = ${only})
    ), purchases AS (
      SELECT e."vendorId" AS id,
             GREATEST(ROUND(EXTRACT(EPOCH FROM (e."checkOut" - e."checkIn")) / 86400), 0)::float8
               * COALESCE(NULLIF(e."rooms", 0), 1) * e."buyingRatePerNight"
               * COALESCE(NULLIF(h."exchangeRate", 0), NULLIF(p."exchangeRate", 0), 1) AS amount
      FROM "HotelBookingEntry" e
      JOIN v ON v.id = e."vendorId"
      LEFT JOIN "HotelBooking" h ON h."id" = e."hotelBookingId"
      LEFT JOIN "PackageBooking" p ON p."id" = e."packageBookingId"
      UNION ALL
      SELECT s."vendorId", s."buyingCost" FROM "TransportSegment" s JOIN v ON v.id = s."vendorId"
      UNION ALL
      SELECT f."vendorId",
             f."adults" * f."adultBuyingPricePerLeg" + f."children" * f."childBuyingPricePerLeg"
               + f."infants" * f."infantBuyingPricePerLeg"
      FROM "FlightSegment" f JOIN v ON v.id = f."vendorId"
      UNION ALL
      SELECT e."vendorId", e."buyingCost" FROM "VisaEntry" e JOIN v ON v.id = e."vendorId"
    )
    SELECT v.id,
           COALESCE((SELECT SUM(ROUND(amount::numeric, 2)) FROM purchases WHERE purchases.id = v.id), 0)::float8 AS owed,
           COALESCE((SELECT SUM(ROUND("amount"::numeric, 2)) FROM "VendorPayment" WHERE "vendorId" = v.id), 0)::float8 AS paid
    FROM v`;

  return new Map(
    rows.map(({ id, owed, paid }) => [
      id,
      { owed, paid, remaining: round2(owed - paid), tier: vendorBalanceTier(owed, paid) },
    ])
  );
}

type Source = { voucherNumber: string | null; guestName: string; createdAt: Date };

export async function getVendorLedger(agencyId: string, vendorId: string) {
  const source = { select: { voucherNumber: true, guestName: true, createdAt: true } } as const;
  const hotelSource = {
    select: { voucherNumber: true, guestName: true, createdAt: true, exchangeRate: true, currency: true },
  } as const;

  const [hotels, transfers, flights, visas, payments] = await Promise.all([
    prisma.hotelBookingEntry.findMany({
      where: { vendorId, OR: [{ hotelBooking: { agencyId } }, { packageBooking: { agencyId } }] },
      include: { hotelBooking: hotelSource, packageBooking: hotelSource },
    }),
    prisma.transportSegment.findMany({
      where: { vendorId, OR: [{ booking: { agencyId } }, { packageBooking: { agencyId } }] },
      include: { booking: source, packageBooking: source },
    }),
    prisma.flightSegment.findMany({
      where: { vendorId, OR: [{ booking: { agencyId } }, { packageBooking: { agencyId } }] },
      include: { booking: source, packageBooking: source },
    }),
    prisma.visaEntry.findMany({
      where: { vendorId, OR: [{ booking: { agencyId } }, { packageBooking: { agencyId } }] },
      include: { booking: source, packageBooking: source },
    }),
    prisma.vendorPayment.findMany({ where: { vendorId, agencyId } }),
  ]);

  // `at` only orders lines within one day: purchases by the time they were entered.
  const lines: (Omit<VendorLedgerEntry, "balance"> & { at: number })[] = [];
  const addPurchase = (
    from: Source | null,
    title: string,
    amount: number,
    foreign: VendorLedgerEntry["foreign"] = null
  ) => {
    if (!from) return;
    lines.push({
      type: "purchase",
      date: todayInPakistan(from.createdAt),
      title,
      detail: [from.voucherNumber, from.guestName].filter(Boolean).join(", "),
      amount: round2(amount),
      foreign,
      at: from.createdAt.getTime(),
    });
  };

  for (const e of hotels) {
    const from = e.hotelBooking ?? e.packageBooking;
    const { buyingTotal, nights } = calculateHotelEntryTotals(e);
    const rate = from?.exchangeRate || 1;
    const rooms = e.rooms || 1;
    addPurchase(
      from,
      `Hotel: ${e.hotelName}, ${e.city} (${nights} ${nights === 1 ? "night" : "nights"}, ${rooms} ${rooms === 1 ? "room" : "rooms"})`,
      buyingTotal * rate,
      // Hotel rows inside a package are entered in SAR; a hotel booking has its own currency.
      { currency: e.hotelBooking ? e.hotelBooking.currency : "SAR", amount: round2(buyingTotal), rate }
    );
  }
  for (const s of transfers) addPurchase(s.booking ?? s.packageBooking, `Transport: ${s.sector} (${s.vehicle})`, s.buyingCost);
  for (const f of flights) {
    addPurchase(
      f.booking ?? f.packageBooking,
      `Flight: ${f.airline} ${f.flightNo}, ${f.departureAirport} to ${f.arrivalAirport}`,
      calculateFlightSegmentTotals(f).buyingTotal
    );
  }
  for (const v of visas) addPurchase(v.booking ?? v.packageBooking, `Visa: ${v.visaCategory}, ${v.applicantName}`, v.buyingCost);

  for (const p of payments) {
    lines.push({
      type: "payment",
      date: toDay(p.paidOn),
      title: "Payment",
      detail: p.note,
      amount: round2(p.amount),
      foreign: null,
      at: Number.MAX_SAFE_INTEGER, // after the purchases of the same day
    });
  }
  lines.sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at);

  let balance = 0;
  const entries: VendorLedgerEntry[] = lines.map(({ at: _at, ...line }) => {
    balance = round2(balance + (line.type === "purchase" ? line.amount : -line.amount));
    return { ...line, balance };
  });

  const total = (type: VendorLedgerEntry["type"]) =>
    round2(entries.reduce((sum, e) => (e.type === type ? sum + e.amount : sum), 0));
  return { entries, totalBought: total("purchase"), totalPaid: total("payment"), remaining: balance };
}

// The part of a ledger between two calendar dates (both included). Everything
// before it becomes the opening balance, so the closing balance stays true.
export function ledgerForPeriod(entries: VendorLedgerEntry[], from: string | null, to: string | null) {
  const before = from ? entries.filter((e) => e.date < from) : [];
  const inside = entries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const sum = (type: VendorLedgerEntry["type"]) =>
    round2(inside.reduce((total, e) => (e.type === type ? total + e.amount : total), 0));
  const opening = before.at(-1)?.balance ?? 0;
  return {
    opening,
    entries: inside,
    bought: sum("purchase"),
    paid: sum("payment"),
    closing: inside.at(-1)?.balance ?? opening,
  };
}
