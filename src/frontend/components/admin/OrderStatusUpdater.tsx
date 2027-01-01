"use client";

import { useState, useTransition } from "react";
import { adminUpdateOrderStatus } from "@/backend/actions/admin/order.actions";
import { OrderStatus } from "@prisma/client";

interface OrderStatusUpdaterProps {
  orderId: string;
  currentStatus: OrderStatus;
  /** Shipment details already saved on the order, if any. */
  courierName?: string | null;
  trackingNumber?: string | null;
}

const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  PENDING: "admin-badge-warning",
  CONFIRMED: "admin-badge-info",
  PROCESSING: "admin-badge-info",
  SHIPPED: "admin-badge-slate",
  DELIVERED: "admin-badge-success",
  CANCELLED: "admin-badge-danger",
};

export function OrderStatusUpdater({
  orderId,
  currentStatus,
  courierName,
  trackingNumber,
}: OrderStatusUpdaterProps) {
  const [status, setStatus] = useState<OrderStatus>(currentStatus);
  const [isPending, startTransition] = useTransition();
  // Marking an order shipped first asks for the courier and tracking number.
  const [askShipment, setAskShipment] = useState(false);
  const [courier, setCourier] = useState(courierName || "");
  const [tracking, setTracking] = useState(trackingNumber || "");

  const submitShipped = () => {
    startTransition(async () => {
      const res = await adminUpdateOrderStatus(orderId, "SHIPPED", {
        courierName: courier,
        trackingNumber: tracking,
      });
      if (res.success && res.order) {
        setStatus(res.order.status);
        setAskShipment(false);
      } else {
        alert(res.error || "Failed to update order status");
      }
    });
  };

  const allowedTransitions = STATUS_TRANSITIONS[status] || [];

  const handleStatusChange = (newStatus: OrderStatus) => {
    if (newStatus === "SHIPPED") {
      setAskShipment(true);
      return;
    }
    if (!confirm(`Transition order ${orderId} to ${newStatus}?`)) return;

    startTransition(async () => {
      const res = await adminUpdateOrderStatus(orderId, newStatus);
      if (res.success && res.order) {
        setStatus(res.order.status);
      } else {
        alert(res.error || "Failed to update order status");
      }
    });
  };

  if (allowedTransitions.length === 0) {
    return (
      <span className={`admin-badge ${STATUS_BADGE_CLASS[status]}`}>
        {status}
      </span>
    );
  }

  if (askShipment) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitShipped();
        }}
        style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: "190px" }}
      >
        <input
          type="text"
          className="admin-input"
          style={{ height: "30px", fontSize: "0.78rem" }}
          placeholder="Courier name (optional)"
          aria-label={`Courier name for order ${orderId}`}
          maxLength={60}
          value={courier}
          onChange={(e) => setCourier(e.target.value)}
          disabled={isPending}
          autoFocus
        />
        <input
          type="text"
          className="admin-input"
          style={{ height: "30px", fontSize: "0.78rem" }}
          placeholder="Tracking number (optional)"
          aria-label={`Tracking number for order ${orderId}`}
          maxLength={60}
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          disabled={isPending}
        />
        <div style={{ display: "flex", gap: "6px" }}>
          <button type="submit" className="admin-btn admin-btn-primary admin-btn-sm" disabled={isPending}>
            {isPending ? "Saving..." : "Mark as shipped"}
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-outline admin-btn-sm"
            disabled={isPending}
            onClick={() => setAskShipment(false)}
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
      <span className={`admin-badge ${STATUS_BADGE_CLASS[status]}`}>
        {status}
      </span>
      <select
        className="admin-select"
        style={{ height: "28px", padding: "0 6px", fontSize: "0.75rem", borderRadius: "6px" }}
        disabled={isPending}
        value=""
        onChange={(e) => {
          if (e.target.value) handleStatusChange(e.target.value as OrderStatus);
        }}
      >
        <option value="" disabled>
          {isPending ? "Updating..." : "Action..."}
        </option>
        {allowedTransitions.map((next) => (
          <option key={next} value={next}>
            → Mark as {next}
          </option>
        ))}
      </select>
    </div>
  );
}

