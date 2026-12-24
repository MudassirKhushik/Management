// src/app/api/media/upload/route.ts
//
// Images for Settings and website packages. An agency keeps one logo and one
// about image: uploading a new one deletes the old file. Carousel and gallery
// images are rows of their own. A package image is only uploaded here; the
// package saves its address through /api/packages, which removes the old file.

import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { ownFilePath, removeFile } from "@/src/lib/mediaFiles";
import { prisma } from "@/src/lib/prisma";
import { getSupabaseAdmin, MEDIA_BUCKET } from "@/src/lib/supabaseStorage";
import { BadRequestError, routeError, str } from "@/src/lib/validation";

const MAX_FILE_BYTES = 1024 * 1024; // 1MB
const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const LIST_LIMITS = { carousel: 6, gallery: 12 };
const SINGLE_FIELDS = { logo: "logoUrl", about: "aboutImageUrl" } as const;

export async function POST(request: Request) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const form = await request.formData();
    const file = form.get("file");
    const section = str(form.get("section"));
    if (!(file instanceof Blob)) throw new BadRequestError("Please choose an image.");
    if (!(section in LIST_LIMITS) && !(section in SINGLE_FIELDS) && section !== "package") {
      throw new BadRequestError("Invalid section.");
    }

    const extension = EXTENSIONS[file.type];
    if (!extension) throw new BadRequestError("Please use a JPG, PNG or WebP image.");
    // Invoices and vouchers cannot show WebP, and the logo is printed on them.
    if (section === "logo" && extension === "webp") throw new BadRequestError("The logo must be a JPG or PNG image.");
    if (file.size > MAX_FILE_BYTES) throw new BadRequestError("Image must be 1MB or smaller.");

    if (section === "carousel" || section === "gallery") {
      const limit = LIST_LIMITS[section];
      if ((await prisma.media.count({ where: { agencyId, section } })) >= limit) {
        throw new BadRequestError(`You already have ${limit} images here. Remove one before adding another.`);
      }
    }

    const path = `${agencyId}/${section}/${crypto.randomUUID()}.${extension}`;
    const bucket = getSupabaseAdmin().storage.from(MEDIA_BUCKET);
    const { error } = await bucket.upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
    if (error) throw error;
    const url = bucket.getPublicUrl(path).data.publicUrl;

    if (section === "logo" || section === "about") {
      const field = SINGLE_FIELDS[section];
      const before = await prisma.agency.findUniqueOrThrow({ where: { id: agencyId }, select: { logoUrl: true, aboutImageUrl: true } });
      await prisma.agency.update({ where: { id: agencyId }, data: { [field]: url } });
      await removeFile(before[field], agencyId);
      return NextResponse.json({ url });
    }
    if (section === "package") return NextResponse.json({ url });

    const last = await prisma.media.aggregate({ where: { agencyId, section }, _max: { position: true } });
    const media = await prisma.media.create({
      data: { agencyId, section, url, position: (last._max.position ?? -1) + 1 },
    });
    return NextResponse.json({ media });
  } catch (error) {
    return routeError(error, "POST /api/media/upload");
  }
}

// Removes the logo or about image, or a package image that no package uses.
export async function DELETE(request: Request) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const section = str(body.section);

    if (section === "logo" || section === "about") {
      const field = SINGLE_FIELDS[section];
      const before = await prisma.agency.findUniqueOrThrow({ where: { id: agencyId }, select: { logoUrl: true, aboutImageUrl: true } });
      await prisma.agency.update({ where: { id: agencyId }, data: { [field]: null } });
      await removeFile(before[field], agencyId);
    } else if (section === "package") {
      const url = str(body.url);
      const isPackageFile = ownFilePath(url, agencyId)?.startsWith(`${agencyId}/package/`);
      // Still shown on the website until the package itself is saved without it.
      const used = await prisma.package.count({ where: { agencyId, imageUrl: url } });
      if (isPackageFile && used === 0) await removeFile(url, agencyId);
    } else {
      throw new BadRequestError("Invalid section.");
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError(error, "DELETE /api/media/upload");
  }
}
