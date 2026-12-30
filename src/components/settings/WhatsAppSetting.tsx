"use client";

import { useState } from "react";
import { primaryButton } from "@/src/components/portal/ui";
import { sendJson } from "@/src/lib/sendJson";

// Has its own Save button: the one for the other settings is far below.
export default function WhatsAppSetting({ saved }: { saved: string | null }) {
  const [number, setNumber] = useState(saved ?? "");
  const [onWebsite, setOnWebsite] = useState(saved ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const typed = number.trim();
  const noCountryCode = typed.startsWith("0") && !typed.startsWith("00");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const { whatsappNumber } = await sendJson<{ whatsappNumber: string | null }>("/api/agency-settings", "PATCH", { whatsappNumber: typed });
      setNumber(whatsappNumber ?? "");
      setOnWebsite(whatsappNumber ?? "");
      setMessage({ ok: true, text: whatsappNumber ? "Saved. Your website now uses this number." : "Saved. The WhatsApp buttons and enquiry form are now hidden on your website." });
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save}>
      <label htmlFor="whatsapp" className="mb-1.5 block text-sm font-medium text-gray-700">WhatsApp Number</label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="whatsapp"
          type="tel"
          className="w-full border bg-white text-sm"
          placeholder="Enter number with country code"
          value={number}
          onChange={(e) => {
            setNumber(e.target.value);
            setMessage(null);
          }}
        />
        <button disabled={saving || typed === onWebsite} className={`${primaryButton} shrink-0`}>
          {saving ? "Saving..." : "Save number"}
        </button>
      </div>
      <p className="mt-1.5 text-xs text-gray-600">
        Used by the WhatsApp buttons and the enquiry form on your website. Leave it empty to hide them.
      </p>
      {noCountryCode && (
        <p className="mt-1 text-xs font-medium text-amber-800">
          This number has no country code, so WhatsApp may not open it for visitors.
        </p>
      )}
      {message && (
        <p role="status" className={`mt-2 text-sm font-medium ${message.ok ? "text-emerald-700" : "text-red-700"}`}>{message.text}</p>
      )}
    </form>
  );
}
