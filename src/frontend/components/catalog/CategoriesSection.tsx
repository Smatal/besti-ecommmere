'use client';

import React, { useState } from 'react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { useCart } from '@/frontend/context/CartContext';
import { ALL_PRODUCTS, normaliseCategory, type ShopFilter } from '@/frontend/lib/filters';
import { sized } from '@/frontend/lib/image';

interface CategoriesSectionProps {
  onFilter: (filter: ShopFilter) => void;
}

/** A preview card of the hovered category's product on the left, the catalog's categories on the right. */
export function CategoriesSection({ onFilter }: CategoriesSectionProps) {
  const { categories, products } = useCatalog();
  const { openPdp } = useCart();
  const [activeId, setActiveId] = useState<string | null>(categories[0]?.id ?? null);

  if (categories.length === 0) return null;

  const inCategory = (id: string) => products.filter((p) => normaliseCategory(p.category) === id);
  const activeCategory = categories.find((c) => c.id === activeId) ?? categories[0];
  const active = inCategory(activeCategory.id);
  const preview = active[0];
  const blurb =
    active.length > 0
      ? active
          .slice(0, 3)
          .map((p) => p.name)
          .join(', ') + (active.length > 3 ? ` and ${active.length - 3} more` : '')
      : 'New products coming soon.';

  return (
    <section className="cats" id="categories">
      <div className="cats-grid">
        {preview ? (
          <button
            type="button"
            className="cats-preview"
            style={{ '--tint': preview.themeColor || '#9a9a9a' } as React.CSSProperties}
            onClick={() => openPdp(preview.id)}
            aria-label={`View ${preview.name}`}
          >
            <span className="cats-preview-img">
              <img src={sized(preview.image, 640)} alt="" loading="lazy" decoding="async" />
            </span>
            <span className="cats-preview-cap">
              <span className="cats-preview-eyebrow">{activeCategory.name}</span>
              <span className="cats-preview-name">{preview.name}</span>
              {preview.subtitle && <span className="cats-preview-sub">{preview.subtitle}</span>}
              {preview.volume && <span className="cats-preview-meta">{preview.volume}</span>}
              <span className="cats-preview-price">
                ₹{preview.singlePrice.toLocaleString('en-IN')}
                {preview.singleMrp > preview.singlePrice && (
                  <s>₹{preview.singleMrp.toLocaleString('en-IN')}</s>
                )}
              </span>
              <span className="cats-preview-link">View product</span>
            </span>
          </button>
        ) : (
          <div className="cats-preview cats-preview-empty" aria-hidden="true" />
        )}
        <div className="cats-panel">
          <div className="cats-copy">
            <span className="eyebrow">Shop by category</span>
            <ul className="cats-list">
              {categories.map((c) => {
                const isActive = c.id === activeCategory.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      className={`cats-item${isActive ? ' is-active' : ''}`}
                      onMouseEnter={() => setActiveId(c.id)}
                      onFocus={() => setActiveId(c.id)}
                      onClick={() => onFilter({ kind: 'category', id: c.id })}
                    >
                      <span className="cats-name">{c.name}</span>
                      <span className="cats-count">{inCategory(c.id).length}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="cats-blurb" aria-live="polite">{blurb}</p>
            <button type="button" className="btn btn-dark" onClick={() => onFilter(ALL_PRODUCTS)}>
              All products
            </button>
          </div>

        </div>
      </div>
    </section>
  );
}
