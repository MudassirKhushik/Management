import { notFound } from "next/navigation";
import { Hero } from "@/src/components/agency/Hero";
import { About, Contact, Faq, Gallery, Packages, PlanTrip, Services } from "@/src/components/agency/Sections";
import { ChatIcon, WhatsAppLink } from "@/src/components/agency/shared";
import { getSite, getSiteBase } from "@/src/lib/site";

export default async function HomePage({ params }: { params: Promise<{ agencySlug: string }> }) {
  const { agencySlug } = await params;
  const site = await getSite(agencySlug);
  if (!site) notFound();
  if (!site.publicSiteEnabled) return null; // the layout says so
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
      <PlanTrip site={site} />
      <WhatsAppLink
        site={site}
        className="fixed bottom-5 right-5 z-40 rounded-full bg-[#0B7A43] p-4 text-white shadow-lg hover:bg-[#096236] md:hidden"
      >
        <ChatIcon className="size-6" />
        <span className="sr-only">Chat on WhatsApp</span>
      </WhatsAppLink>
    </>
  );
}
