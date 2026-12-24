"use client";

import { useState } from "react";
import { formatPKR } from "@/src/lib/formatMoney";

// Hidden until asked for, because staff often have this screen open in front of clients.
export function ProfitFigure({ profit }: { profit: number }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <span className={shown && profit < 0 ? "text-red-700" : undefined}>{shown ? formatPKR(profit) : "Rs ••••"}</span>
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "Hide profit" : "Show profit"}
        className="mt-2 block text-sm font-medium tracking-normal text-brand underline underline-offset-4"
      >
        {shown ? "Hide" : "Show"}
      </button>
    </>
  );
}
