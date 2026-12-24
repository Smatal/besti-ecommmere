import { NextRequest, NextResponse } from "next/server";
import { PaymentService } from "@/backend/services/payment.service";
import { PaymentRepository } from "@/backend/repositories/payment.repository";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");

    if (!signature) {
      return NextResponse.json({ error: "Missing webhook signature" }, { status: 400 });
    }

    if (!PaymentService.verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const event: string | undefined = payload?.event;
    const paymentEntity = payload?.payload?.payment?.entity;
    const razorpayOrderId: string | undefined = paymentEntity?.order_id;
    const razorpayPaymentId: string | undefined = paymentEntity?.id;

    if (!razorpayOrderId) {
      // Nothing we track; acknowledge so Razorpay does not retry.
      return NextResponse.json({ received: true }, { status: 200 });
    }

    if (event === "order.paid" || event === "payment.captured") {
      const result = await PaymentRepository.markPaymentSuccess({
        razorpayOrderId,
        razorpayPaymentId: razorpayPaymentId || "",
        amountPaise: Number(paymentEntity?.amount),
        method: PaymentService.toPaymentMethod(paymentEntity?.method),
      });
      if (result.outcome === "amount_mismatch") {
        console.error("[Razorpay webhook] Amount mismatch for", razorpayOrderId, result);
        return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
      }
    } else if (event === "payment.failed") {
      await PaymentRepository.markPaymentFailed({ razorpayOrderId, razorpayPaymentId });
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error("[Razorpay webhook] Error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
