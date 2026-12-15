import { randomUUID } from "crypto";
import { client, writeClient } from "@/backend/sanity/lib/client";
import { prisma } from "@/backend/db/client";
import { ProductData } from "@/shared/schemas/product.schema";

export interface CategoryDoc {
  _id: string;
  id: string;
  name: string;
}

export interface ProductForEdit extends Omit<ProductData, "imageAssetId" | "homeImageAssetId"> {
  _id: string;
  imageAssetId?: string;
  imageUrl?: string;
  homeImageAssetId?: string;
  homeImageUrl?: string;
  currentStock: number | null;
}

export class CatalogValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CatalogValidationError";
  }
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // under Vercel's 4.5 MB request limit

/** Sanity array items need a unique _key. */
const withKeys = <T extends object>(rows: T[]) =>
  rows.map((row) => ({ _key: randomUUID().slice(0, 12), ...row }));

export class CatalogAdminService {
  /** Find a category document by its _id, id, slug or name (case-insensitive). */
  static async findCategory(nameOrId: string): Promise<CategoryDoc | null> {
    const needle = nameOrId.trim().toLowerCase();
    if (!needle) return null;
    const categories = await client.fetch<
      { _id: string; id?: string; name?: string; slug?: string }[]
    >(`*[_type == "category"]{ _id, id, name, "slug": slug.current }`);
    const match = categories.find((c) =>
      [c._id, c.name, c.id, c.slug].some((v) => (v || "").trim().toLowerCase() === needle)
    );
    return match ? { _id: match._id, id: match.id || match.slug || match._id, name: match.name || "" } : null;
  }

  /** Create (mode "create") or update an existing product document, plus its inventory row. */
  static async saveProduct(data: ProductData, mode: "create" | { updateDocId: string }) {
    const category = await this.findCategory(data.categoryId);
    if (!category) {
      throw new CatalogValidationError("The chosen category no longer exists. Pick another category.");
    }

    const doc = {
      name: data.name,
      category: { _type: "reference", _ref: category._id },
      categoryName: category.name,
      subtitle: data.subtitle,
      concern: data.concern,
      skinType: data.skinType,
      volume: data.volume,
      badge: data.badge,
      badgeType: data.badgeType,
      themeColor: data.themeColor,
      singlePrice: data.singlePrice,
      singleMrp: data.singleMrp,
      duoPrice: data.duoPrice,
      duoMrp: data.duoMrp,
      rating: data.rating,
      reviewsCount: data.reviewsCount,
      highlights: data.highlights,
      actives: data.actives,
      description: data.description,
      inci: data.inci,
      howToUse: data.howToUse,
      specs: withKeys(data.specs),
      comparison: withKeys(data.comparison),
      faqs: withKeys(data.faqs),
      showOnHome: data.showOnHome,
      homeOrder: data.homeOrder,
      // Only on the home slider; cleared when the admin removes it.
      homeImage: data.homeImageAssetId
        ? { _type: "image", asset: { _type: "reference", _ref: data.homeImageAssetId } }
        : undefined,
      ...(data.imageAssetId
        ? { image: { _type: "image", asset: { _type: "reference", _ref: data.imageAssetId } } }
        : {}),
    };

    // Sanity rejects `undefined`; unset optional fields that were cleared instead.
    const set: Record<string, unknown> = {};
    const unset: string[] = [];
    for (const [key, value] of Object.entries(doc)) {
      if (value === undefined) unset.push(key);
      else set[key] = value;
    }

    if (mode === "create") {
      if (!data.imageAssetId) {
        throw new CatalogValidationError("Upload a product image.");
      }
      const taken = await client.fetch<number>(
        `count(*[_type == "product" && (id == $id || slug.current == $id || _id == $docId)])`,
        { id: data.id, docId: `product-${data.id}` }
      );
      if (taken > 0) {
        throw new CatalogValidationError(`A product with ID "${data.id}" already exists.`);
      }

      const created = await writeClient.create({
        _id: `product-${data.id}`,
        _type: "product",
        id: data.id,
        slug: { _type: "slug", current: data.id },
        ...set,
      });

      await prisma.inventory.upsert({
        where: { productId: data.id },
        update: { lowStockThreshold: data.lowStockThreshold },
        create: {
          productId: data.id,
          availableStock: data.initialStock,
          reservedStock: 0,
          lowStockThreshold: data.lowStockThreshold,
        },
      });

      return { docId: created._id, productId: data.id };
    }

    const existing = await client.fetch<{ _id: string; id: string } | null>(
      `*[_type == "product" && _id == $docId][0]{ _id, id }`,
      { docId: mode.updateDocId }
    );
    if (!existing) throw new CatalogValidationError("This product no longer exists.");

    let patch = writeClient.patch(existing._id).set(set);
    if (unset.length > 0) patch = patch.unset(unset);
    await patch.commit();

    // The product ID is fixed after creation; only the stock alert level is edited here.
    await prisma.inventory.upsert({
      where: { productId: existing.id },
      update: { lowStockThreshold: data.lowStockThreshold },
      create: {
        productId: existing.id,
        availableStock: 0,
        reservedStock: 0,
        lowStockThreshold: data.lowStockThreshold,
      },
    });

    return { docId: existing._id, productId: existing.id };
  }

  /**
   * Refuse to delete products that a bundle kit still contains, and return
   * the product IDs (SKUs) of the documents so their stock rows can go too.
   */
  static async prepareProductDeletion(docIds: string[]): Promise<string[]> {
    const products = await client.fetch<{ _id: string; id: string; name: string }[]>(
      `*[_type == "product" && _id in $docIds]{ _id, id, name }`,
      { docIds }
    );
    const ids = products.map((p) => p.id).filter(Boolean);
    const bundles = await client.fetch<{ title: string; itemIds: string[] }[]>(
      `*[_type == "bundleKit" && count((itemIds[])[@ in $ids]) > 0]{ title, itemIds }`,
      { ids }
    );
    if (bundles.length > 0) {
      const used = products
        .filter((p) => bundles.some((b) => b.itemIds?.includes(p.id)))
        .map((p) => p.name || p.id);
      throw new CatalogValidationError(
        `${used.join(", ")} ${used.length === 1 ? "is" : "are"} part of the bundle kit(s) ${bundles
          .map((b) => `"${b.title}"`)
          .join(", ")}. Remove ${used.length === 1 ? "it" : "them"} from the kit first.`
      );
    }
    return ids;
  }

  static async uploadProductImage(file: File): Promise<{ assetId: string; url: string }> {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new CatalogValidationError("Image must be a JPG, PNG, WEBP or AVIF file.");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new CatalogValidationError("Image must be 4 MB or smaller.");
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const asset = await writeClient.assets.upload("image", buffer, {
      filename: file.name,
      contentType: file.type,
    });
    return { assetId: asset._id, url: asset.url };
  }

  /** Load a product document in the shape the admin form edits. */
  static async getProductForEdit(docId: string): Promise<ProductForEdit | null> {
    const doc = await client.fetch<any>(
      `*[_type == "product" && _id == $docId][0]{
        _id, id, name, subtitle, concern, skinType, volume, badge, badgeType, themeColor,
        singlePrice, singleMrp, duoPrice, duoMrp, rating, reviewsCount,
        highlights, actives, description, inci, howToUse, specs, comparison, faqs,
        "categoryId": category._ref,
        "imageAssetId": image.asset._ref,
        "imageUrl": coalesce(image.asset->url, imageUrl),
        showOnHome, homeOrder,
        "homeImageAssetId": homeImage.asset._ref,
        "homeImageUrl": homeImage.asset->url
      }`,
      { docId }
    );
    if (!doc) return null;

    const inventory = await prisma.inventory.findUnique({ where: { productId: doc.id } });
    const strip = <T extends object>(rows: T[] | null | undefined) =>
      (rows || []).map(({ _key, ...rest }: any) => rest);

    return {
      _id: doc._id,
      id: doc.id,
      name: doc.name || "",
      categoryId: doc.categoryId || "",
      subtitle: doc.subtitle,
      concern: doc.concern,
      skinType: doc.skinType,
      volume: doc.volume,
      badge: doc.badge,
      badgeType: doc.badgeType,
      themeColor: doc.themeColor,
      imageAssetId: doc.imageAssetId,
      imageUrl: doc.imageUrl,
      showOnHome: doc.showOnHome === true,
      homeOrder: doc.homeOrder ?? undefined,
      homeImageAssetId: doc.homeImageAssetId,
      homeImageUrl: doc.homeImageUrl,
      singlePrice: doc.singlePrice ?? 0,
      singleMrp: doc.singleMrp ?? 0,
      duoPrice: doc.duoPrice ?? 0,
      duoMrp: doc.duoMrp ?? 0,
      rating: doc.rating,
      reviewsCount: doc.reviewsCount,
      highlights: doc.highlights || [],
      // Older documents may hold actives as a list.
      actives: Array.isArray(doc.actives) ? doc.actives.join(", ") : doc.actives,
      description: doc.description,
      inci: doc.inci,
      howToUse: doc.howToUse || [],
      specs: strip(doc.specs),
      comparison: strip(doc.comparison),
      faqs: strip(doc.faqs),
      initialStock: 0,
      lowStockThreshold: inventory?.lowStockThreshold ?? 15,
      currentStock: inventory?.availableStock ?? null,
    };
  }
}
