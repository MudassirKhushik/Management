// Vouchers printed before December 2026 carry this shorter address. It can only say who the agency is.

import { notFound } from "next/navigation";
import { findVerifyAgency, VerifyCard } from "@/src/components/verify/VerifyCard";

export default async function VerifyAgencyPage({ params }: { params: Promise<{ slug: string }> }) {
  const agency = await findVerifyAgency((await params).slug);
  if (!agency) notFound();
  return (
    <VerifyCard agency={agency} title="Registered agency">
      To check the details of a booking, call the agency on the numbers printed on the voucher.
    </VerifyCard>
  );
}
