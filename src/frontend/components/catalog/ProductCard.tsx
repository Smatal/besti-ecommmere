'use client';

import React from 'react';
import { Eye } from 'lucide-react';
import type { Product } from '@/shared/types/product';
import { useCart } from '@/frontend/context/CartContext';
import { OfferTags } from './OfferTags';
import { Stars } from '../common/Stars';
import { sized } from '@/frontend/lib/image';

interface ProductCardProps {
  product: Product;
}

/** "HERO BESTSELLER" -> "Hero bestseller" */
function sentence(text: string): string {
  const t = text.trim().toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function ProductCard({ product }: ProductCardProps) {
  const { openPdp, addToCart, selectedPack, setSelectedPackForProduct } = useCart();

  const pack = selectedPack[product.id] || 'single';
  const isDuo = pack === 'duo';
  const price = isDuo ? product.duoPrice : product.singlePrice;
  const mrp = isDuo ? product.duoMrp : product.singleMrp;
  const duoSaving =
    product.duoMrp && product.duoPrice && product.duoMrp > product.duoPrice
      ? Math.round(((product.duoMrp - product.duoPrice) / product.duoMrp) * 100)
      : 0;

  // A running no-code offer is shown the way a sale is; the catalog badge otherwise.
  const badge = product.offer ? 'Sale' : product.badge ? sentence(product.badge) : '';

  return (
    <article className="pcard" data-id={product.id}>
      <div
        className="pcard-media"
        style={{ '--tint': product.themeColor || '#9a9a9a' } as React.CSSProperties}
        onClick={() => openPdp(product.id)}
        role="presentation"
      >
        {badge && <span className="pcard-badge">{badge}</span>}
        <img src={sized(product.image, 640)} alt={product.name} className="pcard-img" loading="lazy" decoding="async" />
        <button
          type="button"
          className="pcard-quick"
          onClick={(e) => {
            e.stopPropagation();
            openPdp(product.id);
          }}
          aria-label={`Quick view ${product.name}`}
        >
          <Eye size={15} strokeWidth={1.8} />
          <span>Quick view</span>
        </button>
      </div>

      <div className="pcard-body">
        <h3 className="pcard-name">
          <button type="button" onClick={() => openPdp(product.id)}>
            {product.name}
          </button>
        </h3>
        {product.volume && <span className="pcard-volume">{product.volume}</span>}

        <div className="pcard-price">
          <span className={`pcard-now${product.offer ? ' is-sale' : ''}`}>₹{price.toLocaleString('en-IN')}</span>
          {mrp > price && <s className="pcard-was">₹{mrp.toLocaleString('en-IN')}</s>}
        </div>

        <OfferTags itemId={product.id} compact />

        {product.duoPrice > 0 && (
          <div className="pcard-packs" role="group" aria-label="Pack size">
            <button
              type="button"
              className={`pcard-pack${!isDuo ? ' is-on' : ''}`}
              onClick={() => setSelectedPackForProduct(product.id, 'single')}
            >
              1 pack
            </button>
            <button
              type="button"
              className={`pcard-pack${isDuo ? ' is-on' : ''}`}
              onClick={() => setSelectedPackForProduct(product.id, 'duo')}
            >
              Pack of 2{duoSaving > 0 ? ` · save ${duoSaving}%` : ''}
            </button>
          </div>
        )}

        <div className="pcard-foot">
          <button type="button" className="btn btn-dark btn-sm" onClick={() => addToCart(product.id, pack)}>
            Add to cart
          </button>
          {product.reviewsCount > 0 ? (
            <button
              type="button"
              className="pcard-rating"
              onClick={() => openPdp(product.id)}
              aria-label={`${product.rating} out of 5 from ${product.reviewsCount} reviews`}
            >
              <Stars value={product.rating} size={13} />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
