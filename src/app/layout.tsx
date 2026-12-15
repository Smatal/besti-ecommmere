import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans, Cormorant_Garamond, Great_Vibes } from 'next/font/google';
import './globals.css';
import { CatalogProvider } from '@/frontend/context/CatalogContext';
import { CartProvider } from '@/frontend/context/CartContext';
import { ClientModals } from '@/frontend/components/ClientModals';
import { SanityCatalogService } from '@/backend/services/sanity.service';
import { StoreSettingsService } from '@/backend/services/store-settings.service';
import { OfferService } from '@/backend/services/offer.service';
import { ReviewService } from '@/backend/services/review.service';
import { env } from '@/backend/env';

export const revalidate = 60;

const siteUrl = (env.NEXT_PUBLIC_APP_URL || 'https://besti-ecommmere.vercel.app').replace(/\/$/, '');

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-heading',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const greatVibes = Great_Vibes({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-script',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Bestie Cares — Science-Backed Skin & Hair Care | Dermatologically Tested',
  description:
    'Bestie Cares provides clinic-grade, science-backed skin and hair care solutions designed for longevity, clarity, and glowing confidence.',
  openGraph: {
    title: 'Bestie Cares — Clinical Skin & Hair Care',
    description:
      'Dermatologist-formulated skincare, broad spectrum SPF 50+ PA++++ sunscreens, and targeted scalp treatments.',
    type: 'website',
    url: siteUrl,
    siteName: 'Bestie Cares',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bestie Cares — Clinical Skin & Hair Care',
    description:
      'Dermatologist-formulated skincare designed for Indian skin tones. Free delivery above ₹499.',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [rawProducts, rawBundles, categories, checkoutConfig, featuredCoupons, productOffers, liveOffers] = await Promise.all([
    SanityCatalogService.getProducts().then(ReviewService.withLiveRatings),
    SanityCatalogService.getBundles(),
    SanityCatalogService.getCategories(),
    StoreSettingsService.getCheckoutConfig(),
    StoreSettingsService.getFeaturedCoupons(),
    StoreSettingsService.getProductOffers(),
    OfferService.getLiveOffers(),
  ]);
  const [products, bundles] = await Promise.all([
    OfferService.applyToProducts(rawProducts, liveOffers),
    OfferService.applyToBundles(rawBundles, liveOffers),
  ]);

  return (
    <html
      lang="en"
      className={`${outfit.variable} ${plusJakartaSans.variable} ${cormorantGaramond.variable} ${greatVibes.variable}`}
    >
      <body>
        <CatalogProvider
          initialProducts={products}
          initialBundles={bundles}
          initialCategories={categories}
          checkoutConfig={checkoutConfig}
          featuredCoupons={featuredCoupons}
          productOffers={productOffers}
        >
          <CartProvider>
            {children}
            <ClientModals />
          </CartProvider>
        </CatalogProvider>
      </body>
    </html>
  );
}
