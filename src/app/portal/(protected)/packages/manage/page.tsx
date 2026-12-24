import Link from "next/link";
import { PackageCard } from "@/src/components/packages/PackageCard";
import { PageBody, PageHeader, primaryButton } from "@/src/components/portal/ui";
import { requireAgency } from "@/src/lib/requireAgency";
import { PACKAGE_LIMIT } from "@/src/lib/packageInput";
import { prisma } from "@/src/lib/prisma";

export default async function WebsitePackagesPage() {
  const agencyId = await requireAgency();
  const packages = await prisma.package.findMany({
    where: { agencyId },
    include: { _count: { select: { inquiries: true } } },
    orderBy: { createdAt: "desc" },
  });
  const full = packages.length >= PACKAGE_LIMIT;

  return (
    <PageBody>
      <PageHeader
        title="Website packages"
        note={`${packages.length} of ${PACKAGE_LIMIT} used.${full ? " Delete one to add another." : " Visitors see these on your website."}`}
      >
        {!full && <Link href="/portal/packages/add" className={primaryButton}>Add package</Link>}
      </PageHeader>
      {packages.length === 0 ? (
        <p className="rounded-xl border border-ink/10 bg-white px-5 py-14 text-center text-gray-600 shadow-xs">No packages yet.</p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map(({ _count, ...pkg }) => <PackageCard key={pkg.id} pkg={pkg} inquiries={_count.inquiries} />)}
        </ul>
      )}
    </PageBody>
  );
}
