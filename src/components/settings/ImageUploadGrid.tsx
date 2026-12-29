"use client";

import { useRef, useState } from "react";
import { sendJson } from "@/src/lib/sendJson";
import { uploadImage } from "@/src/lib/uploadImage";

type MediaItem = { id: string; url: string };
type Props = {
  section: "carousel" | "gallery";
  items: MediaItem[];
  maxCount: number;
  onChange: (items: MediaItem[]) => void;
};

// Carousel and gallery. Removing an image also deletes its file from storage.
export default function ImageUploadGrid({ section, items, maxCount, onChange }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) run(async () => onChange([...items, (await uploadImage(file, section)).media]));
  }

  function remove(id: string) {
    if (!confirm("Remove this image?")) return;
    run(async () => {
      await sendJson(`/api/media/${id}`, "DELETE");
      onChange(items.filter((m) => m.id !== id));
    });
  }

  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((item, i) => (
          <div key={item.id} className="overflow-hidden rounded-lg border border-ink/10 bg-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.url} alt={`Image ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
            <button
              type="button"
              onClick={() => remove(item.id)}
              disabled={busy}
              className="w-full py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        ))}
        {items.length < maxCount && (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={busy}
            className="flex min-h-28 items-center justify-center rounded-lg border-2 border-dashed border-ink/20 text-sm font-semibold text-ink hover:border-brand hover:text-brand disabled:opacity-50"
          >
            {busy ? "Please wait..." : "Add image"}
          </button>
        )}
      </div>
      <p className="text-xs text-gray-600">
        {items.length} of {maxCount} images. JPG, PNG or WebP, up to 1MB each.
        {items.length >= maxCount && " Remove one to add another."}
      </p>
      {error && <p role="alert" className="mt-1 text-sm font-medium text-red-700">{error}</p>}
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Add image" className="hidden" onChange={choose} />
    </div>
  );
}
