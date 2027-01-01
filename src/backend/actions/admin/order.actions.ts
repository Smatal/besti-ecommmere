"use server";

import { prisma } from "@/backend/db/client";
import { OrderStatus } from "@prisma/client";
import { requireAdminSession } from "@/backend/lib/admin-auth";
import { revalidatePath } from "next/cache";
import { OrderService } from "@/backend/services/order.service";
import { NotificationService } from "@/backend/services/notification.service";

export async function adminGetOrders() {
  await requireAdminSession();
  try {
    return await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        address: true,
        items: true,
        payment: true,
      },
    });
  } catch (error) {
    console.error("[adminGetOrders] Error:", error);
    return [];
  }
}

export async function adminGetOrderDetails(orderId: string) {
  await requireAdminSession();
  try {
    return await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: true,
        address: true,
        items: true,
        payment: true,
        couponRedemption: {
          include: { coupon: true },
        },
      },
    });
  } catch (error) {
    console.error("[adminGetOrderDetails] Error:", error);
    return null;
  }
}

export async function adminUpdateOrderStatus(orderId: string, newStatus: OrderStatus) {
  const admin = await requireAdminSession();
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { success: false, error: "Order not found" };

  const validTransitions: Record<string, string[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PROCESSING", "CANCELLED"],
    PROCESSING: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["DELIVERED", "CANCELLED"],
    DELIVERED: [],
    CANCELLED: [],
  };

  const allowed = validTransitions[order.status] || [];
  if (!allowed.includes(newStatus)) {
    return {
      success: false,
      error: `Invalid status transition from ${order.status} to ${newStatus}`,
    };
  }

  try {
    let updated;
    if (newStatus === OrderStatus.CANCELLED) {
      // Cancelling gives back the order's stock and coupon use.
      updated = await OrderService.cancelOrder(orderId, { expectedStatus: order.status });
    } else {
      const moved = await prisma.order.updateMany({
        where: { id: orderId, status: order.status },
        data: { status: newStatus },
      });
      if (moved.count === 0) {
        return { success: false, error: "Order status changed meanwhile. Reload and try again." };
      }
      updated = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
      // Tell the customer. The guarded update above means this runs once per change.
      if (newStatus === OrderStatus.SHIPPED) NotificationService.queueOrderUpdate(orderId, "shipped");
      if (newStatus === OrderStatus.DELIVERED) NotificationService.queueOrderUpdate(orderId, "delivered");
    }

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "ORDER_STATUS_CHANGED",
        entityType: "Order",
        entityId: orderId,
        summary: `Order ${orderId} transitioned from ${order.status} to ${newStatus}${
          newStatus === OrderStatus.CANCELLED ? " (stock and coupon use returned)" : ""
        }`,
      },
    });

    revalidatePath("/admin/orders");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/marketing");
    revalidatePath(`/track-order`);
    return { success: true, order: updated };
  } catch (error) {
    console.error("[adminUpdateOrderStatus] Error:", error);
    return {
      success: false,
      error: error instanceof Error && error.message.includes("changed meanwhile")
        ? error.message
        : "Failed to update order status",
    };
  }
}

