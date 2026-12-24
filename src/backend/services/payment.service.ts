import Razorpay from "razorpay";
import crypto from "crypto";
import { env } from "@/backend/env";
import { PaymentMethod } from "@prisma/client";
import { PaymentRepository, PaymentUpdateResult } from "@/backend/repositories/payment.repository";

/** The Razorpay payment fields this store relies on. */
interface RazorpayPaymentInfo {
  id: string;
  order_id: string;
  status: string;
  amount: number | string;
  currency: string;
  method?: string;
}

export type SettleResult =
  | { paid: true; result: PaymentUpdateResult }
  | { paid: false };

/** Razorpay's method name ("card", "upi", "netbanking", ...) mapped to the store's enum. */
function toPaymentMethod(method?: string): PaymentMethod {
  return method === "card" ? PaymentMethod.CARD : PaymentMethod.UPI;
}

function safeEqualHex(expectedHex: string, actual: string): boolean {
  const expected = Buffer.from(expectedHex, "utf8");
  const received = Buffer.from(actual || "", "utf8");
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

export class PaymentService {
  static isConfigured(): boolean {
    const keyId = env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
    const keySecret = env.RAZORPAY_KEY_SECRET || "";
    return (
      Boolean(keyId) &&
      Boolean(keySecret) &&
      !keyId.includes("YourKeyId") &&
      !keySecret.includes("YourRazorpaySecret")
    );
  }

  private static getRazorpayInstance(): Razorpay | null {
    if (!this.isConfigured()) {
      return null;
    }
    return new Razorpay({
      key_id: env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }

  static async createRazorpayOrder(params: {
    amount: number; // in INR
    receipt: string;
    notes?: Record<string, string>;
  }): Promise<{ id: string; amount: number; currency: string }> {
    const razorpay = this.getRazorpayInstance();
    if (!razorpay) {
      throw new Error("Razorpay payment gateway is not configured.");
    }

    const order = await razorpay.orders.create({
      amount: Math.round(params.amount * 100), // convert to paise
      currency: "INR",
      receipt: params.receipt,
      notes: params.notes,
      // Capture at once, so a paid order never waits on a manual capture.
      payment_capture: true,
    });

    return {
      id: order.id,
      amount: order.amount as number,
      currency: order.currency,
    };
  }

  static verifySignature(params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): boolean {
    const secret = env.RAZORPAY_KEY_SECRET;
    if (!secret || secret.includes("YourRazorpaySecret")) {
      return false;
    }

    const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
    const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
    return safeEqualHex(expected, params.razorpaySignature);
  }

  static verifyWebhookSignature(payload: string, signature: string): boolean {
    const secret = env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret || secret.includes("YourRazorpayWebhook")) {
      return false;
    }

    const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    return safeEqualHex(expected, signature);
  }

  /**
   * Ask Razorpay whether a Razorpay order has a successful payment, and if so
   * record it (capturing it first if it is only authorized). Razorpay is the
   * source of truth, so this is safe to call from any path: after the
   * checkout handler, when the shopper closes the payment window, or from a
   * cleanup job.
   */
  static async settleFromRazorpay(razorpayOrderId: string, signature?: string): Promise<SettleResult> {
    const razorpay = this.getRazorpayInstance();
    if (!razorpay) throw new Error("Razorpay payment gateway is not configured.");

    const list = await razorpay.orders.fetchPayments(razorpayOrderId);
    const payments = (list.items || []) as unknown as RazorpayPaymentInfo[];

    let paid = payments.find((p) => p.status === "captured");
    if (!paid) {
      const authorized = payments.find((p) => p.status === "authorized");
      if (authorized) {
        try {
          paid = (await razorpay.payments.capture(
            authorized.id,
            authorized.amount,
            authorized.currency || "INR"
          )) as unknown as RazorpayPaymentInfo;
        } catch {
          // It may have been captured meanwhile (auto-capture): read it again.
          const again = (await razorpay.payments.fetch(authorized.id)) as unknown as RazorpayPaymentInfo;
          if (again.status === "captured") paid = again;
        }
      }
    }
    if (!paid || paid.order_id !== razorpayOrderId) return { paid: false };

    const result = await PaymentRepository.markPaymentSuccess({
      razorpayOrderId,
      razorpayPaymentId: paid.id,
      amountPaise: Number(paid.amount),
      razorpaySignature: signature,
      method: toPaymentMethod(paid.method),
    });
    return { paid: true, result };
  }

  static toPaymentMethod = toPaymentMethod;
}
