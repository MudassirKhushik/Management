// src/lib/agents.ts
// What we owe each agent. All figures are PKR; commission comes from the bookings.

import { loadAllBookings } from "@/src/lib/bookings";
import { BOOKING_KINDS } from "@/src/lib/bookingKinds";
import { termsText } from "@/src/lib/commission";
import { prisma } from "@/src/lib/prisma";
import { toDay, todayInPakistan } from "@/src/lib/subscription";
import type { VendorLedgerEntry } from "@/src/lib/vendorHelpers";

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function getAgentList(agencyId: string) {
  const [agents, bookings, payments] = await Promise.all([
    prisma.agent.findMany({ where: { agencyId }, orderBy: [{ isActive: "desc" }, { name: "asc" }] }),
    loadAllBookings(agencyId, { agentId: { not: null } }),
    prisma.agentPayment.groupBy({ by: ["agentId"], where: { agencyId }, _sum: { amount: true } }),
  ]);
  const paidBy = new Map(payments.map((p) => [p.agentId, Number(p._sum.amount ?? 0)]));
  return agents.map((agent) => {
    const own = bookings.filter((b) => b.agentId === agent.id);
    const commission = round2(own.reduce((sum, b) => sum + round2(b.commission), 0));
    const paid = paidBy.get(agent.id) ?? 0;
    return {
      ...agent,
      bookings: own.length,
      sales: own.reduce((sum, b) => sum + b.sales, 0),
      commission,
      paid,
      remaining: round2(commission - paid),
    };
  });
}

// Same shape as a vendor's ledger ("purchase" = commission earned), so both are
// printed by the same document.
export async function getAgentLedger(agencyId: string, agentId: string) {
  const [bookings, payments] = await Promise.all([
    loadAllBookings(agencyId, { agentId }),
    prisma.agentPayment.findMany({ where: { agencyId, agentId }, orderBy: [{ paidOn: "asc" }, { createdAt: "asc" }] }),
  ]);
  const lines = [
    ...bookings.map((b) => ({
      type: "purchase" as const,
      date: todayInPakistan(b.createdAt),
      at: b.createdAt.getTime(),
      title: [`${BOOKING_KINDS[b.kind].name} booking`, b.voucherNumber].filter(Boolean).join(" "),
      detail: `${b.guestName}, ${termsText(b)}`,
      amount: round2(b.commission),
      foreign: null,
    })),
    ...payments.map((p) => ({
      type: "payment" as const,
      date: toDay(p.paidOn),
      at: Number.MAX_SAFE_INTEGER, // after the bookings of the same day
      title: "Commission paid",
      detail: p.note,
      amount: Number(p.amount),
      foreign: null,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at);

  let balance = 0;
  const entries: VendorLedgerEntry[] = lines.map(({ at: _at, ...line }) => {
    balance = round2(balance + (line.type === "purchase" ? line.amount : -line.amount));
    return { ...line, balance };
  });
  const total = (type: VendorLedgerEntry["type"]) => round2(entries.reduce((sum, e) => (e.type === type ? sum + e.amount : sum), 0));
  return { entries, payments, earned: total("purchase"), paid: total("payment"), remaining: balance };
}
