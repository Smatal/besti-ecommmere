import { prisma } from "@/backend/db/client";
import { PaymentService } from "@/backend/services/payment.service";
import { CheckoutConfig, FeaturedCoupon, ProductOffer } from "@/shared/types/store.types";

const DEFAULT_CHECKOUT_CONFIG: CheckoutConfig = {
  codEnabled: true,
  razorpayEnabled: false,
  freeShippingThreshold: 499,
  standardShippingFee: 50,
  supportEmail: "care@bestiecares.com",
  supportPhone: "+91 98765 43210",
  heroImageUrl: "/hero/hero-lineup-wide.jpg",
};

/** A hero picture must be a site path or a web address; anything else (stray text) falls back to the default. */
function heroImageOrDefault(value: string | undefined): string {
  const url = value?.trim() ?? "";
  return /^(\/|https?:\/\/)\S+$/.test(url) ? url : DEFAULT_CHECKOUT_CONFIG.heroImageUrl;
}

export class StoreSettingsService {
  static async getCheckoutConfig(): Promise<CheckoutConfig> {
    try {
      const settings = await prisma.storeSetting.findMany({
        where: {
          key: {
            in: [
              "cod_enabled",
              "razorpay_enabled",
              "free_shipping_threshold",
              "standard_shipping_fee",
              "support_email",
              "support_phone",
              "hero_image_url",
            ],
          },
        },
      });

      const map = new Map(settings.map((s) => [s.key, s.value]));
      const codEnabled = map.get("cod_enabled") !== "false";
      const razorpaySettingEnabled = map.get("razorpay_enabled") === "true";
      const freeShippingThreshold = Number(map.get("free_shipping_threshold") || 499);
      const standardShippingFee = Number(map.get("standard_shipping_fee") || 50);

      return {
        codEnabled,
        razorpayEnabled: razorpaySettingEnabled && PaymentService.isConfigured(),
        freeShippingThreshold: Number.isFinite(freeShippingThreshold) ? freeShippingThreshold : 499,
        standardShippingFee: Number.isFinite(standardShippingFee) ? standardShippingFee : 50,
        supportEmail: map.get("support_email") || DEFAULT_CHECKOUT_CONFIG.supportEmail,
        supportPhone: map.get("support_phone") || DEFAULT_CHECKOUT_CONFIG.supportPhone,
        heroImageUrl: heroImageOrDefault(map.get("hero_image_url")),
      };
    } catch {
      return DEFAULT_CHECKOUT_CONFIG;
    }
  }

  /** Active coupons limited to particular products or kits, to show on those items. */
  static async getProductOffers(): Promise<ProductOffer[]> {
    try {
      const now = new Date();
      const coupons = await prisma.coupon.findMany({
        where: {
          isActive: true,
          NOT: { appliesTo: { isEmpty: true } },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        orderBy: { createdAt: "asc" },
      });
      return coupons
        .filter((c) => c.maxUses === null || c.currentUses < c.maxUses)
        .map((c) => ({
          code: c.code,
          benefit: c.discountPercent ? `${c.discountPercent}% OFF` : `₹${c.flatDiscount || 0} OFF`,
          minOrderValue: c.minOrderValue,
          appliesTo: c.appliesTo,
        }));
    } catch {
      return [];
    }
  }

  static async getFeaturedCoupons(): Promise<FeaturedCoupon[]> {
    try {
      const now = new Date();
      // Whole-order coupons only; product/kit offers are shown on those items instead.
      const coupons = await prisma.coupon.findMany({
        where: {
          isActive: true,
          appliesTo: { isEmpty: true },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        orderBy: { createdAt: "asc" },
        take: 3,
      });

      return coupons
        .filter((c) => c.maxUses === null || c.currentUses < c.maxUses)
        .map((c) => ({
          code: c.code,
          label: c.discountPercent
            ? `${c.code} (${c.discountPercent}% OFF)`
            : `${c.code} (₹${c.flatDiscount || 0} OFF)`,
          minOrderValue: c.minOrderValue,
        }));
    } catch {
      // Without the database no coupon can be redeemed, so advertise none.
      return [];
    }
  }
}

