import { Panel } from "@/src/components/portal/Panel";
import { secondaryButton } from "@/src/components/portal/ui";
import { formatPKR } from "@/src/lib/formatMoney";

export type FigureData = { label: string; amount: number; note?: string; strong?: boolean };

export function Figures({ items }: { items: FigureData[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4 print:grid-cols-4">
      {items.map(({ label, amount, note, strong }) => (
        <div
          key={label}
          className={`rounded-xl border px-4 py-4 ${strong ? "border-brand bg-brand text-white" : "border-ink/10 bg-white text-ink"}`}
        >
          <dt className={`text-sm ${strong ? "text-white" : "text-gray-600"}`}>{label}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums tracking-tight sm:text-2xl print:text-lg">
            {formatPKR(amount)}
            {note && <span className={`mt-1 block text-sm font-normal tracking-normal ${strong ? "text-white" : "text-gray-600"}`}>{note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export type Column<T> = {
  name: string;
  value: (row: T) => React.ReactNode;
  money?: boolean;
  total?: React.ReactNode;
};

type TableProps<T> = {
  title: string;
  note?: string;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty: string;
};

export function ReportTable<T>({ title, note, rows, columns, rowKey, empty }: TableProps<T>) {
  const cell = "px-3 py-2.5 first:pl-5 last:pr-5 print:px-1.5 print:py-1.5";
  return (
    // On paper a short table stays on one page; a long one may run on.
    <div className={rows.length <= 12 ? "break-inside-avoid" : ""}>
      <Panel title={title} note={note}>
        {rows.length === 0 ? (
          <p className="border-t border-ink/10 px-5 py-8 text-center text-gray-600 print:py-3 print:text-sm">{empty}</p>
        ) : (
          <div className="overflow-x-auto border-t border-ink/10">
            <table className="w-full text-sm print:text-xs">
              <thead>
                <tr className="border-b-2 border-brand text-gray-700">
                  {columns.map((c) => <th key={c.name} className={`${cell} whitespace-nowrap font-medium ${c.money ? "text-right!" : ""}`}>{c.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={rowKey(row)} className="border-t border-ink/10 align-top text-ink">
                    {columns.map((c) => <td key={c.name} className={`${cell} ${c.money ? "whitespace-nowrap text-right tabular-nums" : ""}`}>{c.value(row)}</td>)}
                  </tr>
                ))}
              </tbody>
              {columns.some((c) => c.total !== undefined) && (
                <tfoot>
                  <tr className="border-t-2 border-ink/20 font-semibold text-ink">
                    {columns.map((c, i) => <td key={c.name} className={`${cell} ${c.money ? "whitespace-nowrap text-right tabular-nums" : ""}`}>{i === 0 ? "Total" : c.total}</td>)}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

// The dates go in the page address, so a report can be bookmarked or shared.
export function DateControls({ children }: { children: React.ReactNode }) {
  return (
    <form className="flex flex-wrap items-end gap-3">
      {children}
      <button className={secondaryButton}>Show</button>
    </form>
  );
}

export function DateField({ label, name, value, type = "date", max }: { label: string; name: string; value: string; type?: "date" | "month"; max?: string }) {
  return (
    <label className="text-sm font-medium text-gray-700">
      {label}
      <input key={value} type={type} name={name} defaultValue={value} max={max} required className="mt-1 block border bg-white text-sm" />
    </label>
  );
}
