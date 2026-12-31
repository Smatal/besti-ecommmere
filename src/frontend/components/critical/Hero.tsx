'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { useCart } from '@/frontend/context/CartContext';
import type { BundleKit, Product } from '@/shared/types/product';
import { sized } from '@/frontend/lib/image';

interface Slide {
  key: string;
  kind: 'brand' | 'product' | 'kit';
  id: string;
  eyebrow: string;
  title: string;
  sub: string;
  image: string;
  price: number;
  mrp: number;
  /** Shown as a chip: a live offer, or a kit's savings. */
  chip?: string;
  onSale: boolean;
  order: number;
}

const ROTATE_MS = 6000;
const LAST = Number.MAX_SAFE_INTEGER;
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Products and kits flagged for the home page, in their chosen order. */
function buildSlides(products: Product[], bundles: BundleKit[]): Slide[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const slides: Slide[] = [];

  for (const p of products) {
    if (!p.showOnHome) continue;
    slides.push({
      key: `p-${p.id}`,
      kind: 'product',
      id: p.id,
      eyebrow: p.categoryName || 'Skincare',
      title: p.name,
      sub: p.subtitle || '',
      image: p.homeImage || p.image,
      price: p.singlePrice,
      mrp: p.singleMrp,
      chip: p.offer?.label,
      onSale: Boolean(p.offer),
      order: p.homeOrder ?? LAST,
    });
  }

  for (const b of bundles) {
    if (!b.showOnHome) continue;
    const first = b.items.map((id) => byId.get(id)).find(Boolean);
    const image = b.homeImage || first?.image;
    if (!image) continue;
    slides.push({
      key: `k-${b.id}`,
      kind: 'kit',
      id: b.id,
      eyebrow: 'Routine kit',
      title: b.title,
      sub: b.subtitle || b.itemNames || '',
      image,
      price: b.price,
      mrp: b.mrp,
      chip: b.offer?.label || b.savings || undefined,
      onSale: Boolean(b.offer),
      order: b.homeOrder ?? LAST,
    });
  }

  return slides.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

const scrollTo = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
};

/**
 * The store's own hero picture (Admin > Settings > Home Page). A tall picture, such as a portrait,
 * is marked so it sits on the right half instead of being stretched across the whole banner.
 */
function BrandImage({ src }: { src: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [portrait, setPortrait] = useState(false);
  const measure = () => {
    const img = ref.current;
    if (img && img.naturalWidth > 0) setPortrait(img.naturalHeight > img.naturalWidth);
  };
  // The picture may already be loaded from the server-rendered HTML before React attaches onLoad.
  useEffect(measure, [src]);
  return (
    <img
      ref={ref}
      src={sized(src, 1200)}
      alt=""
      className={`hero-img${portrait ? ' is-portrait' : ''}`}
      loading="eager"
      fetchPriority="high"
      onLoad={measure}
    />
  );
}

export function Hero() {
  const { products, bundles, checkoutConfig } = useCatalog();
  const { openPdp, addToCart, addBundleToCart } = useCart();
  // The store's hero picture always leads; products and kits flagged for the home page follow it.
  const slides = useMemo<Slide[]>(
    () => [
      {
        key: 'brand',
        kind: 'brand',
        id: 'brand',
        eyebrow: '',
        title: 'Your skin & hair\u2019s best friend',
        sub: 'Gentle, skin-conscious formulations tailored to different skin types and concerns. Dermatologically tested and made in India.',
        image: checkoutConfig.heroImageUrl,
        price: 0,
        mrp: 0,
        onSale: false,
        order: -1,
      },
      ...buildSlides(products, bundles),
    ],
    [products, bundles, checkoutConfig.heroImageUrl],
  );
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  // Slide pictures are fetched only once their slide is showing or up next, not all at page load.
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  useEffect(() => {
    setLoaded((prev) => {
      const next = (index + 1) % Math.max(count, 1);
      if (prev.has(index) && prev.has(next)) return prev;
      return new Set(prev).add(index).add(next);
    });
  }, [index, count]);

  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => clearInterval(timer);
  }, [count, paused]);

  const go = (next: number) => setIndex((next + count) % count);

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="Featured on Bestie Cares"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {slides.map((s, i) => {
        const active = i === index;
        const Title = i === 0 ? 'h1' : 'h2';
        const tab = active ? 0 : -1;
        return (
          <div
            key={s.key}
            className={`hero-slide${active ? ' is-active' : ''}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}: ${s.title}`}
            aria-hidden={!active}
          >
            {s.kind === 'brand' ? (
              <BrandImage src={s.image} />
            ) : (
              loaded.has(i) && <img src={sized(s.image, 1600)} alt="" className="hero-img" decoding="async" />
            )}
            <div className="hero-shade" aria-hidden="true" />
            <div className="container hero-inner">
              <div className="hero-copy">
                {s.kind === 'brand' ? (
                  <>
                    <Title className="hero-title">
                      Your skin &amp; hair&rsquo;s
                      <br />
                      best friend
                    </Title>
                    <p className="hero-sub">{s.sub}</p>
                  </>
                ) : (
                  <>
                    <span className="hero-eyebrow">{s.eyebrow}</span>
                    <Title className="hero-title">{s.title}</Title>
                    {s.sub && <p className="hero-sub">{s.sub}</p>}
                    <div className={`hero-price${s.onSale ? ' is-sale' : ''}`}>
                      <span>{inr(s.price)}</span>
                      {s.mrp > s.price && <s className="hero-mrp">{inr(s.mrp)}</s>}
                      {s.chip && <span className="hero-offer">{s.chip}</span>}
                    </div>
                  </>
                )}
                <div className="hero-actions">
                  {s.kind === 'brand' ? (
                    <a href="#shop" className="btn btn-dark btn-lg" tabIndex={tab} onClick={scrollTo('shop')}>
                      Shop now
                    </a>
                  ) : s.kind === 'product' ? (
                    <>
                      <button type="button" className="btn btn-dark btn-lg" tabIndex={tab} onClick={() => addToCart(s.id, 'single')}>
                        Add to cart
                      </button>
                      <button type="button" className="btn btn-light btn-lg" tabIndex={tab} onClick={() => openPdp(s.id)}>
                        View product
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="btn btn-dark btn-lg" tabIndex={tab} onClick={() => addBundleToCart(s.id)}>
                        Add kit
                      </button>
                      <a href="#kits" className="btn btn-light btn-lg" tabIndex={tab} onClick={scrollTo('kits')}>
                        See all kits
                      </a>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <>
          <div className="hero-nav">
            <div className="hero-dots" role="tablist" aria-label="Choose slide">
              {slides.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Slide ${i + 1}: ${s.title}`}
                  className={`hero-dot${i === index ? ' is-on' : ''}`}
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
            <div className="hero-arrows">
              <button type="button" className="arrow-btn" aria-label="Previous slide" onClick={() => go(index - 1)}>
                <ChevronLeft size={18} />
              </button>
              <button type="button" className="arrow-btn" aria-label="Next slide" onClick={() => go(index + 1)}>
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
