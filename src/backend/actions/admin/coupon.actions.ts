"use server";

import { prisma } from "@/backend/db/client";
import { requireAdminRole } from "@/backend/lib/admin-auth";
import { revalidatePath } from "next/cache";
import { SanityCatalogService } from "@/backend/services/sanity.service";

/** Products and kits a coupon can be limited to, for the admin form. */
export async function adminGetCouponScopeOptions() {
  await requireAdminRole();
  const [products, bundles] = await Promise.all([
    SanityCatalogService.getProducts(),
    SanityCatalogService.getBundles(),
  ]);
  return {
    products: products.map((p) => ({ id: p.id, name: p.name, price: p.singlePrice })),
    kits: bundles.map((b) => ({ id: b.id, name: b.title, price: b.price })),
  };
}

export async function adminGetCoupons() {
  await requireAdminRole();
  try {
    return await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { redemptions: true },
        },
      },
    });
  } catch (error) {
    console.error("[adminGetCoupons] Error:", error);
    return [];
  }
}

export async function adminCreateCoupon(data: {
  code: string;
  discountPercent?: number | null;
  flatDiscount?: number | null;
  minOrderValue?: number;
  maxDiscount?: number | null;
  maxUses?: number | null;
  expiresAt?: string | null;
  /** Product/kit ids the coupon is limited to. Empty or absent = whole order. */
  appliesTo?: string[];
}) {
  const admin = await requireAdminRole();
  try {
    const code = data.code.trim().toUpperCase();
    if (!code) return { success: false, error: "Coupon code is required" };

    if (!data.discountPercent && !data.flatDiscount) {
      return { success: false, error: "Must specify discount percentage or flat discount" };
    }
    if (data.discountPercent && (Number(data.discountPercent) <= 0 || Number(data.discountPercent) > 100)) {
      return { success: false, error: "Discount percentage must be between 1 and 100" };
    }
    if (data.flatDiscount && Number(data.flatDiscount) <= 0) {
      return { success: false, error: "Flat discount must be greater than 0" };
    }
    const existing = await prisma.coupon.findUnique({ where: { code } });
    if (existing) {
      return { success: false, error: `A coupon with code ${code} already exists` };
    }

    const appliesTo = [...new Set((data.appliesTo ?? []).map((id) => id.trim()).filter(Boolean))];
    if (appliesTo.length > 0) {
      const { products, kits } = await adminGetCouponScopeOptions();
      const known = new Set([...products, ...kits].map((o) => o.id));
      const unknown = appliesTo.filter((id) => !known.has(id));
      if (unknown.length > 0) {
        return { success: false, error: `Unknown product or kit: ${unknown.join(", ")}` };
      }
    }

    const created = await prisma.coupon.create({
      data: {
        code,
        discountPercent: data.discountPercent ? Number(data.discountPercent) : null,
        flatDiscount: data.flatDiscount ? Number(data.flatDiscount) : null,
        minOrderValue: Number(data.minOrderValue) || 0,
        maxDiscount: data.maxDiscount ? Number(data.maxDiscount) : null,
        maxUses: data.maxUses ? Number(data.maxUses) : null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        appliesTo,
        isActive: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "COUPON_CREATED",
        entityType: "Coupon",
        entityId: created.id,
        summary: `Admin created coupon ${code}`,
        details: data,
      },
    });

    revalidatePath("/admin/marketing");
    revalidatePath("/", "layout");
    return { success: true, coupon: created };
  } catch (error: any) {
    console.error("[adminCreateCoupon] Error:", error);
    return { success: false, error: error.message || "Failed to create coupon" };
  }
}

export async function adminToggleCoupon(couponId: string, isActive: boolean) {
  const admin = await requireAdminRole();
  try {
    const updated = await prisma.coupon.update({
      where: { id: couponId },
      data: { isActive },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "COUPON_TOGGLED",
        entityType: "Coupon",
        entityId: couponId,
        summary: `Coupon ${updated.code} set to ${isActive ? "ACTIVE" : "INACTIVE"}`,
      },
    });

    revalidatePath("/admin/marketing");
    revalidatePath("/", "layout");
    return { success: true, coupon: updated };
  } catch (error: any) {
    console.error("[adminToggleCoupon] Error:", error);
    return { success: false, error: error.message || "Failed to toggle coupon" };
  }
}

export async function adminDeleteCoupon(couponId: string) {
  const admin = await requireAdminRole();
  try {
    const redemptions = await prisma.couponRedemption.count({ where: { couponId } });
    if (redemptions > 0) {
      return {
        success: false,
        error: `This coupon has been used on ${redemptions} order(s), so it can't be deleted without losing that order history. Pause it instead.`,
      };
    }

    const deleted = await prisma.coupon.delete({
      where: { id: couponId },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "COUPON_DELETED",
        entityType: "Coupon",
        entityId: couponId,
        summary: `Admin deleted coupon ${deleted.code}`,
      },
    });

    revalidatePath("/admin/marketing");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (error: any) {
    console.error("[adminDeleteCoupon] Error:", error);
    return { success: false, error: error.message || "Failed to delete coupon" };
  }
}

