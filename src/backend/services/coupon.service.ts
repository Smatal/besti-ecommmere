import { CouponRepository } from "@/backend/repositories/coupon.repository";

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  couponId?: string;
  discountAmount: number;
  pct?: number;
  label?: string;
  message: string;
  /** Product/kit ids the coupon is limited to; empty when it covers the whole order. */
  appliesTo?: string[];
}

/** A priced cart line, as OrderService.priceCart returns it. */
export interface CouponCartLine {
  productId: string;
  productName: string;
  totalPrice: number;
}

/** "A", "A and B", "A, B and C". */
function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export class CouponService {
  /**
   * Validates a coupon against a priced cart. A coupon limited to certain products or
   * kits (`appliesTo`) discounts only those cart lines; the minimum order value is always
   * checked against the whole cart.
   */
  static async validateAndCalculateDiscount(
    code: string | undefined,
    subtotal: number,
    lines: CouponCartLine[] = []
  ): Promise<CouponValidationResult> {
    if (!code || !code.trim()) {
      return { valid: false, code: "", discountAmount: 0, message: "No coupon provided" };
    }

    const cleanCode = code.trim().toUpperCase();

    // 1. Check in database first
    // Coupons live only in the database: there are no built-in fallback codes.
    const dbCoupon = await CouponRepository.getCouponByCode(cleanCode);

    if (dbCoupon) {
      if (!dbCoupon.isActive) {
        return {
          valid: false,
          code: cleanCode,
          discountAmount: 0,
          message: `Coupon ${cleanCode} is no longer active.`,
        };
      }

      if (dbCoupon.expiresAt && dbCoupon.expiresAt <= new Date()) {
        return {
          valid: false,
          code: cleanCode,
          discountAmount: 0,
          message: `Coupon ${cleanCode} has expired.`,
        };
      }

      if (dbCoupon.maxUses !== null && dbCoupon.currentUses >= dbCoupon.maxUses) {
        return {
          valid: false,
          code: cleanCode,
          discountAmount: 0,
          message: `Coupon ${cleanCode} usage limit has been reached.`,
        };
      }

      if (subtotal < dbCoupon.minOrderValue) {
        return {
          valid: false,
          code: cleanCode,
          discountAmount: 0,
          message: `Minimum order of ₹${dbCoupon.minOrderValue} required for ${cleanCode}.`,
        };
      }

      // The amount the discount is worked out on: the whole cart, or only the
      // products/kits the coupon is limited to.
      const scope = dbCoupon.appliesTo ?? [];
      let eligible = subtotal;
      let scopeText = "";
      if (scope.length > 0) {
        const matching = lines.filter((l) => scope.includes(l.productId));
        eligible = matching.reduce((sum, l) => sum + l.totalPrice, 0);
        if (eligible <= 0) {
          return {
            valid: false,
            code: cleanCode,
            discountAmount: 0,
            appliesTo: scope,
            message: `Coupon ${cleanCode} is only for specific products or kits. Add one of them to your cart to use it.`,
          };
        }
        scopeText = ` on ${joinNames([...new Set(matching.map((l) => l.productName))])}`;
      }

      let discount = 0;
      if (dbCoupon.discountPercent) {
        discount = Math.round((eligible * dbCoupon.discountPercent) / 100);
      } else if (dbCoupon.flatDiscount) {
        discount = dbCoupon.flatDiscount;
      }

      if (dbCoupon.maxDiscount && discount > dbCoupon.maxDiscount) {
        discount = dbCoupon.maxDiscount;
      }

      discount = Math.min(discount, eligible);

      const label = dbCoupon.discountPercent
        ? `${dbCoupon.discountPercent}% OFF${scopeText}`
        : `₹${discount} OFF${scopeText}`;

      return {
        valid: true,
        code: cleanCode,
        couponId: dbCoupon.id,
        discountAmount: discount,
        pct: scope.length > 0 ? undefined : dbCoupon.discountPercent || undefined,
        label,
        appliesTo: scope,
        message: `Coupon ${cleanCode} applied (${label})!`,
      };
    }

    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      message: `Invalid coupon code "${cleanCode}".`,
    };
  }
}
