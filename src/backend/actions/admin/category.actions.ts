"use server";

import { client, writeClient } from "@/backend/sanity/lib/client";
import { ALL_CATEGORIES_QUERY, ALL_PRODUCTS_QUERY } from "@/backend/sanity/queries";
import { prisma } from "@/backend/db/client";
import { requireAdminRole, requireAdminSession } from "@/backend/lib/admin-auth";
import { revalidatePath } from "next/cache";
import { categoryInputSchema } from "@/shared/schemas/product.schema";

export interface AdminCategoryItem {
  _id: string;
  id: string;
  name: string;
  slug: string;
  description?: string;
  productCount: number;
}

export async function adminGetCategories(): Promise<AdminCategoryItem[]> {
  await requireAdminSession();
  try {
    const [categories, products] = await Promise.all([
      client.fetch<any[]>(ALL_CATEGORIES_QUERY),
      client.fetch<any[]>(ALL_PRODUCTS_QUERY),
    ]);

    const counts = new Map<string, number>();
    products.forEach((p) => {
      const catKey = p.category || "other";
      counts.set(catKey, (counts.get(catKey) || 0) + 1);
    });

    return categories.map((cat) => ({
      _id: cat._id,
      id: cat.id || cat.slug || cat._id,
      name: cat.name,
      slug: cat.slug || cat.id,
      description: cat.description || "",
      productCount: counts.get(cat.id) || counts.get(cat.slug) || 0,
    }));
  } catch (error) {
    console.error("[adminGetCategories] Error:", error);
    return [];
  }
}

export async function adminCreateCategory(name: string, description?: string) {
  const admin = await requireAdminRole();
  try {
    const parsed = categoryInputSchema.safeParse({ name, description });
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues.map((i) => i.message).join(" • ") };
    }
    const trimmed = parsed.data.name;

    const slugStr = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
    if (!slugStr) return { success: false, error: "Category name must contain letters or numbers" };

    const duplicate = await client.fetch<number>(
      `count(*[_type == "category" && (lower(name) == $name || id == $slug || slug.current == $slug)])`,
      { name: trimmed.toLowerCase(), slug: slugStr }
    );
    if (duplicate > 0) {
      return { success: false, error: `A category named "${trimmed}" already exists` };
    }

    const newDoc = await writeClient.create({
      _type: "category",
      id: slugStr,
      name: trimmed,
      slug: { _type: "slug", current: slugStr },
      description: description?.trim() || "",
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "CATEGORY_CREATED",
        entityType: "Category",
        entityId: newDoc._id,
        summary: `Admin created category "${trimmed}"`,
      },
    });

    revalidatePath("/admin/categories");
    revalidatePath("/admin/products");
    revalidatePath("/");
    return { success: true, category: newDoc };
  } catch (error: any) {
    console.error("[adminCreateCategory] Error:", error);
    return { success: false, error: error.message || "Failed to create category" };
  }
}

export async function adminUpdateCategory(categoryDocId: string, name: string, description?: string) {
  const admin = await requireAdminRole();
  const parsed = categoryInputSchema.safeParse({ name, description });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues.map((i) => i.message).join(" • ") };
  }
  const { name: trimmed, description: cleanDescription } = parsed.data;

  try {
    const existing = await client.fetch<{ _id: string; name: string } | null>(
      `*[_type == "category" && _id == $id][0]{ _id, name }`,
      { id: categoryDocId }
    );
    if (!existing) return { success: false, error: "This category no longer exists" };

    const duplicate = await client.fetch<number>(
      `count(*[_type == "category" && _id != $id && lower(name) == $name])`,
      { id: categoryDocId, name: trimmed.toLowerCase() }
    );
    if (duplicate > 0) {
      return { success: false, error: `A category named "${trimmed}" already exists` };
    }

    // The category's id and slug stay fixed so storefront filters and links keep working.
    await writeClient.patch(categoryDocId).set({ name: trimmed, description: cleanDescription }).commit();

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "CATEGORY_UPDATED",
        entityType: "Category",
        entityId: categoryDocId,
        summary:
          existing.name === trimmed
            ? `Admin updated category "${trimmed}"`
            : `Admin renamed category "${existing.name}" to "${trimmed}"`,
      },
    });

    revalidatePath("/admin/categories");
    revalidatePath("/admin/products");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("[adminUpdateCategory] Error:", error);
    return { success: false, error: "Failed to update category" };
  }
}

export async function adminDeleteCategory(categoryId: string) {
  const admin = await requireAdminRole();
  try {
    const usedBy = await client.fetch<number>(
      `count(*[_type == "product" && references($id)])`,
      { id: categoryId }
    );
    if (usedBy > 0) {
      return {
        success: false,
        error: `${usedBy} product(s) still use this category. Move them to another category first.`,
      };
    }

    await writeClient.delete(categoryId);

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "CATEGORY_DELETED",
        entityType: "Category",
        entityId: categoryId,
        summary: `Admin deleted category ${categoryId}`,
      },
    });

    revalidatePath("/admin/categories");
    revalidatePath("/admin/products");
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    console.error("[adminDeleteCategory] Error:", error);
    return { success: false, error: error.message || "Failed to delete category" };
  }
}

