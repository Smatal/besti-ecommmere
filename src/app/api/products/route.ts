import { NextRequest, NextResponse } from "next/server";
import { SanityCatalogService } from "@/backend/services/sanity.service";
import { OfferService } from "@/backend/services/offer.service";
import { ReviewService } from "@/backend/services/review.service";
import { apiSuccess } from "@/shared/types/api.types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || undefined;

  const [rawProducts, rawBundles, categories, offers] = await Promise.all([
    SanityCatalogService.getProducts(category).then(ReviewService.withLiveRatings),
    SanityCatalogService.getBundles(),
    SanityCatalogService.getCategories(),
    OfferService.getLiveOffers(),
  ]);
  const [products, bundles] = await Promise.all([
    OfferService.applyToProducts(rawProducts, offers),
    OfferService.applyToBundles(rawBundles, offers),
  ]);

  return NextResponse.json(
    apiSuccess({
      products,
      bundles,
      categories,
      total: products.length,
    }),
    { status: 200 }
  );
}
