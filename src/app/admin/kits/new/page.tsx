import { adminGetKitProductOptions } from "@/backend/actions/admin/kit.actions";
import { requireAdminRole } from "@/backend/lib/admin-auth";
import { KitForm } from "@/frontend/components/admin/KitForm";

export const revalidate = 0;

export default async function AdminNewKitPage() {
  await requireAdminRole();
  const products = await adminGetKitProductOptions();
  return <KitForm mode="create" products={products} />;
}
