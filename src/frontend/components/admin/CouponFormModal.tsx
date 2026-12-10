"use client";

import { useState, useEffect, useTransition } from "react";
import { adminCreateCoupon } from "@/backend/actions/admin/coupon.actions";
import { X, Tag, ShoppingCart, Package, Search, Check } from "lucide-react";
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
  const [query, setQuery] = useState("");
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

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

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
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "6px" }}>
                Applies To
              </label>
              <div className="coupon-scope-toggle" role="radiogroup" aria-label="Applies to">
                {([
                  { value: "order", icon: <ShoppingCart size={16} />, title: "Whole order", hint: "Discount on the cart total" },
                  { value: "items", icon: <Package size={16} />, title: "Selected items", hint: "Only chosen products or kits" },
                ] as const).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={scope === opt.value}
                    className={`coupon-scope-option${scope === opt.value ? " is-active" : ""}`}
                    onClick={() => setScope(opt.value)}
                    disabled={isPending}
                  >
                    <span className="coupon-scope-icon">{opt.icon}</span>
                    <span>
                      <span className="coupon-scope-title">{opt.title}</span>
                      <span className="coupon-scope-hint">{opt.hint}</span>
                    </span>
                  </button>
                ))}
              </div>

              {scope === "items" && (
                <div className="coupon-items-panel">
                  <div className="coupon-items-toolbar">
                    <div className="coupon-items-search">
                      <Search size={14} />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search products or kits"
                        disabled={isPending}
                      />
                    </div>
                    <span className="coupon-items-count">{selected.length} selected</span>
                    {selected.length > 0 && (
                      <button type="button" className="coupon-items-clear" onClick={() => setSelected([])} disabled={isPending}>
                        Clear
                      </button>
                    )}
                  </div>

                  {[
                    { title: "Products", items: scopeOptions.products },
                    { title: "Kits", items: scopeOptions.kits },
                  ].map((group) => {
                    const items = group.items.filter((o) => o.name.toLowerCase().includes(query.trim().toLowerCase()));
                    if (items.length === 0) return null;
                    return (
                      <div key={group.title} className="coupon-items-group">
                        <div className="coupon-items-group-title">{group.title}</div>
                        <div className="coupon-items-grid">
                          {items.map((o) => {
                            const on = selected.includes(o.id);
                            return (
                              <button
                                key={o.id}
                                type="button"
                                aria-pressed={on}
                                className={`coupon-item-pill${on ? " is-selected" : ""}`}
                                onClick={() => toggle(o.id)}
                                disabled={isPending}
                              >
                                <span className="coupon-item-check">{on && <Check size={12} strokeWidth={3} />}</span>
                                {o.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  <p className="coupon-items-note">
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

