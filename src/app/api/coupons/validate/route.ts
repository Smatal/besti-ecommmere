import { NextRequest, NextResponse } from "next/server";
import { SanityCatalogService } from "@/backend/services/sanity.service";
import { CouponService } from "@/backend/services/coupon.service";
import { BUNDLE_KITS } from "@/shared/data/products";
import { apiSuccess, apiError } from "@/shared/types/api.types";
import { z } from "zod";

const couponValidateSchema = z.object({
  code: z.string().min(1, "Coupon code is required"),
  items: z
    .array(
      z.object({
        productId: z.string(),
        packType: z.enum(["single", "duo"]).default("single"),
        quantity: z.number().int().positive(),
      })
    )
    .default([]),
  bundleId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, items, bundleId } = couponValidateSchema.parse(body);

    let subtotal = 0;
    for (const item of items) {
      const product = await SanityCatalogService.getProductById(item.productId);
      if (product) {
        const price = item.packType === "duo" ? product.duoPrice : product.singlePrice;
        subtotal += price * item.quantity;
      }
    }

    if (bundleId) {
      const bundles = await SanityCatalogService.getBundles();
      const bundle =
        bundles.find((b) => b.id === bundleId) || BUNDLE_KITS.find((b) => b.id === bundleId);
      if (bundle) {
        subtotal += bundle.price;
      }
    }

    const result = await CouponService.validateAndCalculateDiscount(code, subtotal);

    if (!result.valid) {
      return NextResponse.json(apiError(result.message, "INVALID_COUPON"), { status: 400 });
    }

    return NextResponse.json(apiSuccess(result), { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(apiError(message, "ERROR"), { status: 500 });
  }
}
