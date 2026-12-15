export interface CheckoutConfig {
  codEnabled: boolean;
  razorpayEnabled: boolean;
  freeShippingThreshold: number;
  standardShippingFee: number;
  supportEmail: string;
  supportPhone: string;
  /** Home page hero picture; a URL or a path under /public. Set in Admin → Settings. */
  heroImageUrl: string;
}

export interface FeaturedCoupon {
  code: string;
  label: string;
  minOrderValue: number;
}

/** An active coupon limited to particular products or kits, shown on those items. */
export interface ProductOffer {
  code: string;
  /** e.g. "15% OFF" or "₹200 OFF" */
  benefit: string;
  minOrderValue: number;
  /** Product and kit ids the offer covers. */
  appliesTo: string[];
}

