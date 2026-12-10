import { adminGetCategories } from "@/backend/actions/admin/category.actions";
import { requireAdminRole } from "@/backend/lib/admin-auth";
import { ProductForm } from "@/frontend/components/admin/ProductForm";

export const revalidate = 0;

export default async function AdminNewProductPage() {
  await requireAdminRole();
  const categories = await adminGetCategories();

  return (
    <ProductForm
      mode="create"
      categories={categories.map((c) => ({ _id: c._id, name: c.name }))}
    />
  );
}
