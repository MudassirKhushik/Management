import type { Site } from "@/src/lib/site";
import { whatsAppDigits } from "@/src/lib/whatsapp";

export const images = (site: Site, section: "carousel" | "gallery") => site.media.filter((m) => m.section === section);

// Only sections that are really on the page, so no link leads nowhere.
export function siteLinks(site: Site, base: string) {
  return [
    { name: "Packages", id: "packages" },
    { name: "Services", id: "services" },
    { name: "About", id: "about" },
    ...(images(site, "gallery").length > 0 ? [{ name: "Gallery", id: "gallery" }] : []),
    { name: "FAQ", id: "faq" },
  ].map(({ name, id }) => ({ name, href: `${base}/#${id}` }));
}

type LinkProps = { site: Site; about?: string; className?: string; children: React.ReactNode };

export function WhatsAppLink({ site, about, className, children }: LinkProps) {
  if (!site.whatsappNumber) return null;
  const text = about
    ? `Assalam o Alaikum, I would like to know more about ${about}.`
    : `Assalam o Alaikum ${site.name}, I would like some information.`;
  return (
    <a
      href={`https://wa.me/${whatsAppDigits(site.whatsappNumber)}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
    </a>
  );
}

export function SectionTitle({ title, note, light }: { title: string; note?: string; light?: boolean }) {
  return (
    <div className="mb-10 max-w-2xl md:mb-14">
      <h2 className={`font-display text-4xl font-bold leading-none md:text-6xl ${light ? "text-white" : "text-ink"}`}>{title}</h2>
      {note && <p className={`mt-4 text-lg ${light ? "text-white/80" : "text-gray-600"}`}>{note}</p>}
    </div>
  );
}
