// Opened by the QR code on a voucher.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findVerifyAgency, VerifyCard } from "@/src/components/verify/VerifyCard";
import { BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import { findVoucher } from "@/src/lib/verifyVoucher";

export const metadata: Metadata = { title: "Voucher check", robots: { index: false } };

type Props = { params: Promise<{ slug: string; kind: string; id: string }> };

export default async function VerifyVoucherPage({ params }: Props) {
  const { slug, kind, id } = await params;
  const agency = await findVerifyAgency(slug);
  if (!agency) notFound();

  const voucher = await findVoucher(agency.id, kind, id);
  if (!voucher) {
    return (
      <VerifyCard agency={agency} title="Voucher not found">
        This voucher is not in the agency&apos;s records. It may have been cancelled. Please call the agency before you travel.
      </VerifyCard>
    );
  }

  const issued = voucher.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" });
  return (
    <VerifyCard
      verified
      agency={agency}
      title={`Verified ${BOOKING_KINDS[kind as BookingKind].name.toLowerCase()} booking`}
      details={[["Voucher no.", voucher.voucherNumber ?? "None"], ["Issued on", issued]]}
    >
      This voucher matches the booking records of {agency.name}. Check that the voucher number here is the same as on your paper.
    </VerifyCard>
  );
}
