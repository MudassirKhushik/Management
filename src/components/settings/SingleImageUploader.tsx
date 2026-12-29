"use client";

import { useRef, useState } from "react";
import { primaryButton, secondaryButton } from "@/src/components/portal/ui";
import { sendJson } from "@/src/lib/sendJson";
import { uploadImage } from "@/src/lib/uploadImage";

type Props = {
  section: "logo" | "about" | "package";
  currentUrl: string | null;
  onChange: (url: string | null) => void;
  label: string;
};

// One image. Choosing another one replaces it: the old file is deleted from storage.
export default function SingleImageUploader({ section, currentUrl, onChange, label }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [error, setError] = useState("");

  // Logo and about are cleaned up by the server. A package image belongs to its
  // package, so one that was uploaded but not saved yet is removed here.
  const removeOld = () => sendJson("/api/media/upload", "DELETE", { section, url: currentUrl });

  async function run(kind: "upload" | "remove", action: () => Promise<void>) {
    setBusy(kind);
    setError("");
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same file can be chosen again
    if (!file) return;
    run("upload", async () => {
      const { url } = await uploadImage(file, section);
      if (section === "package" && currentUrl) await removeOld().catch(() => {});
      onChange(url);
    });
  }

  function remove() {
    if (!confirm(`Remove the ${label.toLowerCase()} image?`)) return;
    run("remove", async () => {
      await removeOld();
      onChange(null);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex h-28 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-ink/10 bg-paper p-2">
        {currentUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={currentUrl} alt={label} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-sm text-gray-600">No image</span>
        )}
      </div>
      <div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => fileInput.current?.click()} disabled={busy !== null} className={primaryButton}>
            {busy === "upload" ? "Uploading..." : currentUrl ? "Change image" : "Upload image"}
          </button>
          {currentUrl && (
            <button type="button" onClick={remove} disabled={busy !== null} className={secondaryButton}>
              {busy === "remove" ? "Removing..." : "Remove"}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-gray-600">
          {section === "logo" ? "JPG or PNG" : "JPG, PNG or WebP"}, up to 1MB.
          {currentUrl && " Changing it deletes the old image."}
        </p>
        {error && <p role="alert" className="mt-1 text-sm font-medium text-red-700">{error}</p>}
      </div>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label={`${label} image`} className="hidden" onChange={choose} />
    </div>
  );
}
