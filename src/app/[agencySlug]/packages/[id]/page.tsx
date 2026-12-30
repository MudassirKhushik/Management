import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InquiryForm } from "@/src/components/agency/InquiryForm";
import { ChatLabel, WhatsAppLink } from "@/src/components/agency/shared";
import { getSite, getSiteBase } from "@/src/lib/site";

type Props = { params: Promise<{ agencySlug: string; id: string }> };

async function findPackage(params: Props["params"]) {
  const { agencySlug, id } = await params;
  const site = await getSite(agencySlug);
  const pkg = site?.packages.find((p) => p.id === id);
  return site?.publicSiteEnabled && pkg ? { site, pkg } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await findPackage(params);
  return found ? { title: found.pkg.title, description: found.pkg.description.slice(0, 160) } : {};
}

export default async function PackagePage({ params }: Props) {
  const found = await findPackage(params);
  if (!found) notFound();
  const { site, pkg } = found;
  const base = await getSiteBase(site.slug);

  return (
    <article className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-16">
      <Link href={`${base}/#packages`} className="font-medium text-ink underline underline-offset-4 hover:text-brand">All packages</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
        <div>
          <h1 className="font-display text-5xl font-bold leading-none text-ink md:text-7xl">{pkg.title}</h1>
          {pkg.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={pkg.imageUrl} alt="" className="mt-8 max-h-[34rem] w-full rounded-lg object-cover" />
          )}
          <p className="mt-8 max-w-prose whitespace-pre-line text-lg text-gray-700">{pkg.description}</p>
        </div>
        <aside className="self-start rounded-lg bg-ink p-6 text-white md:p-8 lg:sticky lg:top-28">
          <h2 className="font-display text-3xl font-bold">Ask about this package</h2>
          <p className="mt-2 text-white/80">Leave your number and we will call you with dates and prices.</p>
          <InquiryForm packageId={pkg.id} />
          <WhatsAppLink site={site} about={pkg.title} className="mt-4 block rounded-md border border-white/60 px-6 py-3.5 text-center font-semibold text-white hover:bg-white hover:text-ink">
            <ChatLabel>Ask on WhatsApp</ChatLabel>
          </WhatsAppLink>
        </aside>
      </div>
    </article>
  );
}
