export interface CheckoutConfig {
  codEnabled: boolean;
  razorpayEnabled: boolean;
  freeShippingThreshold: number;
  standardShippingFee: number;
  supportEmail: string;
  supportPhone: string;
}

export interface FeaturedCoupon {
  code: string;
  label: string;
  minOrderValue: number;
}

