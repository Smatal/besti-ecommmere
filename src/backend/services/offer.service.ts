import { prisma } from "@/backend/db/client";
import type { BundleKit, LiveOffer, Product } from "@/shared/types/product";

/** The fields of an AutoOffer row the pricing needs. */
export interface OfferRule {
  name: string;
  discountPercent: number | null;
  flatDiscount: number | null;
  appliesTo: string[];
  endsAt: Date | null;
}

export function offerLabel(o: Pick<OfferRule, "discountPercent" | "flatDiscount">): string {
  return o.discountPercent ? `${o.discountPercent}% OFF` : `₹${o.flatDiscount || 0} OFF`;
}

/** Price after one offer: never below ₹1. */
export function priceAfter(price: number, o: Pick<OfferRule, "discountPercent" | "flatDiscount">): number {
  const off = o.discountPercent ? Math.round((price * o.discountPercent) / 100) : o.flatDiscount || 0;
  return Math.max(1, price - off);
}

function covers(o: OfferRule, id: string): boolean {
  return o.appliesTo.length === 0 || o.appliesTo.includes(id);
}

/** The offer giving the lowest price for this item, or null when none covers it. */
function bestOffer(offers: OfferRule[], id: string, price: number): OfferRule | null {
  let best: OfferRule | null = null;
  for (const o of offers) {
    if (!covers(o, id)) continue;
    if (!best || priceAfter(price, o) < priceAfter(price, best)) best = o;
  }
  return best && priceAfter(price, best) < price ? best : null;
}

function describe(o: OfferRule, regularPrice: number): LiveOffer {
  return {
    name: o.name,
    label: offerLabel(o),
    regularPrice,
    ...(o.endsAt ? { endsAt: o.endsAt.toISOString() } : {}),
  };
}

/**
 * No-code offers. They are applied to catalog prices on the server, so the
 * store, the cart, coupon checks and the saved order all see the same price.
 */
export class OfferService {
  /** Offers running right now. Without the database there are none. */
  static async getLiveOffers(): Promise<OfferRule[]> {
    try {
      const now = new Date();
      return await prisma.autoOffer.findMany({
        where: {
          isActive: true,
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
            { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
          ],
        },
        select: { name: true, discountPercent: true, flatDiscount: true, appliesTo: true, endsAt: true },
        orderBy: { createdAt: "asc" },
      });
    } catch {
      return [];
    }
  }

  static applyToProduct(product: Product, offers: OfferRule[]): Product {
    const single = bestOffer(offers, product.id, product.singlePrice);
    if (!single) return product;
    return {
      ...product,
      singlePrice: priceAfter(product.singlePrice, single),
      singleMrp: Math.max(product.singleMrp, product.singlePrice),
      // The same offer for the pack of 2, so both packs carry one label.
      duoPrice: product.duoPrice ? priceAfter(product.duoPrice, single) : product.duoPrice,
      duoMrp: product.duoPrice ? Math.max(product.duoMrp, product.duoPrice) : product.duoMrp,
      offer: describe(single, product.singlePrice),
    };
  }

  static applyToBundle(bundle: BundleKit, offers: OfferRule[]): BundleKit {
    const o = bestOffer(offers, bundle.id, bundle.price);
    if (!o) return bundle;
    const price = priceAfter(bundle.price, o);
    const mrp = Math.max(bundle.mrp, bundle.price);
    return {
      ...bundle,
      price,
      mrp,
      savings: `${Math.round(((mrp - price) / mrp) * 100)}% OFF`,
      offer: describe(o, bundle.price),
    };
  }

  static async applyToProducts(products: Product[], offers?: OfferRule[]): Promise<Product[]> {
    const live = offers ?? (await this.getLiveOffers());
    return live.length ? products.map((p) => this.applyToProduct(p, live)) : products;
  }

  static async applyToBundles(bundles: BundleKit[], offers?: OfferRule[]): Promise<BundleKit[]> {
    const live = offers ?? (await this.getLiveOffers());
    return live.length ? bundles.map((b) => this.applyToBundle(b, live)) : bundles;
  }
}
