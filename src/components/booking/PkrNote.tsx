import { formatAmount } from "@/src/lib/formatMoney";

// Under a PKR amount box on a booking that is kept in another currency.
export function PkrNote({ currency, rate, pkr }: { currency?: string; rate: number; pkr: string }) {
  if (!currency || currency === "PKR" || !(rate > 0)) return null;
  const amount = parseFloat(pkr);
  return (
    <p className="mt-1 text-xs text-gray-600">
      {amount > 0 ? `Rs ${formatAmount(amount)} = ${currency} ${formatAmount(amount / rate)} at rate ${rate}` : `Write the PKR you received, not ${currency}. We convert it at rate ${rate}.`}
    </p>
  );
}
