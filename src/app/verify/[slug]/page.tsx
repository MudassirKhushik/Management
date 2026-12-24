// One public page for the QR code on every voucher. It shows only who the agency
// is: no booking data, because anyone who finds the paper can scan it.

import { notFound } from "next/navigation";
import { brandColors } from "@/src/lib/brandColors";
import { prisma } from "@/src/lib/prisma";

export default async function VerifyAgencyPage({ params }: { params: Promise<{ slug: string }> }) {
  const agency = await prisma.agency.findUnique({
    where: { slug: (await params).slug },
    select: { name: true, city: true, logoUrl: true, primaryColor: true, isActive: true, licenseNo: true },
  });
  if (!agency?.isActive) notFound();

  return (
    <main style={brandColors(agency.primaryColor)} className="flex min-h-screen items-center justify-center bg-paper p-5">
      <div className="w-full max-w-md rounded-xl border-t-8 border-brand bg-white p-8 shadow-sm">
        {agency.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={agency.logoUrl} alt="" className="mb-6 h-20 w-auto max-w-full object-contain" />
        )}
        <h1 className="font-display text-4xl font-bold leading-none text-ink">Issued by {agency.name}</h1>
        <p className="mt-4 text-gray-700">
          {agency.name}{agency.city ? `, ${agency.city},` : ""} is registered on our system and its vouchers carry this code.
        </p>
        {agency.licenseNo && <p className="mt-4 font-medium text-ink">License no. {agency.licenseNo}</p>}
        <p className="mt-6 border-t border-ink/10 pt-5 text-sm text-gray-600">
          To check the details of a booking, call the agency on the numbers printed on the voucher.
        </p>
      </div>
    </main>
  );
}
