import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StorefrontView } from '@/frontend/components/StorefrontView';
import { OpenProductOnLoad } from '@/frontend/components/catalog/OpenProductOnLoad';
import { SanityCatalogService } from '@/backend/services/sanity.service';
import { OfferService } from '@/backend/services/offer.service';

export const revalidate = 60;

export async function generateStaticParams() {
  const products = await SanityCatalogService.getProducts().catch(() => []);
  return products.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const found = await SanityCatalogService.getProductById(id).catch(() => null);
  if (!found) return {};
  const product = OfferService.applyToProduct(found, await OfferService.getLiveOffers());

  const title = `${product.name} | Bestie Cares`;
  const description = `${product.subtitle}. ₹${product.singlePrice} • Cash on Delivery • Free delivery above ₹499.`;
  return {
    title,
    description,
    alternates: { canonical: `/products/${product.id}` },
    openGraph: {
      title,
      description,
      type: 'website',
      url: `/products/${product.id}`,
      images: product.image ? [{ url: product.image, alt: product.name }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: product.image ? [product.image] : undefined,
    },
  };
}

/** A product's own link: the normal storefront with that product's popup open. */
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await SanityCatalogService.getProductById(id).catch(() => null);
  if (!product) notFound();

  return (
    <>
      <StorefrontView />
      <OpenProductOnLoad id={product.id} />
    </>
  );
}
