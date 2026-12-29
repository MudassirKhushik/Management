"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { primaryButton } from "@/src/components/portal/ui";
import SingleImageUploader from "@/src/components/settings/SingleImageUploader";
import { sendJson } from "@/src/lib/sendJson";

type Props = { pkg?: { id: string; title: string; description: string; imageUrl: string | null } };

export function PackageForm({ pkg }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(pkg?.title ?? "");
  const [description, setDescription] = useState(pkg?.description ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(pkg?.imageUrl ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await sendJson(pkg ? `/api/packages/${pkg.id}` : "/api/packages", pkg ? "PUT" : "POST", { title, description, imageUrl });
      router.push("/portal/packages/manage");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  const label = "block text-sm font-medium text-gray-700";
  return (
    <form onSubmit={save} className="space-y-5 rounded-xl border border-ink/10 bg-white p-5 shadow-xs">
      <label className={label}>Title
        <input required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full border bg-white text-sm font-normal" />
      </label>
      <label className={label}>Description
        <textarea required rows={6} maxLength={3000} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full border bg-white text-sm font-normal" />
      </label>
      <div>
        <p className={`${label} mb-1`}>Image</p>
        <SingleImageUploader section="package" currentUrl={imageUrl} label="Package" onChange={setImageUrl} />
        {pkg?.imageUrl && pkg.imageUrl !== imageUrl && (
          <p className="mt-2 text-sm text-gray-600">Save to show this change on your website.</p>
        )}
      </div>
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      <button disabled={saving} className={primaryButton}>{saving ? "Saving..." : "Save package"}</button>
    </form>
  );
}
