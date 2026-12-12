"use server";

import { prisma } from "@/backend/db/client";
import { requireAdminRole } from "@/backend/lib/admin-auth";
import { revalidatePath } from "next/cache";
import { adminGetCouponScopeOptions } from "@/backend/actions/admin/coupon.actions";

export async function adminGetOffers() {
  await requireAdminRole();
  try {
    return await prisma.autoOffer.findMany({ orderBy: { createdAt: "desc" } });
  } catch (error) {
    console.error("[adminGetOffers] Error:", error);
    return [];
  }
}

function refreshStore() {
  revalidatePath("/admin/marketing");
  revalidatePath("/", "layout");
}

export async function adminCreateOffer(data: {
  name: string;
  discountPercent?: number | null;
  flatDiscount?: number | null;
  /** Product/kit ids. Empty = every product and kit. */
  appliesTo?: string[];
  startsAt?: string | null;
  endsAt?: string | null;
}) {
  const admin = await requireAdminRole();
  try {
    const name = data.name.trim();
    if (name.length < 2 || name.length > 40) {
      return { success: false, error: "Give the offer a name of 2 to 40 letters, e.g. Diwali Sale." };
    }

    const percent = data.discountPercent ? Math.round(Number(data.discountPercent)) : null;
    const flat = data.flatDiscount ? Math.round(Number(data.flatDiscount)) : null;
    if (!percent && !flat) return { success: false, error: "Enter the discount: a % or a ₹ amount." };
    if (percent !== null && (percent < 1 || percent > 90)) {
      return { success: false, error: "The % discount must be between 1 and 90." };
    }
    if (flat !== null && flat < 1) return { success: false, error: "The ₹ discount must be at least ₹1." };

    const startsAt = data.startsAt ? new Date(data.startsAt) : null;
    const endsAt = data.endsAt ? new Date(data.endsAt) : null;
    if ((startsAt && isNaN(+startsAt)) || (endsAt && isNaN(+endsAt))) {
      return { success: false, error: "One of the dates is not valid." };
    }
    if (endsAt && endsAt <= new Date()) return { success: false, error: "The end date has already passed." };
    if (startsAt && endsAt && endsAt <= startsAt) {
      return { success: false, error: "The offer must end after it starts." };
    }

    const appliesTo = [...new Set((data.appliesTo ?? []).map((id) => id.trim()).filter(Boolean))];
    if (appliesTo.length > 0) {
      const { products, kits } = await adminGetCouponScopeOptions();
      const known = new Set([...products, ...kits].map((o) => o.id));
      const unknown = appliesTo.filter((id) => !known.has(id));
      if (unknown.length > 0) return { success: false, error: `Unknown product or kit: ${unknown.join(", ")}` };
    }

    const created = await prisma.autoOffer.create({
      data: { name, discountPercent: percent, flatDiscount: flat, appliesTo, startsAt, endsAt, isActive: true },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "OFFER_CREATED",
        entityType: "AutoOffer",
        entityId: created.id,
        summary: `Admin created offer "${name}" (${percent ? `${percent}%` : `₹${flat}`} off)`,
        details: data,
      },
    });

    refreshStore();
    return { success: true, offer: created };
  } catch (error: any) {
    console.error("[adminCreateOffer] Error:", error);
    return { success: false, error: error.message || "Failed to create offer" };
  }
}

export async function adminToggleOffer(offerId: string, isActive: boolean) {
  const admin = await requireAdminRole();
  try {
    const updated = await prisma.autoOffer.update({ where: { id: offerId }, data: { isActive } });
    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "OFFER_TOGGLED",
        entityType: "AutoOffer",
        entityId: offerId,
        summary: `Offer "${updated.name}" ${isActive ? "turned on" : "paused"}`,
      },
    });
    refreshStore();
    return { success: true, offer: updated };
  } catch (error: any) {
    console.error("[adminToggleOffer] Error:", error);
    return { success: false, error: error.message || "Failed to update offer" };
  }
}

export async function adminDeleteOffer(offerId: string) {
  const admin = await requireAdminRole();
  try {
    // Orders keep the price they were placed at, so deleting loses no history.
    const deleted = await prisma.autoOffer.delete({ where: { id: offerId } });
    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "OFFER_DELETED",
        entityType: "AutoOffer",
        entityId: offerId,
        summary: `Admin deleted offer "${deleted.name}"`,
      },
    });
    refreshStore();
    return { success: true };
  } catch (error: any) {
    console.error("[adminDeleteOffer] Error:", error);
    return { success: false, error: error.message || "Failed to delete offer" };
  }
}
