"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  adminCreateKit,
  adminUpdateKit,
  type KitForEdit,
  type KitProductOption,
} from "@/backend/actions/admin/kit.actions";
import { kitSavingsLabel } from "@/shared/schemas/kit.schema";

interface FormState {
  id: string;
  title: string;
  subtitle: string;
  itemIds: string[];
  price: string;
  mrp: string;
  freebie: string;
  badge: string;
  showOnHome: boolean;
  homeOrder: string;
  homeImageAssetId: string;
}

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const emptyToUndefined = (v: string) => (v.trim() === "" ? undefined : v);

function toFormState(k?: KitForEdit): FormState {
  return {
    id: k?.id ?? "",
    title: k?.title ?? "",
    subtitle: str(k?.subtitle),
    itemIds: k?.itemIds ? [...k.itemIds] : [],
    price: str(k?.price || ""),
    mrp: str(k?.mrp || ""),
    freebie: str(k?.freebie),
    badge: str(k?.badge),
    showOnHome: k?.showOnHome === true,
    homeOrder: str(k?.homeOrder),
    homeImageAssetId: str(k?.homeImageAssetId),
  };
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.8rem",
  fontWeight: 600,
  marginBottom: "4px",
  color: "#0f172a",
};
const hintStyle: React.CSSProperties = { fontSize: "0.72rem", color: "#64748b", marginTop: "4px" };
const gridStyle = (cols: number): React.CSSProperties => ({
  display: "grid",
  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
  gap: "16px",
});

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {children}
      {hint && <div style={hintStyle}>{hint}</div>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="admin-card" style={{ marginBottom: "20px" }}>
      <div className="admin-card-header">
        <div className="admin-card-title">{title}</div>
      </div>
      <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {children}
      </div>
    </div>
  );
}

export function KitForm({
  mode,
  kit,
  products,
}: {
  mode: "create" | "edit";
  kit?: KitForEdit;
  products: KitProductOption[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => toFormState(kit));
  const [pickerValue, setPickerValue] = useState("");
  const [homeImagePreview, setHomeImagePreview] = useState<string | undefined>(kit?.homeImageUrl);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const topRef = useRef<HTMLFormElement>(null);
  const busy = isPending || isUploading;

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const chosen = form.itemIds.map((id) => productById.get(id)).filter((p): p is KitProductOption => Boolean(p));
  const available = products.filter((p) => !form.itemIds.includes(p.id));

  const itemsTotalPrice = chosen.reduce((sum, p) => sum + (p.singlePrice || 0), 0);
  const itemsTotalMrp = chosen.reduce((sum, p) => sum + (p.singleMrp || 0), 0);
  const priceNum = Number(form.price) || 0;
  const mrpNum = Number(form.mrp) || 0;
  const savings = kitSavingsLabel(priceNum, mrpNum);
  const itemNames = chosen.map((p) => p.name).join(" + ");

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const showError = (message: string) => {
    setError(message);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const addProduct = (id: string) => {
    if (!id || form.itemIds.includes(id)) return;
    set("itemIds", [...form.itemIds, id]);
    setPickerValue("");
  };
  const removeProduct = (id: string) => set("itemIds", form.itemIds.filter((x) => x !== id));
  const moveProduct = (index: number, dir: -1 | 1) => {
    const next = [...form.itemIds];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    set("itemIds", next);
  };

  /** Fill the kit price and MRP from the chosen products' single prices. */
  const useItemTotals = () => {
    if (chosen.length === 0) return;
    setForm((f) => ({ ...f, price: String(itemsTotalPrice), mrp: String(itemsTotalMrp) }));
  };

  /** Upload through the catalog's image endpoint, the same one product pictures use. */
  const handleHomeImage = async (file: File | undefined) => {
    if (!file) return;
    setIsUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("image", file);
      const res = await fetch("/api/admin/products/image", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Image upload failed");
      set("homeImageAssetId", json.assetId);
      setHomeImagePreview(json.url);
    } catch (e) {
      showError(e instanceof Error ? e.message : "Image upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const clearHomeImage = () => {
    set("homeImageAssetId", "");
    setHomeImagePreview(undefined);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.itemIds.length < 2) {
      showError("Pick at least 2 products for the kit.");
      return;
    }

    const payload = {
      ...form,
      subtitle: emptyToUndefined(form.subtitle),
      freebie: emptyToUndefined(form.freebie),
      badge: emptyToUndefined(form.badge),
      homeOrder: emptyToUndefined(form.homeOrder),
      homeImageAssetId: emptyToUndefined(form.homeImageAssetId),
    };

    startTransition(async () => {
      const res =
        mode === "create" ? await adminCreateKit(payload) : await adminUpdateKit(kit!._id, payload);
      if (res.success) {
        router.push("/admin/kits");
        router.refresh();
      } else {
        showError(res.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} ref={topRef}>
      <div className="admin-page-header">
        <div>
          <Link
            href="/admin/kits"
            style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.8rem", color: "#0f766e", marginBottom: "6px" }}
          >
            <ArrowLeft size={14} />
            <span>Back to kits</span>
          </Link>
          <h1 className="admin-page-title">{mode === "create" ? "Add New Kit" : `Edit ${kit?.title}`}</h1>
          <p className="admin-page-subtitle">
            {mode === "create"
              ? "Group products into a routine kit. It goes live in the Routine Kits section as soon as you save."
              : `Kit ID: ${kit?.id}. Changes go live on the storefront as soon as you save.`}
          </p>
        </div>
        <div className="admin-header-actions">
          <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
            {isPending ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
            <span>{isPending ? "Saving..." : mode === "create" ? "Create Kit" : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            display: "flex",
            gap: "8px",
            alignItems: "flex-start",
            padding: "12px 16px",
            marginBottom: "20px",
            borderRadius: "8px",
            border: "1px solid #fecaca",
            background: "#fef2f2",
            color: "#991b1b",
            fontSize: "0.85rem",
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
          <span>{error}</span>
        </div>
      )}

      <Section title="Kit details">
        <div style={gridStyle(2)}>
          <Field label="Kit title *">
            <input className="admin-input" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Glow & Brighten Routine" required disabled={busy} />
          </Field>
          <Field
            label="Kit ID *"
            hint={mode === "create" ? "Lowercase letters, numbers, - and _. Used in the cart and orders; it can't be changed later." : "Fixed after creation."}
          >
            <input
              className="admin-input"
              value={form.id}
              onChange={(e) => set("id", e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "-"))}
              placeholder="e.g. kit-glow-brighten"
              required
              disabled={busy || mode === "edit"}
            />
          </Field>
          <Field label="Subtitle / routine purpose">
            <input className="admin-input" value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} placeholder="e.g. Dull skin, dark spots and uneven tone" disabled={busy} />
          </Field>
          <Field label="Highlight badge">
            <input className="admin-input" value={form.badge} onChange={(e) => set("badge", e.target.value)} placeholder="e.g. MOST POPULAR" disabled={busy} />
          </Field>
          <Field label="Free gift" hint="Shown on the kit card when filled in.">
            <input className="admin-input" value={form.freebie} onChange={(e) => set("freebie", e.target.value)} placeholder="e.g. FREE Velvet Cosmetic Pouch" disabled={busy} />
          </Field>
        </div>
      </Section>

      <Section title="Products in the kit *">
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <select
            className="admin-select"
            style={{ flex: 1, minWidth: "260px" }}
            value={pickerValue}
            onChange={(e) => setPickerValue(e.target.value)}
            disabled={busy || available.length === 0}
          >
            <option value="">{available.length === 0 ? "Every product is already in the kit" : "Choose a product to add…"}</option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — ₹{p.singlePrice} ({p.categoryName})
              </option>
            ))}
          </select>
          <button type="button" className="admin-btn admin-btn-outline" onClick={() => addProduct(pickerValue)} disabled={busy || !pickerValue}>
            <Plus size={16} />
            <span>Add to kit</span>
          </button>
        </div>

        {chosen.length === 0 ? (
          <div style={{ ...hintStyle, padding: "14px", border: "1px dashed #cbd5e1", borderRadius: "8px", textAlign: "center" }}>
            No products yet. Add at least 2 products; the order here is the order shown on the kit card.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {chosen.map((p, i) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "8px 12px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  background: "#f8fafc",
                }}
              >
                <span style={{ width: "22px", fontSize: "0.75rem", fontWeight: 700, color: "#64748b" }}>{i + 1}.</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt={p.name} style={{ width: "40px", height: "40px", borderRadius: "6px", objectFit: "cover", border: "1px solid #e2e8f0" }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: "#0f172a", fontSize: "0.85rem" }}>{p.name}</div>
                  <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                    SKU: {p.id} • ₹{p.singlePrice} <span style={{ textDecoration: "line-through" }}>₹{p.singleMrp}</span>
                  </div>
                </div>
                <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" title="Move up" onClick={() => moveProduct(i, -1)} disabled={busy || i === 0}>
                  <ArrowUp size={12} />
                </button>
                <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" title="Move down" onClick={() => moveProduct(i, 1)} disabled={busy || i === chosen.length - 1}>
                  <ArrowDown size={12} />
                </button>
                <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" title="Remove" onClick={() => removeProduct(p.id)} disabled={busy}>
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {chosen.length > 0 && (
          <div style={hintStyle}>
            Shown on the kit card as: <strong style={{ color: "#0f172a" }}>{itemNames}</strong>
          </div>
        )}
      </Section>

      <Section title="Pricing (₹)">
        <div style={gridStyle(3)}>
          <Field label="Kit price *" hint="What the customer pays for the whole kit.">
            <input className="admin-input" type="number" min={1} value={form.price} onChange={(e) => set("price", e.target.value)} required disabled={busy} />
          </Field>
          <Field label="Kit MRP *" hint="Shown struck through next to the price.">
            <input className="admin-input" type="number" min={1} value={form.mrp} onChange={(e) => set("mrp", e.target.value)} required disabled={busy} />
          </Field>
          <Field label="Savings label" hint="Worked out from the price and MRP.">
            <input className="admin-input" value={savings ?? "No discount"} disabled />
          </Field>
        </div>
        {chosen.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <span style={hintStyle}>
              Products bought separately: ₹{itemsTotalPrice} (MRP ₹{itemsTotalMrp}).
            </span>
            <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={useItemTotals} disabled={busy}>
              Use these totals
            </button>
          </div>
        )}
      </Section>

      <Section title="Home page slider">
        <div style={gridStyle(2)}>
          <Field label="Feature on the home page" hint="Featured kits rotate in the slider at the top of the home page, next to featured products.">
            <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "0.9rem", cursor: busy ? "not-allowed" : "pointer" }}>
              <input type="checkbox" checked={form.showOnHome} onChange={(e) => set("showOnHome", e.target.checked)} disabled={busy} />
              <span>Show this kit in the home slider</span>
            </label>
          </Field>
          <Field label="Slider position" hint="Lower numbers come first. Leave empty to go last.">
            <input className="admin-input" type="number" min={0} value={form.homeOrder} onChange={(e) => set("homeOrder", e.target.value)} placeholder="e.g. 1" disabled={busy || !form.showOnHome} />
          </Field>
        </div>
        <div style={{ display: "flex", gap: "20px", alignItems: "center", opacity: form.showOnHome ? 1 : 0.55 }}>
          <div
            style={{
              width: "220px",
              height: "124px",
              borderRadius: "10px",
              border: "1px dashed #cbd5e1",
              background: "#f8fafc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            {homeImagePreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={homeImagePreview} alt="Home slider" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <ImagePlus size={28} color="#94a3b8" />
            )}
          </div>
          <div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <label className="admin-btn admin-btn-outline" style={{ cursor: busy ? "not-allowed" : "pointer" }}>
                {isUploading ? <Loader2 size={16} className="spin" /> : <ImagePlus size={16} />}
                <span>{isUploading ? "Uploading..." : homeImagePreview ? "Replace slider image" : "Upload slider image"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  style={{ display: "none" }}
                  disabled={busy || !form.showOnHome}
                  onChange={(e) => {
                    void handleHomeImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              {homeImagePreview && (
                <button type="button" className="admin-btn admin-btn-outline" onClick={clearHomeImage} disabled={busy}>
                  <Trash2 size={16} />
                  <span>Remove</span>
                </button>
              )}
            </div>
            <div style={hintStyle}>
              Optional wide picture (about 3:2) shown only in the home slider, never on the kit card. Without one, the first product's image is used.
            </div>
          </div>
        </div>
      </Section>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginBottom: "40px" }}>
        <Link href="/admin/kits" className="admin-btn admin-btn-outline">Cancel</Link>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
          <Save size={16} />
          <span>{isPending ? "Saving..." : mode === "create" ? "Create Kit" : "Save Changes"}</span>
        </button>
      </div>
    </form>
  );
}
