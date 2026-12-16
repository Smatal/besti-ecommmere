import { client, writeClient } from "@/backend/sanity/lib/client";
import { KitData, kitSavingsLabel } from "@/shared/schemas/kit.schema";
import { CatalogValidationError } from "@/backend/services/catalog-admin.service";

/** A product as the kit picker shows it. */
export interface KitProductOption {
  id: string;
  name: string;
  image: string;
  singlePrice: number;
  singleMrp: number;
  categoryName: string;
}

/** A kit row in the admin list. */
export interface AdminKitView {
  _id: string;
  id: string;
  title: string;
  subtitle?: string;
  items: string[];
  itemNames?: string;
  /** Resolved from the products, in kit order; missing products are skipped. */
  itemProducts: { id: string; name: string; image: string }[];
  price: number;
  mrp: number;
  savings?: string;
  freebie?: string;
  badge?: string;
  showOnHome: boolean;
  homeOrder?: number | null;
  homeImage?: string | null;
}

export interface KitForEdit extends Omit<KitData, "homeImageAssetId"> {
  _id: string;
  homeImageAssetId?: string;
  homeImageUrl?: string;
}

const PRODUCT_OPTION_QUERY = `*[_type == "product"] | order(name asc) {
  id,
  name,
  "image": coalesce(image.asset->url, imageUrl, "/client_assets/sunscreen.jpg"),
  singlePrice,
  singleMrp,
  "categoryName": coalesce(category->name, categoryName, "Skincare")
}`;

export class KitAdminService {
  static async getProductOptions(): Promise<KitProductOption[]> {
    const rows = await client.fetch<KitProductOption[]>(PRODUCT_OPTION_QUERY);
    return rows.filter((p) => p.id);
  }

  static async listKits(): Promise<AdminKitView[]> {
    type KitRow = Omit<AdminKitView, "itemProducts" | "showOnHome"> & { showOnHome?: boolean };
    const [kits, products] = await Promise.all([
      client.fetch<KitRow[]>(
        `*[_type == "bundleKit"] | order(_createdAt asc) {
          _id, id, title, subtitle, "items": itemIds, itemNames, price, mrp, savings, freebie, badge,
          showOnHome, homeOrder, "homeImage": homeImage.asset->url
        }`
      ),
      this.getProductOptions(),
    ]);
    const byId = new Map(products.map((p) => [p.id, p]));
    return kits.map((k) => ({
      ...k,
      items: k.items || [],
      showOnHome: k.showOnHome === true,
      itemProducts: (k.items || [])
        .map((id) => byId.get(id))
        .filter((p): p is KitProductOption => Boolean(p))
        .map((p) => ({ id: p.id, name: p.name, image: p.image })),
    }));
  }

  static async getKitForEdit(docId: string): Promise<KitForEdit | null> {
    const doc = await client.fetch<any>(
      `*[_type == "bundleKit" && _id == $docId][0]{
        _id, id, title, subtitle, "itemIds": itemIds, price, mrp, freebie, badge,
        showOnHome, homeOrder,
        "homeImageAssetId": homeImage.asset._ref,
        "homeImageUrl": homeImage.asset->url
      }`,
      { docId }
    );
    if (!doc) return null;
    return {
      _id: doc._id,
      id: doc.id || "",
      title: doc.title || "",
      subtitle: doc.subtitle || undefined,
      itemIds: doc.itemIds || [],
      price: doc.price ?? 0,
      mrp: doc.mrp ?? 0,
      freebie: doc.freebie || undefined,
      badge: doc.badge || undefined,
      showOnHome: doc.showOnHome === true,
      homeOrder: doc.homeOrder ?? undefined,
      homeImageAssetId: doc.homeImageAssetId || undefined,
      homeImageUrl: doc.homeImageUrl || undefined,
    };
  }

  /** Create (mode "create") or update a bundleKit document. */
  static async saveKit(data: KitData, mode: "create" | { updateDocId: string }) {
    // Every item must be a real product; the summary text is built from their names.
    const products = await client.fetch<{ id: string; name: string }[]>(
      `*[_type == "product" && id in $ids]{ id, name }`,
      { ids: data.itemIds }
    );
    const nameById = new Map(products.map((p) => [p.id, p.name]));
    const missing = data.itemIds.filter((id) => !nameById.has(id));
    if (missing.length > 0) {
      throw new CatalogValidationError(
        `${missing.join(", ")} ${missing.length === 1 ? "is" : "are"} not in the catalog any more. Remove ${
          missing.length === 1 ? "it" : "them"
        } from the kit.`
      );
    }

    const doc = {
      title: data.title,
      subtitle: data.subtitle,
      itemIds: data.itemIds,
      itemNames: data.itemIds.map((id) => nameById.get(id)).join(" + "),
      price: data.price,
      mrp: data.mrp,
      savings: kitSavingsLabel(data.price, data.mrp),
      freebie: data.freebie,
      badge: data.badge,
      showOnHome: data.showOnHome,
      homeOrder: data.homeOrder,
      // Only on the home slider; cleared when the admin removes it.
      homeImage: data.homeImageAssetId
        ? { _type: "image", asset: { _type: "reference", _ref: data.homeImageAssetId } }
        : undefined,
    };

    // Sanity rejects `undefined`; unset optional fields that were cleared instead.
    const set: Record<string, unknown> = {};
    const unset: string[] = [];
    for (const [key, value] of Object.entries(doc)) {
      if (value === undefined) unset.push(key);
      else set[key] = value;
    }

    if (mode === "create") {
      const taken = await client.fetch<number>(
        `count(*[_type == "bundleKit" && (id == $id || _id == $docId)])`,
        { id: data.id, docId: `bundle-${data.id}` }
      );
      if (taken > 0) {
        throw new CatalogValidationError(`A kit with ID "${data.id}" already exists.`);
      }
      const created = await writeClient.create({
        _id: `bundle-${data.id}`,
        _type: "bundleKit",
        id: data.id,
        ...set,
      });
      return { docId: created._id, kitId: data.id };
    }

    const existing = await client.fetch<{ _id: string; id: string } | null>(
      `*[_type == "bundleKit" && _id == $docId][0]{ _id, id }`,
      { docId: mode.updateDocId }
    );
    if (!existing) throw new CatalogValidationError("This kit no longer exists.");

    let patch = writeClient.patch(existing._id).set(set);
    if (unset.length > 0) patch = patch.unset(unset);
    await patch.commit();
    return { docId: existing._id, kitId: existing.id };
  }

  static async deleteKit(docId: string): Promise<{ id: string; title: string } | null> {
    const existing = await client.fetch<{ id: string; title: string } | null>(
      `*[_type == "bundleKit" && _id == $docId][0]{ id, title }`,
      { docId }
    );
    if (!existing) return null;
    await writeClient.delete(docId);
    return existing;
  }
}
