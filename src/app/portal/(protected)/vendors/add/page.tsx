import { PageBody, PageHeader } from "@/src/components/portal/ui";
import { VendorForm } from "@/src/components/vendors/VendorForm";

export default function AddVendorPage() {
  return (
    <PageBody>
      <PageHeader title="Add vendor" />
      <VendorForm />
    </PageBody>
  );
}
