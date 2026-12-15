"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Loader2, Plus, Save, Trash2, AlertCircle } from "lucide-react";
import { adminCreateProduct, adminUpdateProduct } from "@/backend/actions/admin/product.actions";
import type { ProductForEdit } from "@/backend/services/catalog-admin.service";
import {
  BADGE_TYPE_OPTIONS,
  CONCERN_OPTIONS,
  SKIN_TYPE_OPTIONS,
} from "@/shared/schemas/product.schema";

type Row = Record<string, string>;

interface FormState {
  id: string;
  name: string;
  categoryId: string;
  subtitle: string;
  concern: string;
  skinType: string;
  volume: string;
  badge: string;
  badgeType: string;
  themeColor: string;
  imageAssetId: string;
  showOnHome: boolean;
  homeOrder: string;
  homeImageAssetId: string;
  singlePrice: string;
  singleMrp: string;
  duoPrice: string;
  duoMrp: string;
  rating: string;
  reviewsCount: string;
  highlights: string[];
  actives: string;
  description: string;
  inci: string;
  howToUse: string[];
  specs: Row[];
  comparison: Row[];
  faqs: Row[];
  initialStock: string;
  lowStockThreshold: string;
}

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));

function toFormState(p?: ProductForEdit): FormState {
  return {
    id: p?.id ?? "",
    name: p?.name ?? "",
    categoryId: p?.categoryId ?? "",
    subtitle: str(p?.subtitle),
    concern: str(p?.concern),
    skinType: str(p?.skinType),
    volume: str(p?.volume),
    badge: str(p?.badge),
    badgeType: str(p?.badgeType),
    themeColor: str(p?.themeColor),
    imageAssetId: str(p?.imageAssetId),
    showOnHome: p?.showOnHome === true,
    homeOrder: str(p?.homeOrder),
    homeImageAssetId: str(p?.homeImageAssetId),
    singlePrice: str(p?.singlePrice || ""),
    singleMrp: str(p?.singleMrp || ""),
    duoPrice: str(p?.duoPrice || ""),
    duoMrp: str(p?.duoMrp || ""),
    rating: str(p?.rating),
    reviewsCount: str(p?.reviewsCount),
    highlights: p?.highlights?.length ? [...p.highlights] : [""],
    actives: str(p?.actives),
    description: str(p?.description),
    inci: str(p?.inci),
    howToUse: p?.howToUse?.length ? [...p.howToUse] : [""],
    specs: p?.specs?.length ? p.specs.map((r) => ({ ...r })) : [{ key: "", value: "" }],
    comparison: p?.comparison?.length
      ? p.comparison.map((r) => ({ ...r }))
      : [{ feature: "", bestie: "", market: "" }],
    faqs: p?.faqs?.length ? p.faqs.map((r) => ({ ...r })) : [{ q: "", a: "" }],
    initialStock: "100",
    lowStockThreshold: str(p?.lowStockThreshold ?? 15),
  };
}

const emptyToUndefined = (v: string) => (v.trim() === "" ? undefined : v);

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

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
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

function TextListEditor({
  values,
  onChange,
  placeholder,
  addLabel,
  disabled,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  addLabel: string;
  disabled?: boolean;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {values.map((v, i) => (
        <div key={i} style={{ display: "flex", gap: "8px" }}>
          <input
            className="admin-input"
            value={v}
            placeholder={placeholder}
            disabled={disabled}
            onChange={(e) => onChange(values.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <button
            type="button"
            className="admin-btn admin-btn-outline admin-btn-sm"
            title="Remove"
            disabled={disabled}
            onClick={() => onChange(values.length > 1 ? values.filter((_, j) => j !== i) : [""])}
          >
            <Trash2 size={12} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="admin-btn admin-btn-outline admin-btn-sm"
        style={{ alignSelf: "flex-start" }}
        disabled={disabled}
        onClick={() => onChange([...values, ""])}
      >
        <Plus size={12} />
        <span>{addLabel}</span>
      </button>
    </div>
  );
}

function RowListEditor({
  rows,
  onChange,
  columns,
  addLabel,
  disabled,
}: {
  rows: Row[];
  onChange: (rows: Row[]) => void;
  columns: { key: string; placeholder: string; multiline?: boolean }[];
  addLabel: string;
  disabled?: boolean;
}) {
  const blank = Object.fromEntries(columns.map((c) => [c.key, ""]));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {rows.map((row, i) => (
        <div key={i} style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
          <div style={{ ...gridStyle(columns.length), flex: 1, gap: "8px" }}>
            {columns.map((c) =>
              c.multiline ? (
                <textarea
                  key={c.key}
                  className="admin-input"
                  style={{ height: "64px", padding: "8px 12px", resize: "vertical", fontFamily: "inherit" }}
                  value={row[c.key] ?? ""}
                  placeholder={c.placeholder}
                  disabled={disabled}
                  onChange={(e) =>
                    onChange(rows.map((r, j) => (j === i ? { ...r, [c.key]: e.target.value } : r)))
                  }
                />
              ) : (
                <input
                  key={c.key}
                  className="admin-input"
                  value={row[c.key] ?? ""}
                  placeholder={c.placeholder}
                  disabled={disabled}
                  onChange={(e) =>
                    onChange(rows.map((r, j) => (j === i ? { ...r, [c.key]: e.target.value } : r)))
                  }
                />
              )
            )}
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-outline admin-btn-sm"
            title="Remove"
            disabled={disabled}
            onClick={() => onChange(rows.length > 1 ? rows.filter((_, j) => j !== i) : [{ ...blank }])}
          >
            <Trash2 size={12} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="admin-btn admin-btn-outline admin-btn-sm"
        style={{ alignSelf: "flex-start" }}
        disabled={disabled}
        onClick={() => onChange([...rows, { ...blank }])}
      >
        <Plus size={12} />
        <span>{addLabel}</span>
      </button>
    </div>
  );
}

export function ProductForm({
  mode,
  product,
  categories,
}: {
  mode: "create" | "edit";
  product?: ProductForEdit;
  categories: { _id: string; name: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => toFormState(product));
  const [imagePreview, setImagePreview] = useState<string | undefined>(product?.imageUrl);
  const [homeImagePreview, setHomeImagePreview] = useState<string | undefined>(product?.homeImageUrl);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const topRef = useRef<HTMLDivElement>(null);
  const busy = isPending || isUploading;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const showError = (message: string) => {
    setError(message);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /** Upload through the catalog's image endpoint; used for both the product and the home slider picture. */
  const uploadImage = async (file: File, onDone: (assetId: string, url: string) => void) => {
    setIsUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("image", file);
      const res = await fetch("/api/admin/products/image", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Image upload failed");
      onDone(json.assetId, json.url);
    } catch (e) {
      showError(e instanceof Error ? e.message : "Image upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const handleImage = (file: File | undefined) => {
    if (!file) return;
    void uploadImage(file, (assetId, url) => {
      set("imageAssetId", assetId);
      setImagePreview(url);
    });
  };

  const handleHomeImage = (file: File | undefined) => {
    if (!file) return;
    void uploadImage(file, (assetId, url) => {
      set("homeImageAssetId", assetId);
      setHomeImagePreview(url);
    });
  };

  const clearHomeImage = () => {
    set("homeImageAssetId", "");
    setHomeImagePreview(undefined);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "create" && !form.imageAssetId) {
      showError("Upload a product image.");
      return;
    }

    const payload = {
      ...form,
      concern: emptyToUndefined(form.concern),
      skinType: emptyToUndefined(form.skinType),
      badgeType: emptyToUndefined(form.badgeType),
      rating: emptyToUndefined(form.rating),
      reviewsCount: emptyToUndefined(form.reviewsCount),
      homeOrder: emptyToUndefined(form.homeOrder),
    } as any;

    startTransition(async () => {
      const res =
        mode === "create"
          ? await adminCreateProduct(payload)
          : await adminUpdateProduct(product!._id, payload);
      if (res.success) {
        router.push("/admin/products");
        router.refresh();
      } else {
        showError(res.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} ref={topRef as any}>
      <div className="admin-page-header">
        <div>
          <Link
            href="/admin/products"
            style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.8rem", color: "#0f766e", marginBottom: "6px" }}
          >
            <ArrowLeft size={14} />
            <span>Back to products</span>
          </Link>
          <h1 className="admin-page-title">{mode === "create" ? "Add New Product" : `Edit ${product?.name}`}</h1>
          <p className="admin-page-subtitle">
            {mode === "create"
              ? "Fill in the product details. It goes live on the storefront as soon as you save."
              : `Product ID: ${product?.id}. Changes go live on the storefront as soon as you save.`}
          </p>
        </div>
        <div className="admin-header-actions">
          <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
            {isPending ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
            <span>{isPending ? "Saving..." : mode === "create" ? "Create Product" : "Save Changes"}</span>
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

      <Section title="Basic details">
        <div style={gridStyle(2)}>
          <Field label="Product name *">
            <input className="admin-input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Vitamin C 15% Brightening Serum" required disabled={busy} />
          </Field>
          <Field
            label="Product ID (SKU) *"
            hint={mode === "create" ? "Lowercase letters, numbers, - and _. Used in orders and stock; it can't be changed later." : "Fixed after creation."}
          >
            <input
              className="admin-input"
              value={form.id}
              onChange={(e) => set("id", e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "-"))}
              placeholder="e.g. vitaminc"
              required
              disabled={busy || mode === "edit"}
            />
          </Field>
          <Field label="Category *" hint="Manage categories under Catalog › Categories.">
            <select className="admin-select" style={{ width: "100%" }} value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} required disabled={busy}>
              <option value="">Choose a category…</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Subtitle / tagline">
            <input className="admin-input" value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} placeholder="e.g. Brightens dull skin in 4 weeks" disabled={busy} />
          </Field>
          <Field label="Primary skin concern">
            <select className="admin-select" style={{ width: "100%" }} value={form.concern} onChange={(e) => set("concern", e.target.value)} disabled={busy}>
              <option value="">None</option>
              {CONCERN_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Target skin type">
            <select className="admin-select" style={{ width: "100%" }} value={form.skinType} onChange={(e) => set("skinType", e.target.value)} disabled={busy}>
              <option value="">None</option>
              {SKIN_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Net volume / weight">
            <input className="admin-input" value={form.volume} onChange={(e) => set("volume", e.target.value)} placeholder="e.g. 30ml" disabled={busy} />
          </Field>
          <Field label="Theme accent color" hint="Optional. A hex color such as #f59e0b.">
            <input className="admin-input" value={form.themeColor} onChange={(e) => set("themeColor", e.target.value)} placeholder="#f59e0b" disabled={busy} />
          </Field>
        </div>
      </Section>

      <Section title={`Product image${mode === "create" ? " *" : ""}`}>
        <div style={{ display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" }}>
          <div
            style={{
              width: "140px",
              height: "140px",
              borderRadius: "10px",
              border: "1px dashed #cbd5e1",
              background: "#f8fafc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {imagePreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imagePreview} alt="Product" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <ImagePlus size={28} color="#94a3b8" />
            )}
          </div>
          <div>
            <label className="admin-btn admin-btn-outline" style={{ cursor: busy ? "not-allowed" : "pointer" }}>
              {isUploading ? <Loader2 size={16} className="spin" /> : <ImagePlus size={16} />}
              <span>{isUploading ? "Uploading..." : imagePreview ? "Replace image" : "Upload image"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                style={{ display: "none" }}
                disabled={busy}
                onChange={(e) => {
                  void handleImage(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <div style={hintStyle}>JPG, PNG, WEBP or AVIF, up to 4 MB. A square image works best.</div>
          </div>
        </div>
      </Section>

      <Section title="Pricing (₹)">
        <div style={gridStyle(4)}>
          <Field label="Single price *">
            <input className="admin-input" type="number" min={1} value={form.singlePrice} onChange={(e) => set("singlePrice", e.target.value)} required disabled={busy} />
          </Field>
          <Field label="Single MRP *">
            <input className="admin-input" type="number" min={1} value={form.singleMrp} onChange={(e) => set("singleMrp", e.target.value)} required disabled={busy} />
          </Field>
          <Field label="Pack of 2 price *">
            <input className="admin-input" type="number" min={1} value={form.duoPrice} onChange={(e) => set("duoPrice", e.target.value)} required disabled={busy} />
          </Field>
          <Field label="Pack of 2 MRP *">
            <input className="admin-input" type="number" min={1} value={form.duoMrp} onChange={(e) => set("duoMrp", e.target.value)} required disabled={busy} />
          </Field>
        </div>
      </Section>

      <Section title="Stock & badge">
        <div style={gridStyle(4)}>
          {mode === "create" ? (
            <Field label="Starting stock *" hint="Units available to sell.">
              <input className="admin-input" type="number" min={0} value={form.initialStock} onChange={(e) => set("initialStock", e.target.value)} required disabled={busy} />
            </Field>
          ) : (
            <Field label="Current stock" hint="Change it under Inventory Levels.">
              <input className="admin-input" value={product?.currentStock ?? "Not tracked"} disabled />
            </Field>
          )}
          <Field label="Low-stock alert at" hint="Warn when stock falls to this.">
            <input className="admin-input" type="number" min={0} value={form.lowStockThreshold} onChange={(e) => set("lowStockThreshold", e.target.value)} disabled={busy} />
          </Field>
          <Field label="Marketing badge">
            <input className="admin-input" value={form.badge} onChange={(e) => set("badge", e.target.value)} placeholder="e.g. NEW LAUNCH" disabled={busy} />
          </Field>
          <Field label="Badge style">
            <select className="admin-select" style={{ width: "100%" }} value={form.badgeType} onChange={(e) => set("badgeType", e.target.value)} disabled={busy}>
              <option value="">Default</option>
              {BADGE_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Customer rating" hint="0 to 5, optional.">
            <input className="admin-input" type="number" min={0} max={5} step={0.1} value={form.rating} onChange={(e) => set("rating", e.target.value)} disabled={busy} />
          </Field>
          <Field label="Reviews count">
            <input className="admin-input" type="number" min={0} value={form.reviewsCount} onChange={(e) => set("reviewsCount", e.target.value)} disabled={busy} />
          </Field>
        </div>
      </Section>

      <Section title="Home page slider">
        <div style={gridStyle(2)}>
          <Field label="Feature on the home page" hint="Featured products rotate in the slider at the top of the home page.">
            <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "0.9rem", cursor: busy ? "not-allowed" : "pointer" }}>
              <input type="checkbox" checked={form.showOnHome} onChange={(e) => set("showOnHome", e.target.checked)} disabled={busy} />
              <span>Show this product in the home slider</span>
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
                    handleHomeImage(e.target.files?.[0]);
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
              Optional wide picture (about 3:2) shown only in the home slider, never on the product page. Without one, the product image is used.
            </div>
          </div>
        </div>
      </Section>

      <Section title="Description & actives">
        <Field label="Description">
          <textarea className="admin-input" style={{ height: "110px", padding: "8px 12px", resize: "vertical", fontFamily: "inherit" }} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="How it works and what it does for the skin..." disabled={busy} />
        </Field>
        <Field label="Key actives">
          <input className="admin-input" value={form.actives} onChange={(e) => set("actives", e.target.value)} placeholder="e.g. 15% Ethyl Ascorbic Acid, Ferulic Acid, Vitamin E" disabled={busy} />
        </Field>
        <Field label="Highlights" hint="Short benefit points shown on the product page.">
          <TextListEditor values={form.highlights} onChange={(v) => set("highlights", v)} placeholder="e.g. Fades dark spots in 4 weeks" addLabel="Add highlight" disabled={busy} />
        </Field>
        <Field label="Full ingredients (INCI)">
          <textarea className="admin-input" style={{ height: "80px", padding: "8px 12px", resize: "vertical", fontFamily: "inherit" }} value={form.inci} onChange={(e) => set("inci", e.target.value)} placeholder="Aqua, Glycerin, ..." disabled={busy} />
        </Field>
      </Section>

      <Section title="How to use">
        <TextListEditor values={form.howToUse} onChange={(v) => set("howToUse", v)} placeholder="e.g. Apply 3-4 drops on clean, dry skin" addLabel="Add step" disabled={busy} />
      </Section>

      <Section title="Specifications">
        <RowListEditor
          rows={form.specs}
          onChange={(v) => set("specs", v)}
          columns={[
            { key: "key", placeholder: "e.g. pH" },
            { key: "value", placeholder: "e.g. 5.5" },
          ]}
          addLabel="Add specification"
          disabled={busy}
        />
      </Section>

      <Section title="Comparison table">
        <RowListEditor
          rows={form.comparison}
          onChange={(v) => set("comparison", v)}
          columns={[
            { key: "feature", placeholder: "Feature, e.g. White cast" },
            { key: "bestie", placeholder: "Bestie Cares" },
            { key: "market", placeholder: "Typical market product" },
          ]}
          addLabel="Add comparison row"
          disabled={busy}
        />
      </Section>

      <Section title="FAQs">
        <RowListEditor
          rows={form.faqs}
          onChange={(v) => set("faqs", v)}
          columns={[
            { key: "q", placeholder: "Question" },
            { key: "a", placeholder: "Answer", multiline: true },
          ]}
          addLabel="Add FAQ"
          disabled={busy}
        />
      </Section>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginBottom: "40px" }}>
        <Link href="/admin/products" className="admin-btn admin-btn-outline">Cancel</Link>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
          <Save size={16} />
          <span>{isPending ? "Saving..." : mode === "create" ? "Create Product" : "Save Changes"}</span>
        </button>
      </div>
    </form>
  );
}
