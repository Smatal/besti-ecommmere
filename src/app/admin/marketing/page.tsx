import { adminGetCoupons, adminGetCouponScopeOptions } from "@/backend/actions/admin/coupon.actions";
import { adminGetOffers } from "@/backend/actions/admin/offer.actions";
import { CouponsClient } from "@/frontend/components/admin/CouponsClient";
import { OffersClient } from "@/frontend/components/admin/OffersClient";

export const revalidate = 0;

export default async function AdminMarketingPage() {
  const [coupons, offers, scopeOptions] = await Promise.all([
    adminGetCoupons(),
    adminGetOffers(),
    adminGetCouponScopeOptions(),
  ]);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Offers &amp; Coupons</h1>
          <p className="admin-page-subtitle">
            Put products on sale with an automatic offer, or give out a code customers type at checkout.
          </p>
        </div>
      </div>
      <OffersClient offers={offers} scopeOptions={scopeOptions} />
      <CouponsClient coupons={coupons} scopeOptions={scopeOptions} />
    </div>
  );
}
