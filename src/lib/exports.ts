// src/lib/exports.ts
// What goes into each Excel file. The figures come from the same functions as the
// pages, so a file always agrees with the screen.

import { getAgentLedger, getAgentList } from "@/src/lib/agents";
import { BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import { getBookingsForExport } from "@/src/lib/bookingList";
import type { Booking } from "@/src/lib/bookings";
import { termsText } from "@/src/lib/commission";
import { excelSheet, type ExcelColumn, type ExcelSheet } from "@/src/lib/excel";
import { nextDay } from "@/src/lib/pakistanTime";
import type { Feature } from "@/src/lib/plans";
import { prisma } from "@/src/lib/prisma";
import { monthRange, rangeBefore, readMonth, readRange, shortDate } from "@/src/lib/reportDates";
import { getOutstanding, getPeriod, profitAndLoss, totalsBy, totalsByDay, totalsByKind, type Period } from "@/src/lib/reports";
import { toDay, todayInPakistan } from "@/src/lib/subscription";
import { BadRequestError, dayParam } from "@/src/lib/validation";
import { getVendorBalances, getVendorLedger, ledgerForPeriod, type VendorLedgerEntry } from "@/src/lib/vendorHelpers";

type Export = { feature?: Feature; build: (agencyId: string, query: URLSearchParams) => Promise<{ name: string; sheets: ExcelSheet[] }> };

const NO_MATCH = new BadRequestError("Not found.");

const bookingColumns: ExcelColumn<Booking>[] = [
  { name: "Date", type: "date", value: (b) => todayInPakistan(b.createdAt) },
  { name: "Voucher", value: (b) => b.voucherNumber },
  { name: "Type", value: (b) => BOOKING_KINDS[b.kind].name },
  { name: "Guest", value: (b) => b.guestName },
  { name: "Mobile", value: (b) => b.mobileNo },
  { name: "Agent / company", value: (b) => b.agentName },
  { name: "Cost (PKR)", type: "money", total: true, value: (b) => b.cost },
  { name: "Sales (PKR)", type: "money", total: true, value: (b) => b.sales },
  { name: "Commission (PKR)", type: "money", total: true, value: (b) => b.commission },
  { name: "Profit (PKR)", type: "money", total: true, value: (b) => b.profit },
];

const amounts = (name: string, column: string, rows: { name: string; amount: number }[]) =>
  excelSheet(name, rows, [{ name: column, value: (r) => r.name }, { name: "Amount (PKR)", type: "money", total: true, value: (r) => r.amount }]);

const kindsSheet = (period: Period) =>
  excelSheet("By type", totalsByKind(period.bookings).filter((k) => k.count > 0), [
    { name: "Type", value: (k) => BOOKING_KINDS[k.kind].name },
    { name: "Bookings", type: "number", total: true, value: (k) => k.count },
    { name: "Cost (PKR)", type: "money", total: true, value: (k) => k.cost },
    { name: "Sales (PKR)", type: "money", total: true, value: (k) => k.sales },
    { name: "Profit (PKR)", type: "money", total: true, value: (k) => k.profit },
  ]);

const moneySheets = (p: Period) => [
  excelSheet("Money received", p.receipts, [
    { name: "Date", type: "date", value: (r) => r.date },
    { name: "Guest", value: (r) => r.name },
    { name: "Voucher", value: (r) => r.reference },
    { name: "Into", value: (r) => r.method },
    { name: "Amount (PKR)", type: "money", total: true, value: (r) => r.amount },
  ]),
  excelSheet(
    "Money paid out",
    [
      ...p.paidOut.map((r) => ({ ...r, kind: "Vendor" })),
      ...p.expenses.map((e) => ({ ...e, name: e.category, method: e.note ?? "", kind: "Expense" })),
      ...p.paidToAgents.map((r) => ({ ...r, kind: "Agent" })),
      ...p.refunds.map((r) => ({ ...r, kind: "Refund" })),
    ].sort((a, b) => a.date.localeCompare(b.date)),
    [
      { name: "Date", type: "date", value: (r) => r.date },
      { name: "Paid to", value: (r) => r.name },
      { name: "Type", value: (r) => r.kind },
      { name: "Note", value: (r) => r.method },
      { name: "Amount (PKR)", type: "money", total: true, value: (r) => r.amount },
    ]
  ),
];

const ledgerSheet = (entries: VendorLedgerEntry[], earned: string, opening = 0) =>
  excelSheet(
    "Ledger",
    [...(opening !== 0 ? [{ type: "opening", date: "", title: "Balance before this period", detail: "", amount: 0, balance: opening, foreign: null }] : []), ...entries],
    [
      { name: "Date", type: "date", value: (e) => e.date },
      { name: "Entry", value: (e) => e.title },
      { name: "Details", value: (e) => e.detail },
      { name: "Currency", value: (e) => e.foreign?.currency },
      { name: "Amount in currency", type: "money", value: (e) => e.foreign?.amount },
      { name: "Exchange rate", type: "rate", value: (e) => e.foreign?.rate },
      { name: `${earned} (PKR)`, type: "money", total: true, value: (e) => (e.type === "purchase" ? e.amount : null) },
      { name: "Paid (PKR)", type: "money", total: true, value: (e) => (e.type === "payment" ? e.amount : null) },
      { name: "Balance (PKR)", type: "money", value: (e) => e.balance },
    ]
  );

const bookings = (kind: BookingKind): Export => ({
  async build(agencyId, query) {
    const rows = await getBookingsForExport(agencyId, kind, (query.get("q") ?? "").trim().slice(0, 100));
    const name = `${BOOKING_KINDS[kind].name} bookings`;
    const sheet = excelSheet(name, rows, [
      ...bookingColumns.slice(0, 2),
      ...bookingColumns.slice(3, 6),
      { name: "Details", value: (b) => b.lines.map((l) => l.label).join("; ") },
      { name: "Vendors", value: (b) => [...new Set(b.lines.flatMap((l) => l.vendorName ?? []))].join(", ") },
      { name: "Currency", value: (b) => b.currency },
      { name: "Total", type: "money", value: (b) => b.net },
      { name: "Paid", type: "money", value: (b) => b.paid },
      { name: "Remaining", type: "money", value: (b) => Math.max(0, b.net - b.paid) },
      { name: "Status", value: (b) => b.paymentStatus },
      { name: "Exchange rate", type: "rate", value: (b) => b.rate },
      ...bookingColumns.slice(6),
    ]);
    return { name, sheets: [sheet] };
  },
});

const EXPORTS: Record<string, Export> = {
  package: bookings("package"),
  hotel: bookings("hotel"),
  transport: bookings("transport"),
  flight: bookings("flight"),
  visa: bookings("visa"),

  daily: {
    async build(agencyId, query) {
      const date = dayParam(query.get("date")) ?? todayInPakistan();
      const period = await getPeriod(agencyId, { from: date, to: date });
      return { name: `Daily report ${date}`, sheets: [excelSheet("Bookings", period.bookings, bookingColumns), ...moneySheets(period)] };
    },
  },

  monthly: {
    feature: "monthlyReport",
    async build(agencyId, query) {
      const month = readMonth(query.get("month"));
      const range = monthRange(month);
      const period = await getPeriod(agencyId, range);
      const today = todayInPakistan();
      const days = totalsByDay(period, { from: range.from, to: today.startsWith(month) ? today : range.to });
      return {
        name: `Monthly report ${month}`,
        sheets: [
          excelSheet("Day by day", days, [
            { name: "Date", type: "date", value: (d) => d.date },
            { name: "Bookings", type: "number", total: true, value: (d) => d.bookings },
            { name: "Sales (PKR)", type: "money", total: true, value: (d) => d.sales },
            { name: "Profit (PKR)", type: "money", total: true, value: (d) => d.profit },
            { name: "Received (PKR)", type: "money", total: true, value: (d) => d.received },
            { name: "Paid out (PKR)", type: "money", total: true, value: (d) => d.out },
          ]),
          kindsSheet(period),
          excelSheet("Bookings", period.bookings, bookingColumns),
          ...moneySheets(period),
          amounts("Expenses", "Category", totalsBy(period.expenses, (e) => e.category, (e) => e.amount)),
        ],
      };
    },
  },

  sales: {
    feature: "reports",
    async build(agencyId, query) {
      const range = readRange(query.get("from"), query.get("to"));
      const period = await getPeriod(agencyId, range);
      return {
        name: `Sales report ${range.from} to ${range.to}`,
        sheets: [
          excelSheet("Bookings", period.bookings, bookingColumns),
          kindsSheet(period),
          amounts("By agent", "Agent / company", totalsBy(period.bookings, (b) => b.agentName.trim() || "No agent", (b) => b.sales)),
        ],
      };
    },
  },

  "profit-loss": {
    feature: "reports",
    async build(agencyId, query) {
      const range = readRange(query.get("from"), query.get("to"));
      const before = rangeBefore(range);
      const [now, previous] = await Promise.all([getPeriod(agencyId, range), getPeriod(agencyId, before)]);
      const sheet = excelSheet(
        "Profit and loss",
        profitAndLoss(now, previous),
        [
          { name: "PKR", value: (l) => l.name },
          { name: `${shortDate(range.from)} to ${shortDate(range.to)}`, type: "money", value: (l) => l.now },
          { name: `${shortDate(before.from)} to ${shortDate(before.to)}`, type: "money", value: (l) => l.before },
        ],
        (l) => l.kind !== "line"
      );
      return { name: `Profit and loss ${range.from} to ${range.to}`, sheets: [sheet] };
    },
  },

  outstanding: {
    feature: "reports",
    async build(agencyId) {
      const { clients, payable } = await getOutstanding(agencyId);
      return {
        name: `Outstanding payments ${todayInPakistan()}`,
        sheets: [
          excelSheet("Clients", clients, [
            { name: "Voucher", value: (c) => c.voucherNumber },
            { name: "Type", value: (c) => BOOKING_KINDS[c.kind].name },
            { name: "Guest", value: (c) => c.guestName },
            { name: "Mobile", value: (c) => c.mobileNo },
            { name: "Agent / company", value: (c) => c.agentName },
            { name: "Days", type: "number", value: (c) => c.days },
            { name: "Total (PKR)", type: "money", total: true, value: (c) => c.total },
            { name: "Paid (PKR)", type: "money", total: true, value: (c) => c.paid },
            { name: "Remaining (PKR)", type: "money", total: true, value: (c) => c.due },
          ]),
          excelSheet("Vendors to pay", payable, [
            { name: "Vendor", value: (v) => v.name },
            { name: "Vendor ID", value: (v) => v.vendorCode },
            { name: "Phone", value: (v) => v.phone },
            { name: "To pay (PKR)", type: "money", total: true, value: (v) => v.balance },
          ]),
        ],
      };
    },
  },

  expenses: {
    feature: "expenses",
    async build(agencyId, query) {
      const month = readMonth(query.get("month"));
      const { from, to } = monthRange(month);
      const rows = await prisma.expense.findMany({ where: { agencyId, spentOn: { gte: new Date(from), lt: new Date(nextDay(to)) } }, orderBy: { spentOn: "asc" } });
      return {
        name: `Expenses ${month}`,
        sheets: [
          excelSheet("Expenses", rows, [
            { name: "Date", type: "date", value: (e) => toDay(e.spentOn) },
            { name: "Category", value: (e) => e.category },
            { name: "Note", value: (e) => e.note },
            { name: "Amount (PKR)", type: "money", total: true, value: (e) => Number(e.amount) },
          ]),
        ],
      };
    },
  },

  vendors: {
    async build(agencyId) {
      const [vendors, balances] = await Promise.all([prisma.vendor.findMany({ where: { agencyId }, orderBy: { name: "asc" } }), getVendorBalances(agencyId)]);
      return {
        name: "Vendors",
        sheets: [
          excelSheet("Vendors", vendors, [
            { name: "Vendor", value: (v) => v.name },
            { name: "Vendor ID", value: (v) => v.vendorCode },
            { name: "Country", value: (v) => v.country },
            { name: "Phone", value: (v) => v.phone },
            { name: "Bought (PKR)", type: "money", total: true, value: (v) => balances.get(v.id)?.owed ?? 0 },
            { name: "Paid (PKR)", type: "money", total: true, value: (v) => balances.get(v.id)?.paid ?? 0 },
            { name: "To pay (PKR)", type: "money", total: true, value: (v) => balances.get(v.id)?.remaining ?? 0 },
          ]),
        ],
      };
    },
  },

  "vendor-ledger": {
    async build(agencyId, query) {
      const vendor = await prisma.vendor.findFirst({ where: { id: query.get("id") ?? "", agencyId } });
      if (!vendor) throw NO_MATCH;
      const { entries } = await getVendorLedger(agencyId, vendor.id);
      const part = ledgerForPeriod(entries, dayParam(query.get("from")), dayParam(query.get("to")));
      return { name: `Ledger ${vendor.name}`, sheets: [ledgerSheet(part.entries, "Bought", part.opening)] };
    },
  },

  agents: {
    feature: "agents",
    async build(agencyId) {
      return {
        name: "Agents",
        sheets: [
          excelSheet("Agents", await getAgentList(agencyId), [
            { name: "Agent", value: (a) => a.name },
            { name: "Phone", value: (a) => a.phone },
            { name: "Usual commission", value: (a) => termsText(a) },
            { name: "Bookings", type: "number", total: true, value: (a) => a.bookings },
            { name: "Sales (PKR)", type: "money", total: true, value: (a) => a.sales },
            { name: "Commission (PKR)", type: "money", total: true, value: (a) => a.commission },
            { name: "Paid (PKR)", type: "money", total: true, value: (a) => a.paid },
            { name: "Remaining (PKR)", type: "money", total: true, value: (a) => a.remaining },
          ]),
        ],
      };
    },
  },

  "agent-ledger": {
    feature: "agents",
    async build(agencyId, query) {
      const agent = await prisma.agent.findFirst({ where: { id: query.get("id") ?? "", agencyId } });
      if (!agent) throw NO_MATCH;
      return { name: `Agent ${agent.name}`, sheets: [ledgerSheet((await getAgentLedger(agencyId, agent.id)).entries, "Commission")] };
    },
  },
};

export const findExport = (what: string): Export | undefined => (Object.hasOwn(EXPORTS, what) ? EXPORTS[what] : undefined);
