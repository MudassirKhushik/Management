import { notFound } from "next/navigation";
import { Hero } from "@/src/components/agency/Hero";
import { About, Contact, Faq, Gallery, Packages, Services } from "@/src/components/agency/Sections";
import { WhatsAppLink } from "@/src/components/agency/shared";
import { getSite, getSiteBase } from "@/src/lib/site";

export default async function HomePage({ params }: { params: Promise<{ agencySlug: string }> }) {
  const { agencySlug } = await params;
  const site = await getSite(agencySlug);
  if (!site) notFound();
  const base = await getSiteBase(agencySlug);

  return (
    <>
      <Hero site={site} base={base} />
      <Packages site={site} base={base} />
      <Services site={site} />
      <About site={site} />
      <Gallery site={site} />
      <Faq />
      <Contact site={site} base={base} />
      <WhatsAppLink
        site={site}
        className="fixed bottom-5 right-5 z-40 rounded-full bg-[#0B7A43] px-5 py-3.5 text-sm font-semibold text-white shadow-lg hover:bg-[#096236] md:hidden"
      >
        WhatsApp
      </WhatsAppLink>
    </>
  );
}
