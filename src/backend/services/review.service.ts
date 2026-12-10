import { prisma } from "@/backend/db/client";
import { SanityCatalogService } from "@/backend/services/sanity.service";
import type { Product } from "@/shared/types/product";
import type { PublicReview, ReviewSubmitInput, ReviewSummary } from "@/shared/schemas/review.schema";
import { reviewSubmitSchema } from "@/shared/schemas/review.schema";

export class ReviewError extends Error {}

const REVIEWS_PAGE_SIZE = 10;

/** "priya sharma" -> "Priya S." so a full name is never published. */
function displayName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (parts.length === 0) return "Customer";
  if (parts.length === 1) return cap(parts[0]!);
  return `${cap(parts[0]!)} ${parts[parts.length - 1]!.charAt(0).toUpperCase()}.`;
}

export class ReviewService {
  /**
   * Saves a review as PENDING for an admin to approve. If the phone matches a
   * non-cancelled order that contains the product (alone or inside a kit), the
   * review is marked as from a verified buyer. The phone itself is not stored.
   */
  static async submit(raw: ReviewSubmitInput): Promise<{ verifiedBuyer: boolean }> {
    const input = reviewSubmitSchema.parse(raw);

    const product = await SanityCatalogService.getProductById(input.productId);
    if (!product) throw new ReviewError("This product could not be found.");

    const phoneDigits = input.phone.replace(/\D/g, "").slice(-10);
    if (input.phone && phoneDigits.length !== 10) {
      throw new ReviewError("Please enter the full 10-digit mobile number you ordered with, or leave it empty.");
    }

    let customerId: string | null = null;
    if (phoneDigits) {
      const bundles = await SanityCatalogService.getBundles();
      const itemIds = [product.id, ...bundles.filter((b) => b.items.includes(product.id)).map((b) => b.id)];
      const order = await prisma.order.findFirst({
        where: {
          status: { not: "CANCELLED" },
          items: { some: { productId: { in: itemIds } } },
          OR: [
            { customer: { phone: { endsWith: phoneDigits } } },
            { address: { phoneNumber: { endsWith: phoneDigits } } },
          ],
        },
        select: { customerId: true },
        orderBy: { createdAt: "desc" },
      });
      customerId = order?.customerId ?? null;
    }

    // One review per buyer per product; for anonymous reviews, block exact repeats.
    const duplicate = await prisma.review.findFirst({
      where: customerId
        ? { productId: product.id, customerId, status: { not: "REJECTED" } }
        : { productId: product.id, comment: input.comment },
      select: { id: true },
    });
    if (duplicate) {
      throw new ReviewError("You have already reviewed this product. Thank you!");
    }

    await prisma.review.create({
      data: {
        productId: product.id,
        customerId,
        customerName: input.customerName,
        rating: input.rating,
        title: input.title || null,
        comment: input.comment,
        verifiedBuyer: customerId !== null,
        status: "PENDING",
      },
    });

    return { verifiedBuyer: customerId !== null };
  }

  /** Approved reviews for one product, newest first, plus the star summary. */
  static async getPublished(
    productId: string,
    page = 0
  ): Promise<{ reviews: PublicReview[]; summary: ReviewSummary; hasMore: boolean }> {
    const [rows, grouped] = await Promise.all([
      prisma.review.findMany({
        where: { productId, status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        skip: page * REVIEWS_PAGE_SIZE,
        take: REVIEWS_PAGE_SIZE + 1,
        select: { id: true, customerName: true, rating: true, title: true, comment: true, verifiedBuyer: true, createdAt: true },
      }),
      prisma.review.groupBy({
        by: ["rating"],
        where: { productId, status: "APPROVED" },
        _count: { _all: true },
      }),
    ]);

    const distribution: ReviewSummary["distribution"] = [0, 0, 0, 0, 0];
    let total = 0;
    let sum = 0;
    for (const g of grouped) {
      const idx = Math.min(5, Math.max(1, g.rating)) - 1;
      distribution[idx] += g._count._all;
      total += g._count._all;
      sum += g.rating * g._count._all;
    }

    return {
      reviews: rows.slice(0, REVIEWS_PAGE_SIZE).map((r) => ({
        id: r.id,
        customerName: displayName(r.customerName),
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        verifiedBuyer: r.verifiedBuyer,
        createdAt: r.createdAt.toISOString(),
      })),
      summary: { average: total ? Math.round((sum / total) * 10) / 10 : 0, count: total, distribution },
      hasMore: rows.length > REVIEWS_PAGE_SIZE,
    };
  }

  /**
   * Replaces each product's rating and review count with the figures from approved
   * reviews. Products without approved reviews get 0, which the store shows as "New".
   */
  static async withLiveRatings(products: Product[]): Promise<Product[]> {
    const stats = await prisma.review
      .groupBy({
        by: ["productId"],
        where: { status: "APPROVED" },
        _avg: { rating: true },
        _count: { _all: true },
        orderBy: { productId: "asc" },
      })
      .catch((error: unknown) => {
        console.error("[ReviewService.withLiveRatings] Falling back to no ratings:", error);
        return [];
      });
    const byId = new Map(stats.map((s) => [s.productId, s]));
    return products.map((p) => {
      const s = byId.get(p.id);
      return {
        ...p,
        rating: s?._avg.rating ? Math.round(s._avg.rating * 10) / 10 : 0,
        reviewsCount: s?._count._all ?? 0,
      };
    });
  }
}
