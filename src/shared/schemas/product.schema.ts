import { z } from "zod";

/** Option lists, mirrored from the Sanity product schema. */
export const CONCERN_OPTIONS = [
  { value: "sun", label: "Sun Protection (UV)" },
  { value: "pigmentation", label: "Pigmentation & Dark Spots" },
  { value: "dullness", label: "Dullness & Glow" },
  { value: "aging", label: "Aging & Fine Lines" },
  { value: "acne", label: "Acne & Texture" },
  { value: "hairfall", label: "Hair Fall & Scalp" },
  { value: "dryness", label: "Dryness & Barrier" },
  { value: "dandruff", label: "Dandruff & Scalp" },
  { value: "frizz", label: "Frizz & Dry Hair" },
] as const;

export const SKIN_TYPE_OPTIONS = [
  { value: "all", label: "All Skin Types" },
  { value: "oily", label: "Oily & Acne Prone" },
  { value: "dry", label: "Dry & Dehydrated" },
  { value: "sensitive", label: "Sensitive" },
] as const;

export const BADGE_TYPE_OPTIONS = [
  { value: "badge-gold", label: "Gold (Luxury / Bestseller)" },
  { value: "badge-glow", label: "Glow Blue (Salon / Gloss / Hydro)" },
  { value: "badge-wine", label: "Wine / Rose (Berry / Treatment)" },
  { value: "badge-new", label: "Teal (Clean / Clinical / New)" },
  { value: "badge-derma", label: "Derma Black & Gold" },
  { value: "badge-save", label: "Red Sale (Save / Offer)" },
] as const;

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

const price = (label: string) =>
  z.coerce
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number of rupees`)
    .positive(`${label} must be greater than 0`);

const textList = z
  .array(z.string().trim())
  .default([])
  .transform((items) => items.filter(Boolean));

export const productInputSchema = z
  .object({
    /** SKU / product ID, used in URLs, orders and inventory. Fixed once created. */
    id: z
      .string()
      .trim()
      .toLowerCase()
      .min(2, "Product ID (SKU) must be at least 2 characters")
      .max(60, "Product ID (SKU) must be at most 60 characters")
      .regex(/^[a-z0-9][a-z0-9_-]*$/, "Product ID (SKU) may only use letters, numbers, - and _"),
    name: z.string().trim().min(2, "Product name is required"),
    categoryId: z.string().min(1, "Choose a category"),
    subtitle: optionalText,
    concern: z.enum(CONCERN_OPTIONS.map((o) => o.value) as [string, ...string[]]).optional(),
    skinType: z.enum(SKIN_TYPE_OPTIONS.map((o) => o.value) as [string, ...string[]]).optional(),
    volume: optionalText,
    badge: optionalText,
    badgeType: z.enum(BADGE_TYPE_OPTIONS.map((o) => o.value) as [string, ...string[]]).optional(),
    themeColor: optionalText,

    /** Sanity image asset id from the upload endpoint, e.g. image-abc-800x800-jpg */
    imageAssetId: optionalText,

    /** Home page slider: feature it, where it sits, and a picture used only there. */
    showOnHome: z.boolean().default(false),
    homeOrder: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.coerce.number().int().min(0).optional()
    ),
    homeImageAssetId: optionalText,

    singlePrice: price("Single price"),
    singleMrp: price("Single MRP"),
    duoPrice: price("Pack of 2 price"),
    duoMrp: price("Pack of 2 MRP"),

    rating: z.coerce.number().min(0).max(5).optional(),
    reviewsCount: z.coerce.number().int().min(0).optional(),

    highlights: textList,
    actives: optionalText,
    description: optionalText,
    inci: optionalText,
    howToUse: textList,
    specs: z
      .array(z.object({ key: z.string().trim(), value: z.string().trim() }))
      .default([])
      .transform((rows) => rows.filter((r) => r.key && r.value)),
    comparison: z
      .array(z.object({ feature: z.string().trim(), bestie: z.string().trim(), market: z.string().trim() }))
      .default([])
      .transform((rows) => rows.filter((r) => r.feature && (r.bestie || r.market))),
    faqs: z
      .array(z.object({ q: z.string().trim(), a: z.string().trim() }))
      .default([])
      .transform((rows) => rows.filter((r) => r.q && r.a)),

    /** Starting stock: used when the product is created. */
    initialStock: z.coerce.number().int().min(0, "Stock cannot be negative").default(0),
    lowStockThreshold: z.coerce.number().int().min(0).default(15),
  })
  .superRefine((p, ctx) => {
    if (p.singleMrp < p.singlePrice) {
      ctx.addIssue({ code: "custom", path: ["singleMrp"], message: "Single MRP must be at least the single price" });
    }
    if (p.duoMrp < p.duoPrice) {
      ctx.addIssue({ code: "custom", path: ["duoMrp"], message: "Pack of 2 MRP must be at least the pack of 2 price" });
    }
  });

export type ProductInput = z.input<typeof productInputSchema>;
export type ProductData = z.output<typeof productInputSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(60),
  description: z.string().trim().max(500).optional().default(""),
});
