// src/lib/uploadImage.ts
// Browser helper for /api/media/upload.

type Uploaded = { url: string; media: { id: string; url: string } };

export async function uploadImage(file: File, section: string): Promise<Uploaded> {
  if (file.size > 1024 * 1024) throw new Error("Image must be 1MB or smaller.");
  const form = new FormData();
  form.append("file", file);
  form.append("section", section);
  const res = await fetch("/api/media/upload", { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Could not upload the image. Please try again.");
  return data;
}
