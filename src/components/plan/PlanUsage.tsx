export type Usage = { plan: string; limit: number | null; bookings: number; documents: number };

export function PlanUsage({ usage }: { usage: Usage }) {
  const rows = [
    { name: "New bookings this month", used: usage.bookings },
    { name: "Booking PDFs this month", used: usage.documents },
  ];
  return (
    <>
      <p className="text-sm text-gray-700">Your agency is on the <strong className="text-ink">{usage.plan}</strong> plan.</p>
      <dl className="mt-4 grid gap-5 sm:grid-cols-2">
        {rows.map(({ name, used }) => (
          <div key={name}>
            <dt className="text-sm text-gray-600">{name}</dt>
            <dd className={`mt-0.5 text-lg font-semibold ${usage.limit !== null && used >= usage.limit ? "text-red-700" : "text-ink"}`}>
              {usage.limit === null ? `${used}, no limit` : `${used} of ${usage.limit}`}
            </dd>
            {usage.limit !== null && (
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10">
                <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (used / usage.limit) * 100)}%` }} />
              </div>
            )}
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-gray-600">
        {usage.limit !== null && "The count starts again on the 1st of each month. "}
        Opening the same invoice or voucher again in a month counts once.
      </p>
    </>
  );
}
