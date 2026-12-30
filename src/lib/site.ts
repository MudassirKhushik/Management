// src/lib/site.ts
// What an agency's public website needs. Server-only.

import { cache } from "react";
import { headers } from "next/headers";
import { planHas } from "@/src/lib/plans";
import { prisma } from "@/src/lib/prisma";
import { CUSTOM_DOMAIN_HEADER } from "@/src/lib/siteHeader";

// Only fields that are meant for visitors. cache() shares one read per page view.
export const getSite = cache(async (slug: string) => {
  const agency = await prisma.agency.findUnique({
    where: { slug },
    select: {
      id: true, slug: true, name: true, city: true, isActive: true, publicSiteEnabled: true, plan: true,
      primaryColor: true, logoUrl: true, aboutImageUrl: true, whatsappNumber: true,
      address: true, branches: true, licenseNo: true,
      media: { select: { id: true, section: true, url: true }, orderBy: { position: "asc" } },
      packages: { select: { id: true, title: true, description: true, imageUrl: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!agency?.isActive) return null;
  const { plan, ...site } = agency;
  return { ...site, publicSiteEnabled: site.publicSiteEnabled && planHas(plan, "website") };
});

export type Site = NonNullable<Awaited<ReturnType<typeof getSite>>>;

// Start of every link: "" on the agency's own domain, "/<slug>" on ours.
export async function getSiteBase(slug: string): Promise<string> {
  return (await headers()).get(CUSTOM_DOMAIN_HEADER) === "1" ? "" : `/${slug}`;
}
