'use server';

import { ZodError } from "zod";
import { checkoutRequestSchema, CheckoutRequestInput } from "@/shared/schemas/checkout.schema";
import { OrderService } from "@/backend/services/order.service";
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
    const message = error instanceof Error ? error.message : "Failed to process order";
    return apiError(message);
  }
}

export async function trackOrderAction(orderId: string, phoneVerification: string) {
  try {
    const cleanId = (orderId || "").trim().toUpperCase();
    const cleanPhone = (phoneVerification || "").replace(/\D/g, "");

    if (!cleanId) {
      return apiError("Order ID is required");
    }
    if (cleanPhone.length < 4) {
      return apiError("Please enter your registered mobile number (or last 4 digits)");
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
    const message = error instanceof Error ? error.message : "Failed to track order";
    return apiError(message);
  }
}
