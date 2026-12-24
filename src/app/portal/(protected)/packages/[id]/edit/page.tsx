import { notFound } from "next/navigation";
import { PackageForm } from "@/src/components/packages/PackageForm";
import { PageBody, PageHeader } from "@/src/components/portal/ui";
import { requireAgency } from "@/src/lib/requireAgency";
import { prisma } from "@/src/lib/prisma";

export default async function EditPackagePage({ params }: { params: Promise<{ id: string }> }) {
  const agencyId = await requireAgency();
  const pkg = await prisma.package.findFirst({
    where: { id: (await params).id, agencyId },
    select: { id: true, title: true, description: true, imageUrl: true },
  });
  if (!pkg) notFound();
  return (
    <PageBody>
      <PageHeader title="Edit website package" />
      <PackageForm pkg={pkg} />
    </PageBody>
  );
}
