// src/lib/cancellations.ts
// Cancelling a booking that has payments: the booking goes, the money stays on record.

import { loadBookings, loadPaid } from "@/src/lib/bookings";
import type { BookingKind } from "@/src/lib/bookingKinds";
import { prisma } from "@/src/lib/prisma";
import { BadRequestError, num, str } from "@/src/lib/validation";
import { todayInPakistan } from "@/src/lib/subscription";

const round2 = (n: number) => Math.round(n * 100) / 100;

export function readRefund(value: unknown, paid: number): number {
  const refund = round2(num(value, "Refund"));
  if (refund > paid) throw new BadRequestError("The refund cannot be more than the client has paid.");
  return refund;
}

// False = no such booking in this agency.
export async function cancelBooking(agencyId: string, kind: BookingKind, id: string, body: Record<string, unknown>): Promise<boolean> {
  const [booking] = await loadBookings(agencyId, kind, { id: { in: [id] } });
  if (!booking) return false;
  const paid = round2((await loadPaid(agencyId, [booking]))(booking));
  if (paid <= 0) throw new BadRequestError("This booking has no payments. Delete it instead.");

  const remove = {
    package: () => prisma.packageBooking.delete({ where: { id } }),
    hotel: () => prisma.hotelBooking.delete({ where: { id } }),
    transport: () => prisma.transportBooking.delete({ where: { id } }),
    flight: () => prisma.flightBooking.delete({ where: { id } }),
    visa: () => prisma.visaBooking.delete({ where: { id } }),
  }[kind];

  // Both or neither.
  await prisma.$transaction([
    prisma.cancellation.create({
      data: {
        agencyId,
        bookingType: kind,
        bookingId: id,
        voucherNumber: booking.voucherNumber,
        guestName: booking.guestName,
        mobileNo: booking.mobileNo,
        currency: booking.currency,
        exchangeRate: booking.rate,
        paidAmount: paid,
        refundAmount: readRefund(body.refund, paid),
        note: str(body.note).slice(0, 300) || null,
        cancelledOn: new Date(todayInPakistan()),
      },
    }),
    remove(),
  ]);
  return true;
}
