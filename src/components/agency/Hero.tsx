import Link from "next/link";
import type { Site } from "@/src/lib/site";
import { HeroImages } from "./HeroImages";
import { ChatLabel, images, WhatsAppLink } from "./shared";

export function Hero({ site, base }: { site: Site; base: string }) {
  const photos = images(site, "carousel").map((m) => m.url);
  return (
    <section className="relative isolate overflow-hidden bg-ink text-white">
      {photos.length > 0 ? (
        <HeroImages photos={photos} />
      ) : (
        <div aria-hidden className="absolute inset-y-0 right-0 -z-10 hidden w-2/5 bg-brand [clip-path:polygon(28%_0,100%_0,100%_100%,0_100%)] lg:block" />
      )}
      <div className="mx-auto flex min-h-[34rem] max-w-7xl flex-col justify-center px-5 py-24 md:min-h-[42rem] md:px-8">
        <p className="mb-5 text-lg font-medium text-white/90">
          {site.name}{site.city ? `, ${site.city}` : ""}
        </p>
        <h1 className="max-w-3xl font-display text-6xl font-bold leading-[0.95] md:text-8xl">Umrah and travel, arranged from start to finish</h1>
        <p className="mt-6 max-w-xl text-lg text-white/90 md:text-xl">
          Visas, flights, hotels and transport in one plan, made for your dates and your group.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href={`${base}/#packages`} className="rounded-md bg-brand px-8 py-4 text-lg font-semibold text-white hover:bg-white hover:text-ink">See packages</Link>
          <WhatsAppLink site={site} className="rounded-md border border-white/60 bg-black/20 px-8 py-4 text-lg font-semibold text-white hover:bg-white hover:text-ink"><ChatLabel>Chat on WhatsApp</ChatLabel></WhatsAppLink>
        </div>
      </div>
    </section>
  );
}
