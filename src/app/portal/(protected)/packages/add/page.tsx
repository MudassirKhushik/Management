import { PackageForm } from "@/src/components/packages/PackageForm";
import { PageBody, PageHeader } from "@/src/components/portal/ui";

export default function AddPackagePage() {
  return (
    <PageBody>
      <PageHeader title="Add website package" />
      <PackageForm />
    </PageBody>
  );
}
