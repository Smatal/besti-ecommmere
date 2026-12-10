import { adminGetCoupons, adminGetCouponScopeOptions } from "@/backend/actions/admin/coupon.actions";
import { CouponsClient } from "@/frontend/components/admin/CouponsClient";

export const revalidate = 0;

export default async function AdminMarketingPage() {
  const [coupons, scopeOptions] = await Promise.all([adminGetCoupons(), adminGetCouponScopeOptions()]);

  return <CouponsClient coupons={coupons} scopeOptions={scopeOptions} />;
}

