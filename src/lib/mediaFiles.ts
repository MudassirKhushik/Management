// src/lib/mediaFiles.ts
// Removing uploaded files. Server-only.

import { getSupabaseAdmin, MEDIA_BUCKET } from "@/src/lib/supabaseStorage";

// The file's path in the bucket, but only if it lies in this agency's own folder:
// an address that came from a browser must never reach another agency's files.
export function ownFilePath(url: string | null | undefined, agencyId: string): string | null {
  const marker = `/object/public/${MEDIA_BUCKET}/`;
  const at = url?.indexOf(marker) ?? -1;
  if (!url || at === -1) return null;
  const path = decodeURIComponent(url.slice(at + marker.length).split(/[?#]/)[0]);
  return path.startsWith(`${agencyId}/`) && !path.includes("..") ? path : null;
}

// Never throws: an unused file left behind must not stop the user's own change.
export async function removeFile(url: string | null | undefined, agencyId: string): Promise<void> {
  const path = ownFilePath(url, agencyId);
  if (!path) return;
  try {
    const { error } = await getSupabaseAdmin().storage.from(MEDIA_BUCKET).remove([path]);
    if (error) throw error;
  } catch (err) {
    console.error(`[media] could not remove ${path}:`, err);
  }
}
