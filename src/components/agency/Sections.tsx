import Link from "next/link";
import { FAQS, SERVICES } from "@/src/config/agency-data";
import type { Site } from "@/src/lib/site";
import { images, SectionTitle, WhatsAppLink } from "./shared";

const wrap = "mx-auto max-w-7xl px-5 md:px-8";
const section = "scroll-mt-20 py-20 md:py-28";

export function Packages({ site, base }: { site: Site; base: string }) {
  return (
    <section id="packages" className={`${section} bg-white`}>
      <div className={wrap}>
        <SectionTitle title="Packages" note="Open one to see what is included, then ask for a call back." />
        {site.packages.length === 0 ? (
          <div className="border-l-4 border-brand bg-paper px-6 py-10 text-lg text-ink">
            New packages are being prepared. Tell us your dates and we will plan a trip for you.
          </div>
        ) : (
          <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {site.packages.map((p) => (
              <li key={p.id} className="group relative flex flex-col">
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-ink">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <span className="flex size-full items-end p-6 font-display text-4xl font-bold leading-none text-white">{p.title}</span>
                  )}
                </div>
                <h3 className="mt-5 font-display text-3xl font-bold leading-tight text-ink">
                  {/* The whole card is the link */}
                  <Link href={`${base}/packages/${p.id}`} className="after:absolute after:inset-0 group-hover:text-brand">{p.title}</Link>
                </h3>
                <p className="mt-2 line-clamp-3 text-gray-600">{p.description}</p>
                <span aria-hidden className="mt-4 self-start border-b-2 border-brand pb-0.5 font-semibold text-ink">View package</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function Services() {
  return (
    <section id="services" className={`${section} bg-ink text-white`}>
      <div className={wrap}>
        <SectionTitle light title="What we arrange" note="Take the whole trip from us, or only the part you need." />
        <ul className="grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <li key={s.title} className="border-t border-white/25 py-8">
              <h3 className="font-display text-3xl font-bold">{s.title}</h3>
              <p className="mt-3 text-white/80">{s.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function About({ site }: { site: Site }) {
  return (
    <section id="about" className={`${section} bg-white`}>
      <div className={`${wrap} grid items-center gap-12 ${site.aboutImageUrl || site.logoUrl ? "lg:grid-cols-2 lg:gap-20" : ""}`}>
        <div>
          <h2 className="font-display text-4xl font-bold leading-none text-ink md:text-6xl">About {site.name}</h2>
          <div className="mt-6 max-w-prose space-y-4 text-lg text-gray-700">
            <p>
              {site.name} plans Umrah, family holidays and group travel{site.city ? ` from ${site.city}` : ""}. We book the
              flights, hotels, transport and visas together, so the parts of your trip fit each other.
            </p>
            <p>You deal with one team from the first call until you are home, and you receive a voucher for every service we book.</p>
          </div>
          {site.licenseNo && <p className="mt-6 font-medium text-ink">License no. {site.licenseNo}</p>}
        </div>
        {site.aboutImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={site.aboutImageUrl} alt="" loading="lazy" className="max-h-[32rem] w-full rounded-lg object-cover" />
        ) : (
          site.logoUrl && (
            // A logo is shown whole, with space around it. It is never cropped.
            <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-paper p-10 md:p-16">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={site.logoUrl} alt={site.name} loading="lazy" className="max-h-full max-w-full object-contain" />
            </div>
          )
        )}
      </div>
    </section>
  );
}

export function Gallery({ site }: { site: Site }) {
  const photos = images(site, "gallery");
  if (photos.length === 0) return null;
  return (
    <section id="gallery" className={`${section} bg-paper`}>
      <div className={wrap}>
        <SectionTitle title="From our trips" />
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {photos.map((m, i) => (
            <li key={m.id} className={i === 0 && photos.length > 4 ? "col-span-2 row-span-2" : ""}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt={`Trip photo ${i + 1}`} loading="lazy" className="aspect-square size-full rounded-lg object-cover" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className={`${section} bg-white`}>
      <div className={`${wrap} grid gap-x-16 lg:grid-cols-[1fr_2fr]`}>
        <SectionTitle title="Questions people ask" />
        <div className="border-t border-ink/15">
          {FAQS.map((f, i) => (
            <details key={f.q} name="faq" open={i === 0} className="group border-b border-ink/15">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold text-ink hover:text-brand [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="relative size-4 shrink-0 text-brand before:absolute before:inset-x-0 before:top-1/2 before:h-0.5 before:-translate-y-1/2 before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:bg-current group-open:after:hidden" />
              </summary>
              <p className="max-w-prose pb-6 text-gray-700">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Contact({ site, base }: { site: Site; base: string }) {
  return (
    <section className="bg-brand text-white">
      <div className={`${wrap} flex flex-col gap-8 py-16 md:flex-row md:items-center md:justify-between md:py-20`}>
        <h2 className="max-w-2xl font-display text-5xl font-bold leading-none md:text-6xl">Tell us your dates and we will plan the rest</h2>
        <div className="flex flex-wrap gap-3">
          <WhatsAppLink site={site} className="rounded-md bg-white px-8 py-4 text-lg font-semibold text-ink hover:bg-ink hover:text-white">WhatsApp us</WhatsAppLink>
          <Link href={`${base}/#packages`} className="rounded-md border border-white px-8 py-4 text-lg font-semibold text-white hover:bg-white hover:text-ink">See packages</Link>
        </div>
      </div>
    </section>
  );
}
