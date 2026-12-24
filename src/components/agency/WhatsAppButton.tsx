// src/components/agency/WhatsAppButton.tsx
//
// Fixed button on an agency's public site. The number comes from
// Agency Settings; the layout only renders this when one is saved.

export function WhatsAppButton({ number, agencyName }: { number: string; agencyName: string }) {
  const text = encodeURIComponent(`Assalam o Alaikum ${agencyName}, I would like some information.`);
  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 rounded-full bg-[#0B7A43] px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#096236] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B7A43]"
    >
      Chat on WhatsApp
    </a>
  );
}
