import { notFound } from "next/navigation";
import { adminGetCategories } from "@/backend/actions/admin/category.actions";
import { adminGetProductForEdit } from "@/backend/actions/admin/product.actions";
import { ProductForm } from "@/frontend/components/admin/ProductForm";

export const revalidate = 0;

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    adminGetProductForEdit(decodeURIComponent(id)),
    adminGetCategories(),
  ]);
  if (!product) notFound();

  return (
    <ProductForm
      mode="edit"
      product={product}
      categories={categories.map((c) => ({ _id: c._id, name: c.name }))}
    />
  );
}
