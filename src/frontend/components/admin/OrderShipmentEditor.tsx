"use client";

import { useState, useTransition } from "react";
import { Truck } from "lucide-react";
import { adminUpdateShipment } from "@/backend/actions/admin/order.actions";

interface OrderShipmentEditorProps {
  orderId: string;
  courierName?: string | null;
  trackingNumber?: string | null;
}

/** Courier and tracking number of an order, editable at any time. Saving here sends no message. */
export function OrderShipmentEditor({ orderId, courierName, trackingNumber }: OrderShipmentEditorProps) {
  const [courier, setCourier] = useState(courierName || "");
  const [tracking, setTracking] = useState(trackingNumber || "");
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const save = () => {
    setStatus(null);
    startTransition(async () => {
      const res = await adminUpdateShipment(orderId, { courierName: courier, trackingNumber: tracking });
      if (res.success) {
        setCourier(("courierName" in res && res.courierName) || "");
        setTracking(("trackingNumber" in res && res.trackingNumber) || "");
        setStatus({ ok: true, msg: "Shipment details saved." });
      } else {
        setStatus({ ok: false, msg: res.error || "Failed to save the shipment details" });
      }
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      style={{
        marginTop: "8px",
        padding: "10px",
        backgroundColor: "#ffffff",
        borderRadius: "6px",
        border: "1px solid #e2e8f0",
        display: "flex",
        flexDirection: "column",
        gap: "6px",
      }}
    >
      <div
        style={{
          fontSize: "0.8rem",
          fontWeight: 700,
          textTransform: "uppercase",
          color: "#475569",
          display: "flex",
          alignItems: "center",
          gap: "6px",
        }}
      >
        <Truck size={14} color="#0f766e" />
        <span>Shipment</span>
      </div>
      <input
        type="text"
        className="admin-input"
        placeholder="Courier name"
        aria-label={`Courier name for order ${orderId}`}
        maxLength={60}
        value={courier}
        onChange={(e) => setCourier(e.target.value)}
        disabled={isPending}
      />
      <input
        type="text"
        className="admin-input"
        placeholder="Tracking number"
        aria-label={`Tracking number for order ${orderId}`}
        maxLength={60}
        value={tracking}
        onChange={(e) => setTracking(e.target.value)}
        disabled={isPending}
      />
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <button type="submit" className="admin-btn admin-btn-outline admin-btn-sm" disabled={isPending}>
          {isPending ? "Saving..." : "Save shipment"}
        </button>
        {status && (
          <span role="status" style={{ fontSize: "0.78rem", fontWeight: 600, color: status.ok ? "#15803d" : "#dc2626" }}>
            {status.msg}
          </span>
        )}
      </div>
      <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
        Shown to the customer on the track-order page. Saving here does not send a message.
      </div>
    </form>
  );
}
