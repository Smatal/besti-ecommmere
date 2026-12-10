import { CouponRepository } from "@/backend/repositories/coupon.repository";

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  couponId?: string;
  discountAmount: number;
  pct?: number;
  label?: string;
  message: string;
}

export class CouponService {
  static async validateAndCalculateDiscount(
    code: string | undefined,
    subtotal: number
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

      let discount = 0;
      if (dbCoupon.discountPercent) {
        discount = Math.round((subtotal * dbCoupon.discountPercent) / 100);
      } else if (dbCoupon.flatDiscount) {
        discount = dbCoupon.flatDiscount;
      }

      if (dbCoupon.maxDiscount && discount > dbCoupon.maxDiscount) {
        discount = dbCoupon.maxDiscount;
      }

      discount = Math.min(discount, subtotal);

      const label = dbCoupon.discountPercent
        ? `${dbCoupon.discountPercent}% OFF`
        : `₹${discount} OFF`;

      return {
        valid: true,
        code: cleanCode,
        couponId: dbCoupon.id,
        discountAmount: discount,
        pct: dbCoupon.discountPercent || undefined,
        label,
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
