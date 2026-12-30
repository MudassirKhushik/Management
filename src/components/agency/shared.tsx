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

export const ChatIcon = ({ className }: { className: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z" />
  </svg>
);

// Button content: a chat bubble before the words.
export function ChatLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center justify-center gap-2.5 align-middle">
      <ChatIcon className="size-[1.2em] shrink-0" />
      {children}
    </span>
  );
}

export function SectionTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mb-10 max-w-2xl md:mb-14">
      <h2 className="font-display text-4xl font-bold leading-none text-ink md:text-6xl">{title}</h2>
      {note && <p className="mt-4 text-lg text-gray-600">{note}</p>}
    </div>
  );
}
