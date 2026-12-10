import { adminGetProducts } from "@/backend/actions/admin/product.actions";
import { adminGetCategories } from "@/backend/actions/admin/category.actions";
import { ProductTableClient } from "@/frontend/components/admin/ProductTableClient";

export const revalidate = 0;

export default async function AdminProductsPage() {
  const [products, categories] = await Promise.all([adminGetProducts(), adminGetCategories()]);

  return (
    <ProductTableClient
      products={products}
      categoryOptions={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}

