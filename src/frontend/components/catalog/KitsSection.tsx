'use client';

import React from 'react';
import { Gift } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { useCart } from '@/frontend/context/CartContext';
import { Carousel } from '../common/Carousel';
import { OfferTags } from './OfferTags';
import { sized } from '@/frontend/lib/image';

/** Routine kits: a few products for one concern at a kit price. */
export function KitsSection() {
  const { bundles, getProductById } = useCatalog();
  const { addBundleToCart, openPdp } = useCart();
  if (bundles.length === 0) return null;

  return (
    <Carousel
      title="Routine kits"
      id="kits"
      intro="One concern, one combination. Complete routines at a better price than buying the products one by one."
      className="kits"
    >
      {bundles.map((kit) => {
        const items = kit.items.map((id) => getProductById(id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
        return (
          <div className="carousel-cell carousel-cell-wide" key={kit.id}>
            <article className="kcard">
              <div className="kcard-media">
                {kit.badge && <span className="pcard-badge">{kit.badge.toLowerCase()}</span>}
                <div className={`kcard-shelf shelf-${Math.min(items.length, 5)}`}>
                  {items.slice(0, 5).map((p) => (
                    <button type="button" key={p.id} onClick={() => openPdp(p.id)} aria-label={`View ${p.name}`}>
                      <img src={sized(p.image, 256)} alt="" loading="lazy" decoding="async" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="kcard-body">
                <h3 className="kcard-title">{kit.title}</h3>
                <p className="kcard-sub">{kit.subtitle}</p>
                <p className="kcard-items">{kit.itemNames}</p>
                <OfferTags itemId={kit.id} compact />
                {kit.freebie && (
                  <p className="kcard-free">
                    <Gift size={14} strokeWidth={1.8} aria-hidden /> Includes {kit.freebie}
                  </p>
                )}
                <div className="kcard-foot">
                  <div className="kcard-price">
                    <span className="pcard-now">₹{kit.price.toLocaleString('en-IN')}</span>
                    {kit.mrp > kit.price && <s className="pcard-was">₹{kit.mrp.toLocaleString('en-IN')}</s>}
                    {kit.savings && <em className="kcard-save">{kit.savings}</em>}
                  </div>
                  <button type="button" className="btn btn-dark btn-sm" onClick={() => addBundleToCart(kit.id)}>
                    Add kit
                  </button>
                </div>
              </div>
            </article>
          </div>
        );
      })}
    </Carousel>
  );
}
