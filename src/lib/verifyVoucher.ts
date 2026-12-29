// src/lib/verifyVoucher.ts
import { prisma } from "@/src/lib/prisma";

// Only what the paper already shows. The id in the QR code cannot be guessed, and
// the page still never shows a guest, a price or a phone number.
const select = { voucherNumber: true, createdAt: true } as const;

export async function findVoucher(agencyId: string, kind: string, id: string) {
  const args = { where: { id, agencyId }, select };
  switch (kind) {
    case "package": return prisma.packageBooking.findFirst(args);
    case "hotel": return prisma.hotelBooking.findFirst(args);
    case "transport": return prisma.transportBooking.findFirst(args);
    case "flight": return prisma.flightBooking.findFirst(args);
    case "visa": return prisma.visaBooking.findFirst(args);
    default: return null;
  }
}
