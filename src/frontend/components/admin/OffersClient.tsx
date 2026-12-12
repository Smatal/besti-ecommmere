"use client";

import { useEffect, useState, useTransition } from "react";
import { Zap, Plus, Trash2, X, Store, Package, Search, Check } from "lucide-react";
import { adminCreateOffer, adminDeleteOffer, adminToggleOffer } from "@/backend/actions/admin/offer.actions";
import type { CouponScopeOptions } from "./CouponsClient";

interface OfferItem {
  id: string;
  name: string;
  discountPercent: number | null;
  flatDiscount: number | null;
  appliesTo: string[];
  isActive: boolean;
  startsAt: Date | string | null;
  endsAt: Date | string | null;
}

const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function priceAfter(price: number, percent: number | null, flat: number | null) {
  const off = percent ? Math.round((price * percent) / 100) : flat || 0;
  return Math.max(1, price - off);
}

function statusOf(o: OfferItem): { text: string; cls: string } {
  const now = Date.now();
  if (!o.isActive) return { text: "Paused", cls: "admin-badge-slate" };
  if (o.endsAt && new Date(o.endsAt).getTime() <= now) return { text: "Ended", cls: "admin-badge-slate" };
  if (o.startsAt && new Date(o.startsAt).getTime() > now) return { text: `Starts ${fmtDate(o.startsAt)}`, cls: "admin-badge-warning" };
  return { text: "Live in store", cls: "admin-badge-success" };
}

export function OffersClient({ offers, scopeOptions }: { offers: OfferItem[]; scopeOptions: CouponScopeOptions }) {
  const names = new Map([...scopeOptions.products, ...scopeOptions.kits].map((o) => [o.id, o.name] as const));
  const [list, setList] = useState(offers);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleToggle = (o: OfferItem) =>
    startTransition(async () => {
      const res = await adminToggleOffer(o.id, !o.isActive);
      if (res.success && res.offer) {
        setList((prev) => prev.map((x) => (x.id === o.id ? { ...x, isActive: res.offer!.isActive } : x)));
      } else alert(res.error || "Failed to update offer");
    });

  const handleDelete = (o: OfferItem) => {
    if (!confirm(`Delete the offer "${o.name}"? Prices go back to normal.`)) return;
    startTransition(async () => {
      const res = await adminDeleteOffer(o.id);
      if (res.success) setList((prev) => prev.filter((x) => x.id !== o.id));
      else alert(res.error || "Failed to delete offer");
    });
  };

  return (
    <div style={{ marginBottom: "32px" }}>
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title" style={{ fontSize: "1.15rem" }}>Automatic offers (no code)</h2>
          <p className="admin-page-subtitle">
            The discount comes off the price in the store straight away. Make one offer per discount, so each product
            can have its own.
          </p>
        </div>
        <button type="button" onClick={() => setIsModalOpen(true)} className="admin-btn admin-btn-primary">
          <Plus size={16} />
          <span>Create Offer</span>
        </button>
      </div>

      <div className="admin-card">
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Offer</th>
                <th>Discount</th>
                <th>Applies To</th>
                <th>Runs</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "32px", color: "#64748b" }}>
                    No offers yet. Click &quot;Create Offer&quot; to put products on sale without a code.
                  </td>
                </tr>
              ) : (
                list.map((o) => {
                  const st = statusOf(o);
                  return (
                    <tr key={o.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <Zap size={16} color="#b45309" />
                          <span style={{ fontWeight: 800 }}>{o.name}</span>
                        </div>
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {o.discountPercent ? `${o.discountPercent}% OFF` : `₹${o.flatDiscount} OFF each`}
                      </td>
                      <td style={{ maxWidth: "280px" }}>
                        {o.appliesTo.length > 0 ? (
                          <div className="coupon-scope-pills">
                            {o.appliesTo.map((id) => {
                              const name = names.get(id);
                              return (
                                <span key={id} className={`coupon-scope-pill${name ? "" : " is-removed"}`}>
                                  {name ?? `${id} (removed)`}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="admin-badge admin-badge-slate">Every product &amp; kit</span>
                        )}
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "#64748b" }}>
                        {o.startsAt ? fmtDate(o.startsAt) : "Now"} – {o.endsAt ? fmtDate(o.endsAt) : "until paused"}
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleToggle(o)}
                          disabled={isPending}
                          className={`admin-badge ${st.cls}`}
                          style={{ cursor: "pointer", border: "none" }}
                          title={o.isActive ? "Click to pause" : "Click to turn on"}
                        >
                          {st.text} · {o.isActive ? "Pause" : "Turn on"}
                        </button>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          onClick={() => handleDelete(o)}
                          disabled={isPending}
                          aria-label={`Delete ${o.name}`}
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <OfferFormModal
        scopeOptions={scopeOptions}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => window.location.reload()}
      />
    </div>
  );
}

function OfferFormModal({
  isOpen,
  onClose,
  onSuccess,
  scopeOptions,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  scopeOptions: CouponScopeOptions;
}) {
  const [name, setName] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "flat">("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [scope, setScope] = useState<"all" | "items">("items");
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !isPending && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, isPending, onClose]);

  if (!isOpen) return null;

  const val = Number(discountValue) || 0;
  const percent = discountType === "percent" ? val : null;
  const flat = discountType === "flat" ? val : null;
  const allItems = [...scopeOptions.products, ...scopeOptions.kits];
  const previewItems = scope === "all" ? allItems : allItems.filter((o) => selected.includes(o.id));
  const toggle = (id: string) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (scope === "items" && selected.length === 0) {
      alert("Pick at least one product or kit, or choose Every product.");
      return;
    }
    startTransition(async () => {
      const res = await adminCreateOffer({
        name,
        discountPercent: percent,
        flatDiscount: flat,
        appliesTo: scope === "items" ? selected : [],
        // Dates are whole days in the shop's time: from the start of the first day to the end of the last.
        startsAt: startsAt ? new Date(`${startsAt}T00:00:00+05:30`).toISOString() : null,
        endsAt: endsAt ? new Date(`${endsAt}T23:59:59+05:30`).toISOString() : null,
      });
      if (res.success) {
        onSuccess();
        onClose();
      } else alert(res.error || "Failed to create offer");
    });
  };

  const label = { display: "block", fontSize: "0.8rem", fontWeight: 600, marginBottom: "4px" } as const;

  return (
    <div className="admin-modal-overlay" onClick={(e) => !isPending && e.target === e.currentTarget && onClose()}>
      <div className="admin-modal-content">
        <div className="admin-modal-header">
          <div className="admin-modal-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Zap size={18} color="#b45309" />
            <span>Create Automatic Offer</span>
          </div>
          <button type="button" onClick={onClose} style={{ cursor: "pointer", color: "#64748b" }} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-modal-body">
            <div>
              <label style={label}>Offer name* (customers see this)</label>
              <input
                className="admin-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Diwali Sale"
                maxLength={40}
                required
                disabled={isPending}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={label}>Discount type</label>
                <select
                  className="admin-select"
                  style={{ width: "100%" }}
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as "percent" | "flat")}
                  disabled={isPending}
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat amount (₹ off each)</option>
                </select>
              </div>
              <div>
                <label style={label}>Value* ({discountType === "percent" ? "% off" : "₹ off"})</label>
                <input
                  type="number"
                  className="admin-input"
                  min={1}
                  max={discountType === "percent" ? 90 : undefined}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder={discountType === "percent" ? "20" : "50"}
                  required
                  disabled={isPending}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={label}>Starts</label>
                <input type="date" className="admin-input" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} disabled={isPending} />
                <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: 4 }}>Empty = right now</div>
              </div>
              <div>
                <label style={label}>Ends (last day)</label>
                <input type="date" className="admin-input" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} disabled={isPending} />
                <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: 4 }}>Empty = until you pause it</div>
              </div>
            </div>

            <div>
              <label style={{ ...label, marginBottom: "6px" }}>Applies to</label>
              <div className="coupon-scope-toggle" role="radiogroup" aria-label="Applies to">
                {([
                  { value: "items", icon: <Package size={16} />, title: "Selected items", hint: "Only chosen products or kits" },
                  { value: "all", icon: <Store size={16} />, title: "Every product", hint: "A store-wide sale" },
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
                      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products or kits" disabled={isPending} />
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
                </div>
              )}
            </div>

            {val > 0 && previewItems.length > 0 && (
              <div className="offer-preview">
                <div className="offer-preview-title">New prices in the store</div>
                <ul>
                  {previewItems.slice(0, 8).map((o) =>
                    o.price ? (
                      <li key={o.id}>
                        <span>{o.name}</span>
                        <span>
                          <s>₹{o.price}</s> <strong>₹{priceAfter(o.price, percent, flat)}</strong>
                        </span>
                      </li>
                    ) : null
                  )}
                </ul>
                {previewItems.length > 8 && <div className="offer-preview-more">+ {previewItems.length - 8} more</div>}
                <p className="coupon-items-note">
                  Pack of 2 gets the same discount. If two offers cover one item, the customer gets the bigger one. A
                  coupon code can still be used on top.
                </p>
              </div>
            )}
          </div>

          <div className="admin-modal-footer">
            <button type="button" className="admin-btn admin-btn-outline" onClick={onClose} disabled={isPending}>
              Cancel
            </button>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={isPending}>
              {isPending ? "Saving..." : "Start Offer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
