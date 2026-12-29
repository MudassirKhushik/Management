import { brandColors } from "@/src/lib/brandColors";
import { prisma } from "@/src/lib/prisma";

export async function findVerifyAgency(slug: string) {
  const agency = await prisma.agency.findUnique({
    where: { slug },
    select: { id: true, name: true, city: true, logoUrl: true, primaryColor: true, isActive: true, licenseNo: true },
  });
  return agency?.isActive ? agency : null;
}

type Agency = NonNullable<Awaited<ReturnType<typeof findVerifyAgency>>>;
type Props = { agency: Agency; title: string; verified?: boolean; details?: [string, string][]; children: React.ReactNode };

// What a client sees after scanning a voucher. It fits on one phone screen.
export function VerifyCard({ agency, title, verified, details = [], children }: Props) {
  const rows: [string, string][] = [...details, ...(agency.licenseNo ? [["License no.", agency.licenseNo] as [string, string]] : [])];
  return (
    <main style={brandColors(agency.primaryColor)} className="flex min-h-dvh items-center justify-center bg-paper p-4">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-sm">
        <div className="flex h-32 items-center justify-center px-6">
          {agency.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={agency.logoUrl} alt={agency.name} className="max-h-24 max-w-full object-contain" />
          ) : (
            <p className="text-center font-display text-3xl font-bold text-ink">{agency.name}</p>
          )}
        </div>
        <div className="bg-brand px-6 py-6 text-center text-white">
          {verified && (
            <svg viewBox="0 0 24 24" aria-hidden className="mx-auto mb-3 size-12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><path d="m7.5 12.5 3 3 6-6.5" />
            </svg>
          )}
          <h1 className="font-display text-4xl font-bold leading-none">{title}</h1>
          <p className="mt-2 text-lg">{agency.name}{agency.city ? `, ${agency.city}` : ""}</p>
        </div>
        <div className="px-6 py-5">
          {rows.length > 0 && (
            <dl className="mb-4 divide-y divide-ink/10 border-b border-ink/10">
              {rows.map(([name, value]) => (
                <div key={name} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-gray-600">{name}</dt><dd className="font-semibold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="text-sm text-gray-600">{children}</p>
        </div>
      </div>
    </main>
  );
}
