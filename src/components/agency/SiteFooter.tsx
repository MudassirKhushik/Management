import Link from "next/link";
import { SERVICES } from "@/src/config/agency-data";
import type { Site } from "@/src/lib/site";
import { siteLinks, WhatsAppLink } from "./shared";

export function SiteFooter({ site, base }: { site: Site; base: string }) {
  const branches = site.branches?.split("\n").map((b) => b.trim()).filter(Boolean) ?? [];
  const heading = "mb-5 text-lg font-semibold text-white";
  return (
    <footer className="bg-ink text-white/80">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:grid-cols-2 md:px-8 md:py-20 lg:grid-cols-[1.6fr_1fr_1fr_1.4fr]">
        <div>
          {site.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={site.logoUrl} alt={site.name} className="h-24 w-auto max-w-60 rounded-md bg-white object-contain p-3" />
          ) : (
            <p className="font-display text-4xl font-bold text-white">{site.name}</p>
          )}
          <p className="mt-5 max-w-xs">Umrah, flights, hotels, visas and transport, arranged as one trip{site.city ? ` from ${site.city}` : ""}.</p>
          {site.licenseNo && <p className="mt-4">License no. {site.licenseNo}</p>}
        </div>
        <nav aria-label="Footer">
          <h2 className={heading}>Explore</h2>
          <ul className="space-y-3">
            {siteLinks(site, base).map((l) => <li key={l.name}><Link href={l.href} className="hover:text-white hover:underline">{l.name}</Link></li>)}
          </ul>
        </nav>
        <div>
          <h2 className={heading}>Services</h2>
          <ul className="space-y-3">{SERVICES.map((s) => <li key={s.title}>{s.title}</li>)}</ul>
        </div>
        <div>
          <h2 className={heading}>Contact</h2>
          <ul className="space-y-3">
            {site.whatsappNumber && (
              <li>WhatsApp <WhatsAppLink site={site} className="font-semibold text-white underline underline-offset-4">{site.whatsappNumber}</WhatsAppLink></li>
            )}
            {site.address && <li className="whitespace-pre-line">{site.address}</li>}
            {branches.map((b) => <li key={b}>{b}</li>)}
            {!site.whatsappNumber && !site.address && branches.length === 0 && (
              <li><Link href={`${base}/#packages`} className="underline underline-offset-4">Ask about a package</Link> and we will call you.</li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/20">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-x-8 gap-y-2 px-5 py-6 text-sm md:px-8">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <p>Website by MY Digital Solutions</p>
        </div>
      </div>
    </footer>
  );
}
