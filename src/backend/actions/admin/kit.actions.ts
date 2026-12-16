"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { prisma } from "@/backend/db/client";
import { requireAdminRole, requireAdminSession } from "@/backend/lib/admin-auth";
import { CatalogValidationError } from "@/backend/services/catalog-admin.service";
import {
  AdminKitView,
  KitAdminService,
  KitForEdit,
  KitProductOption,
} from "@/backend/services/kit-admin.service";
import { KitInput, kitInputSchema } from "@/shared/schemas/kit.schema";

export type { AdminKitView, KitForEdit, KitProductOption };

type SaveResult = { success: true; docId: string } | { success: false; error: string };

function formatZodError(error: ZodError): string {
  return error.issues.map((i) => i.message).join(" • ");
}

function revalidateKits() {
  revalidatePath("/admin/kits");
  revalidatePath("/admin/dashboard");
  revalidatePath("/");
}

export async function adminGetKits(): Promise<AdminKitView[]> {
  await requireAdminSession();
  try {
    return await KitAdminService.listKits();
  } catch (error) {
    console.error("[adminGetKits] Error:", error);
    return [];
  }
}

export async function adminGetKitProductOptions(): Promise<KitProductOption[]> {
  await requireAdminRole();
  try {
    return await KitAdminService.getProductOptions();
  } catch (error) {
    console.error("[adminGetKitProductOptions] Error:", error);
    return [];
  }
}

export async function adminGetKitForEdit(docId: string): Promise<KitForEdit | null> {
  await requireAdminRole();
  return KitAdminService.getKitForEdit(docId);
}

export async function adminCreateKit(input: KitInput): Promise<SaveResult> {
  const admin = await requireAdminRole();
  try {
    const data = kitInputSchema.parse(input);
    const saved = await KitAdminService.saveKit(data, "create");

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "KIT_CREATED",
        entityType: "BundleKit",
        entityId: saved.docId,
        summary: `Admin created kit "${data.title}" (${data.id}) with ${data.itemIds.length} products`,
      },
    });

    revalidateKits();
    return { success: true, docId: saved.docId };
  } catch (error) {
    if (error instanceof ZodError) return { success: false, error: formatZodError(error) };
    if (error instanceof CatalogValidationError) return { success: false, error: error.message };
    console.error("[adminCreateKit] Error:", error);
    return { success: false, error: "Failed to create the kit. Please try again." };
  }
}

export async function adminUpdateKit(docId: string, input: KitInput): Promise<SaveResult> {
  const admin = await requireAdminRole();
  try {
    const data = kitInputSchema.parse(input);
    const saved = await KitAdminService.saveKit(data, { updateDocId: docId });

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "KIT_UPDATED",
        entityType: "BundleKit",
        entityId: saved.docId,
        summary: `Admin edited kit "${data.title}" (${saved.kitId})`,
      },
    });

    revalidateKits();
    return { success: true, docId: saved.docId };
  } catch (error) {
    if (error instanceof ZodError) return { success: false, error: formatZodError(error) };
    if (error instanceof CatalogValidationError) return { success: false, error: error.message };
    console.error("[adminUpdateKit] Error:", error);
    return { success: false, error: "Failed to save the kit. Please try again." };
  }
}

export async function adminDeleteKit(
  docId: string
): Promise<{ success: true } | { success: false; error: string }> {
  const admin = await requireAdminRole();
  try {
    const removed = await KitAdminService.deleteKit(docId);
    if (!removed) return { success: false, error: "This kit no longer exists." };

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "KIT_DELETED",
        entityType: "BundleKit",
        entityId: docId,
        summary: `Admin deleted kit "${removed.title}" (${removed.id})`,
      },
    });

    revalidateKits();
    return { success: true };
  } catch (error) {
    console.error("[adminDeleteKit] Error:", error);
    return { success: false, error: "Failed to delete the kit. Please try again." };
  }
}
