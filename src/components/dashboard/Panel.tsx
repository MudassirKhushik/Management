type Props = { title: string; note?: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode };

// The white card every dashboard section sits in.
export function Panel({ title, note, aside, children }: Props) {
  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-ink/10 bg-white shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 pb-4 pt-5">
        <div>
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {note && <p className="mt-0.5 text-sm text-gray-600">{note}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}
