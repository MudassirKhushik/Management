// src/components/portal/ui.tsx
// The few building blocks every portal page shares, so they all look the same.

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50";
export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-ink/15 bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-paper disabled:opacity-50";

export function PageHeader({ title, note, children }: { title: string; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-brand">{title}</h1>
        {note && <p className="mt-1 text-sm text-gray-600">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2 print:hidden">{children}</div>}
    </div>
  );
}

// Page margins. Wide tables scroll inside their own card, never the page.
export function PageBody({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-8">{children}</div>;
}

const TONES = {
  good: "bg-emerald-50 text-emerald-800",
  warn: "bg-amber-50 text-amber-800",
  bad: "bg-red-50 text-red-800",
  info: "bg-blue-50 text-blue-800",
  plain: "bg-ink/5 text-gray-700",
};

export function Badge({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function PaymentBadge({ status }: { status: string }) {
  return <Badge tone={status === "Paid" ? "good" : status === "Partially Paid" ? "info" : "warn"}>{status}</Badge>;
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="border-t border-ink/10 px-5 py-14 text-center text-gray-600">{children}</p>;
}
