// src/lib/reports.ts
//
// The figures behind the report pages. All money is PKR. Dates are Pakistani
// calendar dates ("YYYY-MM-DD") and ranges include both ends.
//
// A booking counts on the day it was entered; money counts on the day it was
// received or paid. So sales and cash of one day are different things.

import { prisma } from "@/src/lib/prisma";
import { loadAllBookings, loadPaid, UNPAID, type Booking } from "@/src/lib/bookings";
import { ALL_KINDS, BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import { dayStart, nextDay } from "@/src/lib/pakistanTime";
import { toDay, todayInPakistan } from "@/src/lib/subscription";
import { getVendorBalances } from "@/src/lib/vendorHelpers";

export type Range = { from: string; to: string };

export type Receipt = { id: string; date: string; name: string; reference: string | null; method: string; amount: number };

const sum = <T,>(rows: T[], value: (row: T) => number) => rows.reduce((total, row) => total + value(row), 0);

export async function getPeriod(agencyId: string, { from, to }: Range) {
  const calendar = { gte: new Date(from), lt: new Date(nextDay(to)) };
  const [bookings, payments, vendorPayments, expenses, agentPayments, cancelled] = await Promise.all([
    loadAllBookings(agencyId, { createdAt: { gte: dayStart(from), lt: dayStart(nextDay(to)) } }),
    prisma.payment.findMany({
      where: { agencyId, paidOn: calendar },
      include: { bankAccount: { select: { bankName: true, accountName: true } } },
      orderBy: { paidOn: "asc" },
    }),
    prisma.vendorPayment.findMany({
      where: { agencyId, paidOn: calendar },
      include: { vendor: { select: { name: true, vendorCode: true } } },
      orderBy: { paidOn: "asc" },
    }),
    prisma.expense.findMany({ where: { agencyId, spentOn: calendar }, orderBy: { spentOn: "asc" } }),
    prisma.agentPayment.findMany({ where: { agencyId, paidOn: calendar }, include: { agent: { select: { name: true } } }, orderBy: { paidOn: "asc" } }),
    prisma.cancellation.findMany({ where: { agencyId, cancelledOn: calendar }, orderBy: { cancelledOn: "asc" } }),
  ]);

  // A payment may belong to a booking entered before this period.
  const known = new Map(bookings.map((b) => [b.id, b]));
  const missing = [...new Set(payments.map((p) => p.bookingId))].filter((id) => !known.has(id));
  if (missing.length > 0) {
    for (const b of await loadAllBookings(agencyId, { id: { in: missing } })) known.set(b.id, b);
  }
  // Money from a booking that was cancelled since then was still received.
  const gone = missing.filter((id) => !known.has(id));
  const cancelledBookings = gone.length ? await prisma.cancellation.findMany({ where: { agencyId, bookingId: { in: gone } } }) : [];
  const cancelledById = new Map(cancelledBookings.map((c) => [c.bookingId, c]));

  const receipts: Receipt[] = payments.map((p) => {
    const booking = known.get(p.bookingId);
    const old = cancelledById.get(p.bookingId);
    return {
      id: p.id,
      date: toDay(p.paidOn),
      name: booking?.guestName ?? (old ? `${old.guestName} (cancelled)` : "Deleted booking"),
      reference: booking?.voucherNumber ?? old?.voucherNumber ?? null,
      method: p.bankAccountId ? p.bankAccount?.bankName || p.bankAccount?.accountName || "Bank" : "Cash",
      amount: p.amount * (booking?.rate ?? old?.exchangeRate ?? 1),
    };
  });

  const paidOut = vendorPayments.map((p) => ({
    id: p.id,
    date: toDay(p.paidOn),
    name: p.vendor.name,
    reference: p.vendor.vendorCode,
    method: p.note ?? "",
    amount: p.amount,
  }));

  const spent = expenses.map((e) => ({
    id: e.id,
    date: toDay(e.spentOn),
    category: e.category,
    note: e.note,
    amount: Number(e.amount),
  }));

  const paidToAgents = agentPayments.map((p) => ({
    id: p.id,
    date: toDay(p.paidOn),
    name: p.agent.name,
    method: p.note ?? "",
    amount: Number(p.amount),
  }));
  const refunds = cancelled
    .filter((c) => Number(c.refundAmount) > 0)
    .map((c) => ({
      id: c.id,
      date: toDay(c.cancelledOn),
      name: c.guestName,
      method: c.voucherNumber ?? "",
      amount: Number(c.refundAmount) * c.exchangeRate,
    }));

  const totals = {
    sales: sum(bookings, (b) => b.sales),
    cost: sum(bookings, (b) => b.cost),
    commission: sum(bookings, (b) => b.commission),
    grossProfit: sum(bookings, (b) => b.profit), // after commission
    kept: sum(cancelled, (c) => (Number(c.paidAmount) - Number(c.refundAmount)) * c.exchangeRate),
    received: sum(receipts, (r) => r.amount),
    paidToVendors: sum(paidOut, (p) => p.amount),
    expenses: sum(spent, (e) => e.amount),
  };
  const paidOutTotal = totals.paidToVendors + totals.expenses + sum(paidToAgents, (p) => p.amount) + sum(refunds, (r) => r.amount);
  return {
    bookings,
    receipts,
    paidOut,
    paidToAgents,
    refunds,
    expenses: spent,
    totals: {
      ...totals,
      netProfit: totals.grossProfit + totals.kept - totals.expenses,
      paidOut: paidOutTotal,
      netCash: totals.received - paidOutTotal,
    },
  };
}

export type Period = Awaited<ReturnType<typeof getPeriod>>;

// Adds up `amount` per name, largest first.
export function totalsBy<T>(rows: T[], name: (row: T) => string, amount: (row: T) => number) {
  const totals = new Map<string, number>();
  for (const row of rows) totals.set(name(row), (totals.get(name(row)) ?? 0) + amount(row));
  return Array.from(totals, ([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount);
}

export function totalsByKind(bookings: Booking[]) {
  return ALL_KINDS.map((kind: BookingKind) => {
    const own = bookings.filter((b) => b.kind === kind);
    return {
      kind,
      count: own.length,
      sales: sum(own, (b) => b.sales),
      cost: sum(own, (b) => b.cost),
      profit: sum(own, (b) => b.profit),
    };
  });
}

export type StatementLine = { kind: "heading" | "line" | "total" | "result"; name: string; now?: number; before?: number };

// The lines of a profit and loss statement, for two periods side by side. Both
// have the same lines, even if one period has none of them.
export function profitAndLoss(now: Period, before: Period): StatementLine[] {
  const [a, b] = [now.totals, before.totals];
  const older = totalsByKind(before.bookings);
  const kinds = totalsByKind(now.bookings)
    .map((k, i) => ({ name: BOOKING_KINDS[k.kind].name, now: k, before: older[i] }))
    .filter((k) => k.now.count + k.before.count > 0);
  const byCategory = (p: Period) => new Map(totalsBy(p.expenses, (e) => e.category, (e) => e.amount).map((e) => [e.name, e.amount]));
  const [spentNow, spentBefore] = [byCategory(now), byCategory(before)];
  const line = (name: string, x: number, y: number): StatementLine => ({ kind: "line", name, now: x, before: y });
  const total = (name: string, x: number, y: number): StatementLine => ({ kind: "total", name, now: x, before: y });
  const ifAny = (l: StatementLine) => (l.now || l.before ? [l] : []);
  return [
    { kind: "heading", name: "Sales" },
    ...kinds.map((k) => line(k.name, k.now.sales, k.before.sales)),
    total("Total sales", a.sales, b.sales),
    { kind: "heading", name: "Cost of bookings" },
    ...kinds.map((k) => line(k.name, k.now.cost, k.before.cost)),
    total("Total cost", a.cost, b.cost),
    ...ifAny(line("Agent commission", a.commission, b.commission)),
    total("Gross profit", a.grossProfit, b.grossProfit),
    ...ifAny(line("Kept from cancelled bookings", a.kept, b.kept)),
    { kind: "heading", name: "Expenses" },
    ...[...new Set([...spentNow.keys(), ...spentBefore.keys()])].map((c) => line(c, spentNow.get(c) ?? 0, spentBefore.get(c) ?? 0)),
    total("Total expenses", a.expenses, b.expenses),
    { kind: "result", name: a.netProfit < 0 ? "Net loss" : "Net profit", now: a.netProfit, before: b.netProfit },
  ];
}

export function totalsByDay(period: Period, { from, to }: Range) {
  const days: { date: string; bookings: number; sales: number; profit: number; received: number; out: number }[] = [];
  for (let date = from; date <= to; date = nextDay(date)) {
    const own = period.bookings.filter((b) => todayInPakistan(b.createdAt) === date);
    const on = <T extends { date: string; amount: number }>(rows: T[]) =>
      sum(rows.filter((r) => r.date === date), (r) => r.amount);
    days.push({
      date,
      bookings: own.length,
      sales: sum(own, (b) => b.sales),
      profit: sum(own, (b) => b.profit),
      received: on(period.receipts),
      out: on(period.paidOut) + on(period.expenses) + on(period.paidToAgents) + on(period.refunds),
    });
  }
  return days;
}

export const AGES = ["0 to 30 days", "31 to 60 days", "Over 60 days"] as const;

export async function getOutstanding(agencyId: string) {
  const [unpaid, balances, vendors] = await Promise.all([
    loadAllBookings(agencyId, { OR: UNPAID }),
    getVendorBalances(agencyId),
    prisma.vendor.findMany({ where: { agencyId }, select: { id: true, name: true, vendorCode: true, phone: true } }),
  ]);
  const paid = await loadPaid(agencyId, unpaid);
  const today = Date.parse(todayInPakistan());

  const clients = unpaid
    .map((b) => {
      const days = Math.round((today - Date.parse(todayInPakistan(b.createdAt))) / 86_400_000);
      return {
        id: b.id,
        kind: b.kind,
        voucherNumber: b.voucherNumber,
        guestName: b.guestName,
        mobileNo: b.mobileNo,
        agentName: b.agentName,
        total: b.sales,
        paid: paid(b) * b.rate,
        due: (b.net - paid(b)) * b.rate,
        days,
        age: AGES[days <= 30 ? 0 : days <= 60 ? 1 : 2],
      };
    })
    .filter((c) => c.due >= 1)
    .sort((a, b) => b.days - a.days);

  const payable = vendors
    .map((v) => ({ ...v, balance: balances.get(v.id)?.remaining ?? 0 }))
    .filter((v) => v.balance >= 1)
    .sort((a, b) => b.balance - a.balance);

  return { clients, payable };
}
