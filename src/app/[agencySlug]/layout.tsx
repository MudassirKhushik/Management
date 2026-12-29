import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/src/components/agency/SiteFooter";
import { SiteHeader } from "@/src/components/agency/SiteHeader";
import { brandColors } from "@/src/lib/brandColors";
import { getSite, getSiteBase } from "@/src/lib/site";

type Props = { children: React.ReactNode; params: Promise<{ agencySlug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await getSite((await params).agencySlug);
  if (!site) return {};
  return {
    title: { default: `${site.name} | Umrah and travel`, template: `%s | ${site.name}` },
    description: `Umrah packages, flights, hotels, visas and transport with ${site.name}${site.city ? `, ${site.city}` : ""}.`,
    icons: site.logoUrl ?? undefined,
  };
}

export default async function AgencyLayout({ children, params }: Props) {
  const { agencySlug } = await params;
  const site = await getSite(agencySlug);
  if (!site) notFound();

  if (!site.publicSiteEnabled) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-6 text-center">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink">{site.name}</h1>
          <p className="mt-3 text-gray-700">This website is not available right now. Please contact the agency directly.</p>
        </div>
      </main>
    );
  }

  const base = await getSiteBase(agencySlug);
  return (
    <div style={brandColors(site.primaryColor)} className="bg-white">
      <SiteHeader site={site} base={base} />
      <main>{children}</main>
      <SiteFooter site={site} base={base} />
    </div>
  );
}
