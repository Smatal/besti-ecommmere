import { prisma } from "@/backend/db/client";
import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";

export type PaymentUpdateResult =
  | { outcome: "updated" }
  | { outcome: "already_processed" }
  | { outcome: "not_found" }
  | { outcome: "amount_mismatch"; expectedPaise: number; receivedPaise: number };

export class PaymentRepository {
  static async createPayment(params: {
    orderId: string;
    amount: number;
    method: PaymentMethod;
    razorpayOrderId?: string;
  }) {
    return prisma.payment.create({
      data: {
        orderId: params.orderId,
        amount: params.amount,
        method: params.method,
        razorpayOrderId: params.razorpayOrderId,
        status: PaymentStatus.PENDING,
      },
    });
  }

  /**
   * Mark a Razorpay payment as captured. Checks that the amount paid matches
   * the order, is safe to call more than once, and confirms a waiting order.
   */
  static async markPaymentSuccess(params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    amountPaise: number;
    razorpaySignature?: string;
    /** The method the shopper actually used (card or UPI/other). */
    method?: PaymentMethod;
  }): Promise<PaymentUpdateResult> {
    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId: params.razorpayOrderId },
    });
    if (!payment) return { outcome: "not_found" };
    if (payment.status === PaymentStatus.PAID) return { outcome: "already_processed" };

    const expectedPaise = Math.round(payment.amount * 100);
    if (params.amountPaise !== expectedPaise) {
      return { outcome: "amount_mismatch", expectedPaise, receivedPaise: params.amountPaise };
    }

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.PAID,
          razorpayPaymentId: params.razorpayPaymentId,
          razorpaySignature: params.razorpaySignature,
          ...(params.method ? { method: params.method } : {}),
        },
      });
      const order = await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: PaymentStatus.PAID,
          ...(params.method ? { paymentMethod: params.method } : {}),
        },
      });
      // Money arrived for an order that was already cancelled (the shopper
      // closed the payment window, then the payment went through). Keep the
      // payment on record and flag the order so the team refunds it.
      if (order.status === OrderStatus.CANCELLED) {
        const flag = `REFUND NEEDED: payment ${params.razorpayPaymentId} was received after this order was cancelled. Refund it from the Razorpay dashboard.`;
        await tx.order.update({
          where: { id: order.id },
          data: { notes: order.notes ? `${order.notes}\n${flag}` : flag },
        });
        console.error("[Payment] Paid after cancellation, refund needed:", order.id, params.razorpayPaymentId);
      }
      // An online order waits in PENDING until it is paid.
      await tx.order.updateMany({
        where: { id: payment.orderId, status: OrderStatus.PENDING },
        data: { status: OrderStatus.CONFIRMED },
      });
    });

    return { outcome: "updated" };
  }

  /** Record a failed Razorpay payment attempt. The order stays PENDING. */
  static async markPaymentFailed(params: {
    razorpayOrderId: string;
    razorpayPaymentId?: string;
  }): Promise<PaymentUpdateResult> {
    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId: params.razorpayOrderId },
    });
    if (!payment) return { outcome: "not_found" };
    if (payment.status === PaymentStatus.PAID) return { outcome: "already_processed" };

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED, razorpayPaymentId: params.razorpayPaymentId },
      }),
      prisma.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: PaymentStatus.FAILED },
      }),
    ]);
    return { outcome: "updated" };
  }
}
