'use server';

import { after } from "next/server";
import { z, ZodError } from "zod";
import { PaymentService } from "@/backend/services/payment.service";
import { checkoutRequestSchema, CheckoutRequestInput } from "@/shared/schemas/checkout.schema";
import { OrderService, CheckoutError } from "@/backend/services/order.service";
import { NotificationService } from "@/backend/services/notification.service";
import { apiSuccess, apiError } from "@/shared/types/api.types";

export async function processCheckoutAction(rawInput: CheckoutRequestInput) {
  try {
    const validatedInput = checkoutRequestSchema.parse(rawInput);
    const result = await OrderService.processCheckout(validatedInput);
    if (result.razorpay) {
      // Free up stock held by online checkouts that were left unpaid.
      after(() => OrderService.releaseAbandonedOnlineOrders());
    } else {
      // Cash on Delivery is confirmed at once. Online orders are confirmed when the payment arrives.
      NotificationService.queueOrderConfirmation(result.orderId);
    }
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

const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

/**
 * Called by the browser once Razorpay Checkout reports success. The signature
 * proves the response came from Razorpay; the payment is then read back from
 * Razorpay and recorded. The webhook does the same, as a backup.
 */
export async function verifyOnlinePaymentAction(raw: z.infer<typeof verifyPaymentSchema>) {
  try {
    const input = verifyPaymentSchema.parse(raw);
    const signatureOk = PaymentService.verifySignature({
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      razorpaySignature: input.razorpaySignature,
    });
    if (!signatureOk) {
      return apiError("We could not verify this payment. If money was taken, contact us with your Order ID.");
    }

    const settled = await PaymentService.settleFromRazorpay(input.razorpayOrderId, input.razorpaySignature);
    if (!settled.paid) {
      return apiError(
        "Your payment is still being processed by the bank. We will confirm your order as soon as it completes.",
        "PAYMENT_PENDING"
      );
    }
    if (settled.result.outcome === "not_found") {
      return apiError("We could not find this order. Please contact us with your Order ID.");
    }
    if (settled.result.outcome === "amount_mismatch") {
      console.error("[verifyOnlinePaymentAction] Amount mismatch", input.orderId, settled.result);
      return apiError("The amount paid does not match this order. Please contact us with your Order ID.");
    }
    return apiSuccess({ orderId: input.orderId, paymentStatus: "PAID" as const });
  } catch (error) {
    console.error("[verifyOnlinePaymentAction] Unexpected error:", error);
    return apiError(
      "We could not confirm your payment right now. If money was taken, your order will be confirmed automatically.",
      "PAYMENT_PENDING"
    );
  }
}

/** The shopper closed the Razorpay window. Confirms the order if a payment did go through, else cancels it. */
export async function cancelUnpaidOnlineOrderAction(orderId: string, razorpayOrderId: string) {
  try {
    if (!orderId || !razorpayOrderId) return apiError("Missing order details.");
    const status = await OrderService.cancelUnpaidOnlineOrder(orderId, razorpayOrderId);
    return apiSuccess({ status });
  } catch (error) {
    if (error instanceof CheckoutError) return apiError(error.message);
    console.error("[cancelUnpaidOnlineOrderAction] Unexpected error:", error);
    return apiError("Could not update the order.");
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
