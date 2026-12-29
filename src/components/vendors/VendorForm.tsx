"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { primaryButton } from "@/src/components/portal/ui";
import { sendJson } from "@/src/lib/sendJson";

type Vendor = {
  id: string; vendorCode: string | null; name: string; phone: string | null; email: string | null;
  country: string | null; address: string | null; isActive: boolean;
};

const label = "block text-sm font-medium text-gray-700";
const input = "mt-1 w-full border bg-white text-sm font-normal";

export function VendorForm({ vendor }: { vendor?: Vendor }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = { ...Object.fromEntries(form), isActive: form.has("isActive") };
    setSaving(true);
    setError("");
    try {
      await sendJson(vendor ? `/api/vendors/${vendor.id}` : "/api/vendors", vendor ? "PUT" : "POST", body);
      router.push(vendor ? `/portal/vendors/${vendor.id}/view` : "/portal/vendors/manage");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-xl border border-ink/10 bg-white p-5 shadow-xs">
      <p className="text-sm text-gray-600">
        {vendor?.vendorCode ? `Vendor ID ${vendor.vendorCode}. This never changes.` : vendor ? "This vendor has no ID." : "The vendor ID is created when you save."}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Name<input name="name" required maxLength={120} defaultValue={vendor?.name} className={input} /></label>
        <label className={label}>Phone<input name="phone" type="tel" defaultValue={vendor?.phone ?? ""} className={input} /></label>
        <label className={label}>Email<input name="email" type="email" defaultValue={vendor?.email ?? ""} className={input} /></label>
        <label className={label}>Country<input name="country" defaultValue={vendor?.country ?? ""} className={input} /></label>
      </div>
      <label className={label}>Address<textarea name="address" rows={2} defaultValue={vendor?.address ?? ""} className={input} /></label>
      <label className="flex items-start gap-3 text-sm font-medium text-gray-700">
        <input name="isActive" type="checkbox" defaultChecked={vendor?.isActive ?? true} className="mt-0.5 size-4 accent-brand" />
        <span>Active<span className="block font-normal text-gray-600">An inactive vendor is not offered on new bookings. Its ledger stays.</span></span>
      </label>
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      <button disabled={saving} className={primaryButton}>{saving ? "Saving..." : "Save vendor"}</button>
    </form>
  );
}
