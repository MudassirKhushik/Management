"use client";

import { useState } from "react";
import { IconExcel, IconInvoice } from "@/src/components/portal/NavIcons";
import { primaryButton, secondaryButton } from "@/src/components/portal/ui";

type Vendor = { id: string; name: string; vendorCode: string | null };

// Choose a vendor and, if wanted, a period. The ledger opens as a PDF in a new tab.
export function PrintLedger({ vendors }: { vendors: Vendor[] }) {
  const [vendorId, setVendorId] = useState("");
  if (vendors.length === 0) return null;
  const label = "text-sm font-medium text-gray-700";
  const input = "mt-1 block w-full border bg-white text-sm font-normal";
  return (
    <form
      action={`/api/vendors/${vendorId}/ledger/pdf`}
      target="_blank"
      className="flex flex-wrap items-end gap-3 rounded-xl border border-ink/10 border-l-4 border-l-brand bg-white p-5 shadow-xs"
    >
      <label className={`${label} min-w-56 flex-1`}>Print ledger of
        <select required value={vendorId} onChange={(e) => setVendorId(e.target.value)} className={input}>
          <option value="">Select vendor</option>
          {vendors.map((v) => <option key={v.id} value={v.id}>{[v.name, v.vendorCode].filter(Boolean).join(", ")}</option>)}
        </select>
      </label>
      <label className={label}>From (optional)<input type="date" name="from" className={input} /></label>
      <label className={label}>To (optional)<input type="date" name="to" className={input} /></label>
      {/* The same vendor and dates, as a file. `id` is only read by the Excel address. */}
      <input type="hidden" name="id" value={vendorId} />
      <button className={primaryButton}><IconInvoice />Print ledger</button>
      <button formAction="/api/export/vendor-ledger" formTarget="_self" className={secondaryButton}><IconExcel />Excel</button>
    </form>
  );
}
