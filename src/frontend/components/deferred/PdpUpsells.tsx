'use client';

import React, { useState } from 'react';
import { Check, Gift, Plus, Sparkles } from 'lucide-react';
import type { BundleKit, Product } from '@/shared/types/product';
import { useCart } from '@/frontend/context/CartContext';
import { sized } from '@/frontend/lib/image';

/** Shows "Added" for a moment after a click, per item id. */
function useAddedFlash() {
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const flash = (id: string) => {
    setAdded((a) => ({ ...a, [id]: true }));
    setTimeout(() => setAdded((a) => ({ ...a, [id]: false })), 1800);
  };
  return { added, flash };
}

/**
 * The kit with the biggest saving that includes this product, offered right by
 * the price: "Get this in the X Kit with 4 more products, save ₹996".
 */
export function KitOfferCard({ kits }: { kits: BundleKit[] }) {
  const { addBundleToCart } = useCart();
  const { added, flash } = useAddedFlash();

  const kit = [...kits].sort((a, b) => b.mrp - b.price - (a.mrp - a.price))[0];
  if (!kit) return null;

  const others = kit.items.length - 1;
  const saving = kit.mrp - kit.price;

  return (
    <div className="pdp-kit-offer">
      <div className="pdp-kit-offer-icon" aria-hidden>
        <Gift size={20} />
      </div>
      <div className="pdp-kit-offer-text">
        <div className="pdp-kit-offer-title">
          Get it in the <strong>{kit.title}</strong>
        </div>
        <div className="pdp-kit-offer-sub">
          {others > 0 ? `With ${others} more product${others === 1 ? '' : 's'} for a full routine · ` : ''}
          <strong>₹{kit.price}</strong>{' '}
          {saving > 0 && (
            <>
              <span className="pdp-kit-offer-mrp">₹{kit.mrp}</span>{' '}
              <span className="pdp-kit-offer-save">Save ₹{saving}</span>
            </>
          )}
        </div>
        <button
          type="button"
          className="pdp-kit-offer-link"
          onClick={() => document.getElementById('pdp-fbt')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        >
          What&apos;s inside?
        </button>
      </div>
      <button
        type="button"
        className={`pdp-kit-offer-btn${added[kit.id] ? ' is-added' : ''}`}
        onClick={() => {
          addBundleToCart(kit.id, { openCart: false });
          flash(kit.id);
        }}
      >
        {added[kit.id] ? (
          <>
            <Check size={15} strokeWidth={2.6} /> Added
          </>
        ) : (
          'Add Kit'
        )}
      </button>
    </div>
  );
}

/** Compact "Pairs well with" strip under the Add to Cart button. */
export function PairsWellWith({
  items,
  title = 'Pairs well with',
  onView,
  className = '',
}: {
  items: Product[];
  title?: string;
  /** Called instead of opening the popup directly (e.g. to close the cart first). */
  onView?: (id: string) => void;
  className?: string;
}) {
  const { addToCart, openPdp } = useCart();
  const { added, flash } = useAddedFlash();
  if (items.length === 0) return null;
  const view = (id: string) => (onView ? onView(id) : openPdp(id));

  return (
    <div className={`pdp-pairs ${className}`}>
      <div className="pdp-pairs-head">
        <Sparkles size={15} aria-hidden />
        <span>{title}</span>
      </div>
      <ul className="pdp-pairs-list">
        {items.map((p) => (
          <li key={p.id} className="pdp-pairs-item">
            <button type="button" className="pdp-pairs-thumb" onClick={() => view(p.id)} aria-label={`View ${p.name}`}>
              <img src={sized(p.image, 256)} alt="" loading="lazy" decoding="async" />
            </button>
            <button type="button" className="pdp-pairs-info" onClick={() => view(p.id)}>
              <span className="pdp-pairs-name">{p.name}</span>
              <span className="pdp-pairs-price">
                <strong>₹{p.singlePrice}</strong>
                {p.singleMrp > p.singlePrice && <s>₹{p.singleMrp}</s>}
              </span>
            </button>
            <button
              type="button"
              className={`pdp-pairs-add${added[p.id] ? ' is-added' : ''}`}
              onClick={() => {
                addToCart(p.id, 'single', { openCart: false });
                flash(p.id);
              }}
              aria-label={`Add ${p.name} to cart`}
            >
              {added[p.id] ? <Check size={15} strokeWidth={2.6} /> : <Plus size={15} strokeWidth={2.6} />}
              <span>{added[p.id] ? 'Added' : 'Add'}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Products that go with the given ones: most often in the same kits first, then
 * products from the same categories, never ones in `exclude`.
 */
export function suggestPairings(
  forIds: string[],
  bundles: BundleKit[],
  products: Product[],
  exclude: Set<string>,
  limit: number
): Product[] {
  const score = new Map<string, number>();
  for (const kit of bundles) {
    const hits = kit.items.filter((id) => forIds.includes(id)).length;
    if (!hits) continue;
    for (const id of kit.items) {
      if (!exclude.has(id)) score.set(id, (score.get(id) ?? 0) + hits);
    }
  }
  const byId = new Map(products.map((p) => [p.id, p]));
  const ranked = [...score.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => byId.get(id))
    .filter((p): p is Product => Boolean(p));

  if (ranked.length < limit) {
    const cats = new Set(forIds.map((id) => byId.get(id)?.category).filter(Boolean));
    for (const p of products) {
      if (ranked.length >= limit) break;
      if (!exclude.has(p.id) && !ranked.includes(p) && cats.has(p.category)) ranked.push(p);
    }
  }
  return ranked.slice(0, limit);
}
