import { NextRequest, NextResponse } from "next/server";
import { checkoutRequestSchema } from "@/shared/schemas/checkout.schema";
import { OrderService, CheckoutError } from "@/backend/services/order.service";
import { apiSuccess, apiError } from "@/shared/types/api.types";
import { ZodError } from "zod";

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(apiError("Request body must be valid JSON", "INVALID_JSON"), {
        status: 400,
      });
    }
    const validatedInput = checkoutRequestSchema.parse(body);

    const result = await OrderService.processCheckout(validatedInput);

    return NextResponse.json(apiSuccess(result), { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        apiError(
          error.issues.map((i) => i.message).join(", "),
          "VALIDATION_ERROR"
        ),
        { status: 400 }
      );
    }

    if (error instanceof CheckoutError) {
      return NextResponse.json(apiError(error.message, "CHECKOUT_ERROR"), { status: 422 });
    }
    console.error("[POST /api/checkout] Unexpected error:", error);
    return NextResponse.json(apiError("Internal Server Error", "INTERNAL_ERROR"), { status: 500 });
  }
}

