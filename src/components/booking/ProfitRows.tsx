import { commissionOf, termsText, type CommissionTerms } from "@/src/lib/commission";
import { formatAmount } from "@/src/lib/formatMoney";

type Props = { booking: CommissionTerms & { agent: { name: string } | null }; profit: number };

// The last lines of a booking's price summary. `profit` is in PKR, before commission.
export function ProfitRows({ booking, profit }: Props) {
  const commission = commissionOf(booking, profit);
  const rows = booking.agentId
    ? [
        ["Profit before commission (PKR)", formatAmount(profit)],
        [`Commission of ${booking.agent?.name ?? "agent"} (${termsText(booking)})`, formatAmount(commission)],
        ["Profit (PKR)", formatAmount(profit - commission)],
      ]
    : [["Profit (PKR)", formatAmount(profit)]];
  return rows.map(([label, value]) => (
    <div key={label} className="flex justify-between gap-4 border-b border-ink/10 py-1.5 last:border-0">
      <span className="text-sm text-gray-600">{label}</span>
      <span className="text-right text-sm font-medium text-ink">{value}</span>
    </div>
  ));
}
