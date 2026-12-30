import Link from "next/link";
import type { Site } from "@/src/lib/site";
import { MobileMenu } from "./MobileMenu";
import { ChatLabel, siteLinks, WhatsAppLink } from "./shared";

export function SiteHeader({ site, base }: { site: Site; base: string }) {
  const links = siteLinks(site, base);
  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-white">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-5 md:px-8">
        <Link href={base || "/"} className="flex min-w-0 items-center">
          {site.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={site.logoUrl} alt={site.name} className="h-14 w-auto max-w-48 object-contain" />
          ) : (
            <span className="truncate font-display text-2xl font-bold text-ink">{site.name}</span>
          )}
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <Link key={l.name} href={l.href} className="font-medium text-ink underline-offset-8 hover:text-brand hover:underline">{l.name}</Link>
          ))}
          <WhatsAppLink site={site} className="rounded-md bg-brand px-5 py-3 font-semibold text-white hover:bg-ink"><ChatLabel>WhatsApp us</ChatLabel></WhatsAppLink>
        </nav>
        <MobileMenu>
          {links.map((l) => <Link key={l.name} href={l.href} className="border-b border-ink/10 py-4 text-lg font-medium text-ink">{l.name}</Link>)}
          <WhatsAppLink site={site} className="mt-5 rounded-md bg-brand px-5 py-3.5 text-center font-semibold text-white"><ChatLabel>WhatsApp us</ChatLabel></WhatsAppLink>
        </MobileMenu>
      </div>
    </header>
  );
}
