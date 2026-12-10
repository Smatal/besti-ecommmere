'use server';

import { ZodError } from "zod";
import { checkoutRequestSchema, CheckoutRequestInput } from "@/shared/schemas/checkout.schema";
import { OrderService, CheckoutError } from "@/backend/services/order.service";
import { apiSuccess, apiError } from "@/shared/types/api.types";

export async function processCheckoutAction(rawInput: CheckoutRequestInput) {
  try {
    const validatedInput = checkoutRequestSchema.parse(rawInput);
    const result = await OrderService.processCheckout(validatedInput);
    return apiSuccess(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return apiError(
        error.issues.map((i) => i.message).join(" • "),
        "VALIDATION_ERROR"
      );
    }
    if (error instanceof CheckoutError) {
      return apiError(error.message);
    }
    console.error("[processCheckoutAction] Unexpected error:", error);
    return apiError("We could not place your order right now. Please try again.");
  }
}

export async function trackOrderAction(orderId: string, phoneVerification: string) {
  try {
    const cleanId = (orderId || "").trim().toUpperCase();
    const cleanPhone = (phoneVerification || "").replace(/\D/g, "");

    if (!cleanId) {
      return apiError("Order ID is required");
    }
    if (cleanPhone.length < 10) {
      return apiError("Please enter the full 10-digit mobile number used at checkout");
    }

    const order = await OrderService.getOrderDetails(cleanId, cleanPhone);
    if (!order) {
      return apiError(
        "No matching order found. Please verify your Order ID and mobile number.",
        "NOT_FOUND"
      );
    }
    return apiSuccess(order);
  } catch (error) {
    console.error("[trackOrderAction] Unexpected error:", error);
    return apiError("Failed to track order. Please try again.");
  }
}
