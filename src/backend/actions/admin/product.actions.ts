"use server";

import { client, writeClient } from "@/backend/sanity/lib/client";
import { ALL_PRODUCTS_QUERY } from "@/backend/sanity/queries";
import { prisma } from "@/backend/db/client";
import { requireAdminRole, requireAdminSession } from "@/backend/lib/admin-auth";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import {
  CatalogAdminService,
  CatalogValidationError,
  ProductForEdit,
} from "@/backend/services/catalog-admin.service";
import { ProductInput, productInputSchema } from "@/shared/schemas/product.schema";

export interface AdminProductView {
  _id: string;
  id: string;
  name: string;
  slug: string;
  category: string;
  categoryName: string;
  subtitle?: string;
  description?: string;
  actives?: string;
  image: string;
  singlePrice: number;
  singleMrp: number;
  duoPrice?: number;
  duoMrp?: number;
  volume?: string;
  rating?: number;
  reviewsCount?: number;
  badge?: string;
  badgeType?: string;
  stock?: number;
  lowStockThreshold?: number;
}

export async function adminGetProducts(): Promise<AdminProductView[]> {
  await requireAdminSession();
  try {
    const sanityProducts = await client.fetch<any[]>(ALL_PRODUCTS_QUERY);
    const inventories = await prisma.inventory.findMany();
    const inventoryMap = new Map<string, { availableStock: number; lowStockThreshold: number }>();
    inventories.forEach((inv) => {
      inventoryMap.set(inv.productId, {
        availableStock: inv.availableStock,
        lowStockThreshold: inv.lowStockThreshold,
      });
    });

    return sanityProducts.map((p) => {
      const inv = inventoryMap.get(p.id);
      return {
        ...p,
        stock: inv ? inv.availableStock : 100,
        lowStockThreshold: inv ? inv.lowStockThreshold : 15,
      };
    });
  } catch (error) {
    console.error("[adminGetProducts] Error:", error);
    return [];
  }
}


async function findCategoryDocId(nameOrId: string): Promise<string | null> {
  return (await CatalogAdminService.findCategory(nameOrId))?._id ?? null;
}

function formatZodError(error: ZodError): string {
  return error.issues.map((i) => i.message).join(" • ");
}

export async function adminGetProductForEdit(sanityDocId: string): Promise<ProductForEdit | null> {
  await requireAdminRole();
  return CatalogAdminService.getProductForEdit(sanityDocId);
}

export async function adminCreateProduct(
  input: ProductInput
): Promise<{ success: true; docId: string } | { success: false; error: string }> {
  const admin = await requireAdminRole();
  try {
    const data = productInputSchema.parse(input);
    const saved = await CatalogAdminService.saveProduct(data, "create");

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "PRODUCT_CREATED",
        entityType: "Product",
        entityId: saved.docId,
        summary: `Admin created product "${data.name}" (${data.id}) with ${data.initialStock} units in stock`,
      },
    });

    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");
    return { success: true, docId: saved.docId };
  } catch (error) {
    if (error instanceof ZodError) return { success: false, error: formatZodError(error) };
    if (error instanceof CatalogValidationError) return { success: false, error: error.message };
    console.error("[adminCreateProduct] Error:", error);
    return { success: false, error: "Failed to create the product. Please try again." };
  }
}

export async function adminUpdateProduct(
  sanityDocId: string,
  input: ProductInput
): Promise<{ success: true; docId: string } | { success: false; error: string }> {
  const admin = await requireAdminRole();
  try {
    const data = productInputSchema.parse(input);
    const saved = await CatalogAdminService.saveProduct(data, { updateDocId: sanityDocId });

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "PRODUCT_UPDATED",
        entityType: "Product",
        entityId: saved.docId,
        summary: `Admin edited product "${data.name}" (${saved.productId})`,
      },
    });

    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");
    return { success: true, docId: saved.docId };
  } catch (error) {
    if (error instanceof ZodError) return { success: false, error: formatZodError(error) };
    if (error instanceof CatalogValidationError) return { success: false, error: error.message };
    console.error("[adminUpdateProduct] Error:", error);
    return { success: false, error: "Failed to save the product. Please try again." };
  }
}

export async function adminQuickEditProduct(
  sanityDocId: string,
  data: {
    name?: string;
    singlePrice?: number;
    singleMrp?: number;
    categoryName?: string;
    subtitle?: string;
    description?: string;
    badge?: string;
    badgeType?: string;
  }
) {
  const admin = await requireAdminRole();
  try {
    const patchData: Record<string, any> = {};
    if (data.name !== undefined) patchData.name = data.name.trim();
    if (data.singlePrice !== undefined) patchData.singlePrice = Number(data.singlePrice);
    if (data.singleMrp !== undefined) patchData.singleMrp = Number(data.singleMrp);
    if (data.categoryName !== undefined) {
      patchData.categoryName = data.categoryName.trim();
      // categoryName is a free-text display label; only re-point the category
      // reference when it names an existing category document.
      const categoryDocId = await findCategoryDocId(data.categoryName);
      if (categoryDocId) {
        patchData.category = { _type: "reference", _ref: categoryDocId };
      }
    }
    if (data.subtitle !== undefined) patchData.subtitle = data.subtitle.trim();
    if (data.description !== undefined) patchData.description = data.description.trim();
    if (data.badge !== undefined) patchData.badge = data.badge.trim();
    if (data.badgeType !== undefined) patchData.badgeType = data.badgeType.trim();

    await writeClient.patch(sanityDocId).set(patchData).commit();

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "PRODUCT_UPDATED",
        entityType: "Product",
        entityId: sanityDocId,
        summary: `Admin edited product ${data.name || sanityDocId}`,
        details: patchData,
      },
    });

    revalidatePath("/admin/products");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    console.error("[adminQuickEditProduct] Error:", error);
    return { success: false, error: error.message || "Failed to update product" };
  }
}

export async function adminDeleteProduct(sanityDocId: string, productId?: string) {
  const admin = await requireAdminRole();
  try {
    const productIds = await CatalogAdminService.prepareProductDeletion([sanityDocId]);
    await writeClient.delete(sanityDocId);

    const stockIds = productIds.length > 0 ? productIds : productId ? [productId] : [];
    if (stockIds.length > 0) {
      await prisma.inventory.deleteMany({ where: { productId: { in: stockIds } } });
    }

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "PRODUCT_DELETED",
        entityType: "Product",
        entityId: sanityDocId,
        summary: `Admin deleted product ${productId || sanityDocId}`,
      },
    });

    revalidatePath("/admin/products");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    if (error instanceof CatalogValidationError) return { success: false, error: error.message };
    console.error("[adminDeleteProduct] Error:", error);
    return { success: false, error: "Failed to delete product" };
  }
}

export async function adminBulkDeleteProducts(docIds: string[]) {
  const admin = await requireAdminRole();
  try {
    const productIds = await CatalogAdminService.prepareProductDeletion(docIds);
    const transaction = writeClient.transaction();
    docIds.forEach((id) => transaction.delete(id));
    await transaction.commit();

    if (productIds.length > 0) {
      await prisma.inventory.deleteMany({ where: { productId: { in: productIds } } });
    }

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "PRODUCT_BULK_DELETED",
        entityType: "Product",
        entityId: "BULK",
        summary: `Admin bulk deleted ${docIds.length} products`,
      },
    });

    revalidatePath("/admin/products");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    if (error instanceof CatalogValidationError) return { success: false, error: error.message };
    console.error("[adminBulkDeleteProducts] Error:", error);
    return { success: false, error: "Failed to bulk delete products" };
  }
}

export async function adminBulkUpdateCategory(docIds: string[], categoryName: string) {
  const admin = await requireAdminRole();
  try {
    const categoryRef = await findCategoryDocId(categoryName);
    if (!categoryRef) {
      return {
        success: false,
        error: `Category "${categoryName}" does not exist. Create it under Categories first.`,
      };
    }
    const transaction = writeClient.transaction();
    docIds.forEach((id) => {
      transaction.patch(id, (p) =>
        p.set({
          categoryName,
          category: { _type: "reference", _ref: categoryRef },
        })
      );
    });
    await transaction.commit();

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "PRODUCT_BULK_CATEGORY_UPDATED",
        entityType: "Product",
        entityId: "BULK",
        summary: `Admin bulk updated category to "${categoryName}" for ${docIds.length} products`,
      },
    });

    revalidatePath("/admin/products");
    revalidatePath("/admin/dashboard");
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    console.error("[adminBulkUpdateCategory] Error:", error);
    return { success: false, error: error.message || "Failed to bulk update category" };
  }
}

