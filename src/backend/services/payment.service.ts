import Razorpay from "razorpay";
import crypto from "crypto";
import { env } from "@/backend/env";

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
}
