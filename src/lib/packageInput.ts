// src/lib/packageInput.ts
import { ownFilePath } from "@/src/lib/mediaFiles";
import { BadRequestError, str } from "@/src/lib/validation";

export const PACKAGE_LIMIT = 20;

// `currentImage` is what the package shows now; any other image must be this agency's own upload.
export function readPackage(body: Record<string, unknown>, agencyId: string, currentImage: string | null = null) {
  const title = str(body.title).slice(0, 120);
  const description = str(body.description).slice(0, 3000);
  if (!title || !description) throw new BadRequestError("Please write a title and a description.");
  const imageUrl = str(body.imageUrl) || null;
  if (imageUrl && imageUrl !== currentImage && !ownFilePath(imageUrl, agencyId)) throw new BadRequestError("Please upload the image again.");
  return { title, description, imageUrl };
}
