import { adminGetReviews } from "@/backend/actions/admin/review.actions";
import { ReviewsTableClient } from "@/frontend/components/admin/ReviewsTableClient";
import { SanityCatalogService } from "@/backend/services/sanity.service";

export const revalidate = 0;

export default async function AdminReviewsPage() {
  const [reviews, products] = await Promise.all([
    adminGetReviews(),
    SanityCatalogService.getProducts().catch(() => []),
  ]);
  const productNames = Object.fromEntries(products.map((p) => [p.id, p.name]));

  return <ReviewsTableClient reviews={reviews} productNames={productNames} />;
}

