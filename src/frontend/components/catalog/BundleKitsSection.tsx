'use client';

import React from 'react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { useCart } from '@/frontend/context/CartContext';
import { Gift, ShoppingBag } from 'lucide-react';
import { OfferTags } from './OfferTags';

export function BundleKitsSection() {
  const { bundles, getProductById } = useCatalog();
  const { addBundleToCart } = useCart();

  return (
    <section className="section-padding bundle-kits-section" id="bundles">
      <div className="container">
        <div className="section-header">
          <span className="section-subhead">One Bestie. One Skin Concern. One Right Combination.</span>
          <h2 className="section-title">Skin Concern-Based Routine Kits</h2>
          <p className="section-description">
            Complete routines put together for one concern each, at a better price than buying the
            products separately.
          </p>
        </div>

        <div className="bundle-kits-grid" id="bundleKitsGrid">
          {bundles.map((bundle) => {
            const productImgs = bundle.items
              .map((id) => getProductById(id)?.image)
              .filter(Boolean) as string[];

            return (
              <div className="bundle-kit-card" key={bundle.id}>
                <div className="bundle-kit-media">
                  {bundle.badge && <div className="bundle-kit-badge">{bundle.badge}</div>}
                  <div className="bundle-kit-thumbnails">
                    {productImgs.map((img, i) => (
                      <React.Fragment key={i}>
                        <img
                          src={img}
                          alt="Kit product"
                          className="bundle-thumb"
                          loading="lazy"
                        />
                        {i < productImgs.length - 1 && <span className="bundle-plus">+</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div className="bundle-kit-body">
                  <h3 className="bundle-kit-title">{bundle.title}</h3>
                  <p className="bundle-kit-subtitle">{bundle.subtitle}</p>
                  <OfferTags itemId={bundle.id} compact />
                  <div className="bundle-kit-item-pills">
                    {bundle.itemNames.split(' + ').map((name, idx) => (
                      <span className="bundle-item-pill" key={idx}>
                        {name}
                      </span>
                    ))}
                  </div>

                  {bundle.freebie && (
                    <div className="bundle-kit-freebie-tag" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Gift size={16} strokeWidth={2.2} color="var(--gold-primary)" />
                      <span>
                        Includes <strong>{bundle.freebie}</strong>
                      </span>
                    </div>
                  )}

                  <div className="bundle-kit-pricing">
                    <div className="bundle-price-col">
                      <span className="bundle-curr-price">
                        ₹{bundle.price.toLocaleString('en-IN')}
                      </span>
                      <span className="bundle-mrp">₹{bundle.mrp.toLocaleString('en-IN')}</span>
                      <span className="bundle-savings-badge">{bundle.savings}</span>
                    </div>
                    <button
                      className="btn btn-gold"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                      onClick={() => addBundleToCart(bundle.id)}
                    >
                      <ShoppingBag size={17} strokeWidth={2.2} />
                      <span>Add Complete Routine</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

