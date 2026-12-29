import { redirect } from "next/navigation";
import { getSiteBase } from "@/src/lib/site";

// The inquiry form now lives on the package page. Old shared links still work.
export default async function BookPage({ params }: { params: Promise<{ agencySlug: string; packageId: string }> }) {
  const { agencySlug, packageId } = await params;
  redirect(`${await getSiteBase(agencySlug)}/packages/${packageId}`);
}
