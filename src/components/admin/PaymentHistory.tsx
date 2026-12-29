"use client";

import { useEffect, useState } from "react";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";

type Payment = {
  id: string;
  amount: string; // Prisma Decimal arrives as text
  currency: string;
  method: string;
  paidOn: string;
  paidUntil: string;
  note: string | null;
};

export function PaymentHistory({ agencyId }: { agencyId: string }) {
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/agencies/${agencyId}/payments`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setPayments)
      .catch(() => setError(true));
  }, [agencyId]);

  return (
    <section className="mt-8">
      <h2 className="font-semibold mb-3">Subscription payments</h2>
      {error ? (
        <p className="text-sm text-red-600">Could not load payments.</p>
      ) : !payments ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : payments.length === 0 ? (
        <p className="text-sm text-gray-500">No payments recorded yet.</p>
      ) : (
        <ul className="divide-y border rounded bg-white">
          {payments.map((p) => (
            <li key={p.id} className="px-3 py-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <span className="font-medium">
                  {p.currency} {Number(p.amount).toLocaleString("en-PK")}
                </span>
                <span className="text-gray-600">{formatDateDDMMYYYY(p.paidOn)}</span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                {p.method}, paid until {formatDateDDMMYYYY(p.paidUntil)}
                {p.note && ` (${p.note})`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
