"use client";

import { useState } from "react";
import { formatPKR } from "@/src/lib/formatMoney";

// Hidden until asked for, because staff often have this screen open in front of clients.
export function ProfitCard({ profit }: { profit: number }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="rounded-xl border border-black/5 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gray-600">Profit this month</p>
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? "Hide profit" : "Show profit"}
          className="rounded text-sm font-semibold text-gray-700 underline underline-offset-2"
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${shown && profit < 0 ? "text-red-700" : "text-[#121212]"}`}>
        {shown ? formatPKR(profit) : "Rs ••••"}
      </p>
    </div>
  );
}
