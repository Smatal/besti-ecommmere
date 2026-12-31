'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { Product, BundleKit } from '@/shared/types/product';
import { CheckoutConfig, FeaturedCoupon, ProductOffer } from '@/shared/types/store.types';

const DEFAULT_CHECKOUT_CONFIG: CheckoutConfig = {
  codEnabled: true,
  razorpayEnabled: false,
  freeShippingThreshold: 499,
  standardShippingFee: 50,
  supportEmail: 'care@bestiecares.com',
  supportPhone: '+91 98765 43210',
  heroImageUrl: '/hero/hero-lineup-wide.jpg',
};

export interface CatalogContextValue {
  products: Product[];
  bundles: BundleKit[];
  categories: { id: string; name: string }[];
  checkoutConfig: CheckoutConfig;
  featuredCoupons: FeaturedCoupon[];
  productOffers: ProductOffer[];
  /** Offers that cover a product or kit id. */
  getOffersFor: (id: string) => ProductOffer[];
  getProductById: (id: string) => Product | undefined;
  getBundleById: (id: string) => BundleKit | undefined;
}

const CatalogContext = createContext<CatalogContextValue | undefined>(undefined);

interface CatalogProviderProps {
  children: React.ReactNode;
  initialProducts: Product[];
  initialBundles: BundleKit[];
  initialCategories: { id: string; name: string }[];
  checkoutConfig?: CheckoutConfig;
  featuredCoupons?: FeaturedCoupon[];
  productOffers?: ProductOffer[];
}

export function CatalogProvider({
  children,
  initialProducts,
  initialBundles,
  initialCategories,
  checkoutConfig = DEFAULT_CHECKOUT_CONFIG,
  featuredCoupons = [],
  productOffers = [],
}: CatalogProviderProps) {
  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    initialProducts.forEach((p) => {
      map.set(p.id, p);
    });
    return map;
  }, [initialProducts]);

  const bundleMap = useMemo(() => {
    const map = new Map<string, BundleKit>();
    initialBundles.forEach((b) => {
      map.set(b.id, b);
    });
    return map;
  }, [initialBundles]);

  const getProductById = (id: string) => productMap.get(id);
  const getBundleById = (id: string) => bundleMap.get(id);
  const getOffersFor = (id: string) => productOffers.filter((o) => o.appliesTo.includes(id));

  const value = useMemo(
    () => ({
      products: initialProducts,
      bundles: initialBundles,
      categories: initialCategories,
      checkoutConfig,
      featuredCoupons,
      productOffers,
      getOffersFor,
      getProductById,
      getBundleById,
    }),
    [
      initialProducts,
      initialBundles,
      initialCategories,
      checkoutConfig,
      featuredCoupons,
      productOffers,
      productMap,
      bundleMap,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error('useCatalog must be used within a CatalogProvider');
  }
  return context;
}
