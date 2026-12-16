import { z } from "zod";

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

/** A routine kit (bundle) as the admin form submits it. Savings and item summary are derived on save. */
export const kitInputSchema = z
  .object({
    /** Kit ID, used in the cart and orders. Fixed once created. */
    id: z
      .string()
      .trim()
      .toLowerCase()
      .min(2, "Kit ID must be at least 2 characters")
      .max(60, "Kit ID must be at most 60 characters")
      .regex(/^[a-z0-9][a-z0-9_-]*$/, "Kit ID may only use letters, numbers, - and _"),
    title: z.string().trim().min(2, "Kit title is required"),
    subtitle: optionalText,
    /** Product IDs (SKUs) in the kit, in display order. */
    itemIds: z
      .array(z.string().trim())
      .transform((ids) => Array.from(new Set(ids.filter(Boolean))))
      .refine((ids) => ids.length >= 2, "Pick at least 2 products for the kit"),
    price: price("Kit price"),
    mrp: price("Kit MRP"),
    freebie: optionalText,
    badge: optionalText,

    /** Home page slider: feature it, where it sits, and a picture used only there. */
    showOnHome: z.boolean().default(false),
    homeOrder: z.preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.coerce.number().int().min(0).optional()
    ),
    homeImageAssetId: optionalText,
  })
  .superRefine((k, ctx) => {
    if (k.mrp < k.price) {
      ctx.addIssue({ code: "custom", path: ["mrp"], message: "Kit MRP must be at least the kit price" });
    }
  });

export type KitInput = z.input<typeof kitInputSchema>;
export type KitData = z.output<typeof kitInputSchema>;

/** "32% OFF" style label the storefront shows on the kit card. */
export function kitSavingsLabel(price: number, mrp: number): string | undefined {
  if (!mrp || mrp <= price) return undefined;
  const pct = Math.round(((mrp - price) / mrp) * 100);
  return pct > 0 ? `${pct}% OFF` : undefined;
}
