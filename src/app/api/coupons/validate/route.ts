import { NextRequest, NextResponse } from "next/server";
import { CouponService } from "@/backend/services/coupon.service";
import { OrderService, CheckoutError } from "@/backend/services/order.service";
import { checkoutBundleSchema, checkoutItemSchema } from "@/shared/schemas/checkout.schema";
import { apiSuccess, apiError } from "@/shared/types/api.types";
import { z, ZodError } from "zod";

const couponValidateSchema = z.object({
  code: z.string().min(1, "Coupon code is required"),
  items: z.array(checkoutItemSchema).default([]),
  bundles: z.array(checkoutBundleSchema).default([]),
  /** @deprecated single bundle, quantity 1. Use `bundles`. */
  bundleId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("Request body must be valid JSON", "INVALID_JSON"), {
      status: 400,
    });
  }

  try {
    const { code, items, bundles, bundleId } = couponValidateSchema.parse(body);

    // Same pricing as checkout, so the discount shown always matches the charge.
    const { subtotal, verifiedItems } = await OrderService.priceCart({ items, bundles, bundleId });
    const result = await CouponService.validateAndCalculateDiscount(code, subtotal, verifiedItems);

    if (!result.valid) {
      return NextResponse.json(apiError(result.message, "INVALID_COUPON"), { status: 400 });
    }

    return NextResponse.json(apiSuccess(result), { status: 200 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        apiError(error.issues.map((i) => i.message).join(", "), "VALIDATION_ERROR"),
        { status: 400 }
      );
    }
    if (error instanceof CheckoutError) {
      return NextResponse.json(apiError(error.message, "INVALID_CART"), { status: 400 });
    }
    console.error("[POST /api/coupons/validate] Unexpected error:", error);
    return NextResponse.json(apiError("Internal Server Error", "ERROR"), { status: 500 });
  }
}
