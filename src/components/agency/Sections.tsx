import Link from "next/link";
import { IconFlight, IconGroup, IconHotel, IconPackage, IconTransport, IconVisa } from "@/src/components/portal/NavIcons";
import { FAQS, SERVICES } from "@/src/config/agency-data";
import type { Site } from "@/src/lib/site";
import { whatsAppDigits } from "@/src/lib/whatsapp";
import { ChatLabel, images, SectionTitle, WhatsAppLink } from "./shared";
import { TripForm } from "./TripForm";

const SERVICE_ICONS = { package: IconPackage, flight: IconFlight, hotel: IconHotel, visa: IconVisa, transport: IconTransport, group: IconGroup };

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

// The agency's colour on one side, black on the other.
export function Services({ site }: { site: Site }) {
  return (
    <section id="services" className="scroll-mt-20 bg-ink text-white lg:grid lg:grid-cols-[minmax(20rem,1fr)_2fr]">
      <div className="flex flex-col justify-center bg-brand px-5 py-16 md:px-8 lg:py-28 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-10">
        <h2 className="font-display text-4xl font-bold leading-none md:text-6xl">What we arrange</h2>
        <p className="mt-4 max-w-sm text-lg">Take the whole trip from us, or only the part you need.</p>
        <WhatsAppLink site={site} className="mt-8 self-start rounded-md bg-white px-7 py-3.5 font-semibold text-ink hover:bg-ink hover:text-white">
          <ChatLabel>Ask us about a trip</ChatLabel>
        </WhatsAppLink>
      </div>
      <ul className="grid gap-x-10 gap-y-10 px-5 py-16 sm:grid-cols-2 md:px-8 lg:py-28 lg:pl-14 lg:pr-[max(2rem,calc((100vw-80rem)/2+2rem))]">
        {SERVICES.map((s) => {
          const Icon = SERVICE_ICONS[s.icon];
          return (
            <li key={s.title} className="flex gap-5">
              <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-brand [&>svg]:size-7"><Icon /></span>
              <div>
                <h3 className="font-display text-3xl font-bold leading-none">{s.title}</h3>
                <p className="mt-2 text-white/80">{s.body}</p>
                <WhatsAppLink site={site} about={s.title} className="mt-3 inline-block border-b-2 border-brand pb-0.5 font-semibold text-white hover:border-white">
                  <ChatLabel>Ask on WhatsApp</ChatLabel>
                </WhatsAppLink>
              </div>
            </li>
          );
        })}
      </ul>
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
        <div className="max-w-2xl">
          <h2 className="font-display text-5xl font-bold leading-none md:text-6xl">Tell us your dates and we will plan the rest</h2>
          {site.whatsappNumber && <p className="mt-4 text-lg">WhatsApp: <span className="font-semibold">{site.whatsappNumber}</span></p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <WhatsAppLink site={site} className="rounded-md bg-white px-8 py-4 text-lg font-semibold text-ink hover:bg-ink hover:text-white"><ChatLabel>Chat on WhatsApp</ChatLabel></WhatsAppLink>
          <Link href={`${base}/#packages`} className="rounded-md border border-white px-8 py-4 text-lg font-semibold text-white hover:bg-white hover:text-ink">See packages</Link>
        </div>
      </div>
    </section>
  );
}

// The form writes a WhatsApp message, so without a number there is nothing to show.
export function PlanTrip({ site }: { site: Site }) {
  if (!site.whatsappNumber) return null;
  const suggestions = [...new Set([...site.packages.map((p) => p.title), ...SERVICES.map((s) => s.title)])];
  return (
    <section id="plan-your-trip" className={`${section} bg-paper`}>
      <div className="mx-auto max-w-5xl px-5 md:px-8">
        <p className="mb-3 text-lg font-semibold text-brand">Plan your trip</p>
        <SectionTitle title="Start your travel enquiry" note="Share a few details and we will continue the conversation on WhatsApp." />
        <TripForm agencyName={site.name} whatsappDigits={whatsAppDigits(site.whatsappNumber)} suggestions={suggestions} />
      </div>
    </section>
  );
}
