"use server";

import { prisma } from "@/backend/db/client";
import { PaymentStatus, ReturnStatus } from "@prisma/client";
import { RETURN_STATUS_TRANSITIONS } from "@/shared/data/return-status";
import { requireAdminSession } from "@/backend/lib/admin-auth";
import { revalidatePath } from "next/cache";

export async function adminGetReturns() {
  await requireAdminSession();
  try {
    return await prisma.return.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        order: {
          include: {
            items: true,
          },
        },
        items: true,
      },
    });
  } catch (error) {
    console.error("[adminGetReturns] Error:", error);
    return [];
  }
}

export async function adminUpdateReturnStatus(returnId: string, status: ReturnStatus) {
  const admin = await requireAdminSession();
  try {
    const current = await prisma.return.findUnique({
      where: { id: returnId },
      include: { order: { include: { payment: true } } },
    });
    if (!current) return { success: false, error: "Return request not found" };

    const allowed = RETURN_STATUS_TRANSITIONS[current.status] || [];
    if (!allowed.includes(status)) {
      return {
        success: false,
        error: `Invalid status transition from ${current.status} to ${status}`,
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const moved = await tx.return.updateMany({
        where: { id: returnId, status: current.status },
        data: { status },
      });
      if (moved.count === 0) {
        throw new Error("Return status changed meanwhile. Reload and try again.");
      }

      // Once refunds cover the whole order, mark the order and payment refunded.
      if (status === ReturnStatus.REFUNDED) {
        const refunded = await tx.return.aggregate({
          where: { orderId: current.orderId, status: ReturnStatus.REFUNDED },
          _sum: { refundAmount: true },
        });
        if ((refunded._sum.refundAmount ?? 0) >= current.order.totalAmount) {
          await tx.order.update({
            where: { id: current.orderId },
            data: { paymentStatus: PaymentStatus.REFUNDED },
          });
          if (current.order.payment) {
            await tx.payment.update({
              where: { id: current.order.payment.id },
              data: { status: PaymentStatus.REFUNDED },
            });
          }
        }
      }

      return tx.return.findUniqueOrThrow({ where: { id: returnId } });
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "RETURN_STATUS_UPDATED",
        entityType: "Return",
        entityId: returnId,
        summary: `Return request ${returnId} moved from ${current.status} to ${status}`,
      },
    });

    revalidatePath("/admin/returns");
    revalidatePath("/admin/orders");
    return { success: true, returnRequest: updated };
  } catch (error: any) {
    console.error("[adminUpdateReturnStatus] Error:", error);
    return { success: false, error: error.message || "Failed to update return status" };
  }
}

