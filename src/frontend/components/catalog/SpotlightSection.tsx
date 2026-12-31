'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Star } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { useCart } from '@/frontend/context/CartContext';
import { getProductReviewsAction } from '@/backend/actions/review.actions';
import type { PublicReview } from '@/shared/schemas/review.schema';
import type { Product } from '@/shared/types/product';
import { sized } from '@/frontend/lib/image';

interface Quote {
  review: PublicReview;
  product: Product;
}

const FEATURES = [
  ['Fast absorption', 'Serums and the sunscreen gel sink in within seconds, with no heavy film.'],
  ['Non-comedogenic', 'Breathable textures suited to acne-prone skin.'],
  ['Makeup-friendly', 'A smooth base for foundation or daily sunscreen.'],
];

/**
 * Approved customer reviews either side of the texture video. With no approved
 * reviews yet, the video carries the formulation notes instead.
 */
export function SpotlightSection() {
  const { products } = useCatalog();
  const { openPdp } = useCart();
  const [quotes, setQuotes] = useState<Quote[]>([]);

  useEffect(() => {
    const candidates = products
      .filter((p) => p.reviewsCount > 0)
      .sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount)
      .slice(0, 2);
    if (candidates.length === 0) return;

    let cancelled = false;
    Promise.all(candidates.map((p) => getProductReviewsAction(p.id, 0).then((res) => ({ p, res })))).then((results) => {
      if (cancelled) return;
      const found: Quote[] = [];
      for (const { p, res } of results) {
        const review = res.success ? res.data?.reviews[0] : undefined;
        if (review) found.push({ review, product: p });
      }
      setQuotes(found);
    });
    return () => {
      cancelled = true;
    };
  }, [products]);

  const hasQuotes = quotes.length > 0;

  return (
    <section className={`spotlight${hasQuotes ? ' has-quotes' : ''}`} id="reviews">
      <div className="container">
        <div className="sec-head">
          <h2 className="sec-title">{hasQuotes ? 'Reviews' : 'Formulation in action'}</h2>
        </div>
        <div className="spotlight-grid">
          {hasQuotes && <QuotePanel quote={quotes[0]} onView={openPdp} />}

          <div className="spotlight-video">
            <LazyVideo src="/client_assets/serum_video.mp4" poster={sized('/client_assets/video_thumb.jpg', 640)} />
          </div>

          {quotes[1] ? (
            <QuotePanel quote={quotes[1]} onView={openPdp} />
          ) : (
            !hasQuotes && (
              <div className="spotlight-copy">
                <h3>Every drop made to be felt, not seen</h3>
                <ul>
                  {FEATURES.map(([title, text]) => (
                    <li key={title}>
                      <strong>{title}</strong>
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}

/** A muted looping clip that is downloaded and played only once it is scrolled near. */
function LazyVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (!('IntersectionObserver' in window)) {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  useEffect(() => {
    // Some browsers ignore autoplay when the source arrives after the element.
    if (near) void ref.current?.play().catch(() => {});
  }, [near]);

  return (
    <video
      ref={ref}
      src={near ? src : undefined}
      poster={poster}
      autoPlay={near}
      preload="none"
      muted
      loop
      playsInline
    />
  );
}

function QuotePanel({ quote, onView }: { quote: Quote; onView: (id: string) => void }) {
  const { review, product } = quote;
  return (
    <div className="quote">
      <div className="quote-who">
        <span className="quote-avatar" aria-hidden>
          {review.customerName.charAt(0)}
        </span>
        <div>
          <strong>{review.customerName}</strong>
          <span className="quote-rating">
            <Star size={12} strokeWidth={2} fill="currentColor" aria-hidden /> {review.rating.toFixed(1)}
            {review.verifiedBuyer && (
              <em>
                <BadgeCheck size={12} strokeWidth={2} aria-hidden /> Verified buyer
              </em>
            )}
          </span>
        </div>
      </div>
      <blockquote className="quote-text">&ldquo;{review.comment}&rdquo;</blockquote>
      <button type="button" className="quote-product" onClick={() => onView(product.id)}>
        <img src={sized(product.image, 384)} alt="" loading="lazy" decoding="async" />
        <span>
          <strong>{product.name}</strong>
          <span>₹{product.singlePrice.toLocaleString('en-IN')}</span>
        </span>
      </button>
    </div>
  );
}
