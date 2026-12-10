"use client";

import { useState, useEffect, useTransition } from "react";
import { adminCreateCoupon } from "@/backend/actions/admin/coupon.actions";
import { X, Tag } from "lucide-react";
import type { CouponScopeOptions } from "./CouponsClient";

interface CouponFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  scopeOptions: CouponScopeOptions;
}

export function CouponFormModal({ isOpen, onClose, onSuccess, scopeOptions }: CouponFormModalProps) {
  const [scope, setScope] = useState<"order" | "items">("order");
  const [selected, setSelected] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "flat">("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderValue, setMinOrderValue] = useState("0");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isPending, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (scope === "items" && selected.length === 0) {
      alert("Pick at least one product or kit, or choose Whole order.");
      return;
    }
    startTransition(async () => {
      const val = Number(discountValue);
      const res = await adminCreateCoupon({
        code: code.trim().toUpperCase(),
        discountPercent: discountType === "percent" ? val : null,
        flatDiscount: discountType === "flat" ? val : null,
        minOrderValue: Number(minOrderValue) || 0,
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        maxUses: maxUses ? Number(maxUses) : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        appliesTo: scope === "items" ? selected : [],
      });

      if (res.success) {
        onSuccess?.();
        onClose();
      } else {
        alert(res.error || "Failed to create coupon");
      }
    });
  };

  return (
    <div
      className="admin-modal-overlay"
      onClick={(e) => {
        if (!isPending && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="admin-modal-content">
        <div className="admin-modal-header">
          <div className="admin-modal-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Tag size={18} color="#0f766e" />
            <span>Create Promotional Coupon</span>
          </div>
          <button type="button" onClick={onClose} style={{ cursor: "pointer", color: "#64748b" }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-modal-body">
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "4px" }}>
                Coupon Code* (e.g. CLINICAL20)
              </label>
              <input
                type="text"
                className="admin-input"
                style={{ textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="PROMOCODE"
                required
                disabled={isPending}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "4px" }}>
                  Discount Type
                </label>
                <select
                  className="admin-select"
                  style={{ width: "100%" }}
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as any)}
                  disabled={isPending}
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "4px" }}>
                  Value* ({discountType === "percent" ? "% off" : "₹ off"})
                </label>
                <input
                  type="number"
                  className="admin-input"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder={discountType === "percent" ? "20" : "150"}
                  required
                  disabled={isPending}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "4px" }}>
                  Min Order Value (₹)
                </label>
                <input
                  type="number"
                  className="admin-input"
                  value={minOrderValue}
                  onChange={(e) => setMinOrderValue(e.target.value)}
                  placeholder="0"
                  disabled={isPending}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "4px" }}>
                  Max Discount Cap (₹)
                </label>
                <input
                  type="number"
                  className="admin-input"
                  value={maxDiscount}
                  onChange={(e) => setMaxDiscount(e.target.value)}
                  placeholder="Optional limit"
                  disabled={isPending}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "4px" }}>
                  Max Redemptions
                </label>
                <input
                  type="number"
                  className="admin-input"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  placeholder="Unlimited if empty"
                  disabled={isPending}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "4px" }}>
                  Expiration Date
                </label>
                <input
                  type="date"
                  className="admin-input"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  disabled={isPending}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "4px" }}>
                Applies To
              </label>
              <select
                className="admin-select"
                style={{ width: "100%" }}
                value={scope}
                onChange={(e) => setScope(e.target.value as "order" | "items")}
                disabled={isPending}
              >
                <option value="order">Whole order</option>
                <option value="items">Only selected products / kits</option>
              </select>
              {scope === "items" && (
                <div
                  style={{
                    marginTop: "8px",
                    maxHeight: "220px",
                    overflowY: "auto",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "8px 10px",
                  }}
                >
                  {[
                    { title: "Products", items: scopeOptions.products },
                    { title: "Kits", items: scopeOptions.kits },
                  ].map((group) => (
                    <div key={group.title} style={{ marginBottom: "6px" }}>
                      <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", margin: "4px 0" }}>
                        {group.title}
                      </div>
                      {group.items.map((o) => (
                        <label
                          key={o.id}
                          style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", padding: "3px 0", cursor: "pointer" }}
                        >
                          <input
                            type="checkbox"
                            checked={selected.includes(o.id)}
                            onChange={(e) =>
                              setSelected((prev) =>
                                e.target.checked ? [...prev, o.id] : prev.filter((id) => id !== o.id)
                              )
                            }
                            disabled={isPending}
                          />
                          {o.name}
                        </label>
                      ))}
                    </div>
                  ))}
                  <p style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "4px" }}>
                    The discount is worked out only on these items, and the offer is shown on them in the store.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="admin-btn admin-btn-outline"
              onClick={onClose}
              disabled={isPending}
            >
              Cancel
            </button>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={isPending}>
              {isPending ? "Creating..." : "Save Coupon"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

