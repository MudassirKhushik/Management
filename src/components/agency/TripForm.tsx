"use client";

type Props = { agencyName: string; whatsappDigits: string; suggestions: string[] };

const FIELDS = [
  { name: "name", label: "Your name", placeholder: "e.g. Abdul Kareem", autoComplete: "name", required: true },
  { name: "service", label: "Required service / destination", placeholder: "Umrah, Dubai tour, visa...", list: "trip-services", required: true },
  { name: "dates", label: "Preferred dates", placeholder: "e.g. March, or flexible" },
  { name: "budget", label: "Approximate budget per person", placeholder: "e.g. 150,000 PKR" },
];

// Nothing is saved here: the answers go into a WhatsApp message that the visitor sends.
export function TripForm({ agencyName, whatsappDigits, suggestions }: Props) {
  function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const answers = new FormData(e.currentTarget);
    const lines = FIELDS.flatMap((f) => {
      const answer = String(answers.get(f.name) ?? "").trim();
      return answer ? [`${f.label}: ${answer}`] : [];
    });
    const text = [`Assalam o Alaikum ${agencyName}, I would like to plan a trip.`, "", ...lines].join("\n");
    const url = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(text)}`;
    const tab = window.open(url, "_blank");
    if (tab) tab.opener = null;
    else window.location.href = url; // new tabs are blocked, e.g. inside the Facebook app
  }

  return (
    <form onSubmit={send} className="grid gap-x-6 gap-y-5 rounded-lg border border-ink/10 bg-white p-6 sm:grid-cols-2 md:p-10">
      {FIELDS.map(({ label, ...input }) => (
        <label key={input.name} className="block text-ink">{label}
          <input {...input} maxLength={100} className="mt-1.5 w-full border bg-white font-normal text-ink" />
        </label>
      ))}
      <datalist id="trip-services">
        {suggestions.map((s) => <option key={s} value={s} />)}
      </datalist>
      <div className="flex flex-col gap-x-5 gap-y-3 pt-2 sm:col-span-2 sm:flex-row sm:items-center">
        <button className="rounded-md bg-brand px-8 py-4 text-lg font-semibold text-white hover:bg-ink">Send on WhatsApp</button>
        <p className="text-sm text-gray-600">Opens WhatsApp with your details already written.</p>
      </div>
    </form>
  );
}
