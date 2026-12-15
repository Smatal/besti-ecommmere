'use client';

import React, { useState } from 'react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { ALL_PRODUCTS, normaliseCategory, type ShopFilter } from '@/frontend/lib/filters';

interface CategoriesSectionProps {
  onFilter: (filter: ShopFilter) => void;
}

/** Portrait on the left, the catalog's categories on the right; hovering one shows what it holds. */
export function CategoriesSection({ onFilter }: CategoriesSectionProps) {
  const { categories, products } = useCatalog();
  const [activeId, setActiveId] = useState<string | null>(categories[0]?.id ?? null);

  if (categories.length === 0) return null;

  const inCategory = (id: string) => products.filter((p) => normaliseCategory(p.category) === id);
  const active = activeId ? inCategory(activeId) : [];
  const preview = active[0];

  return (
    <section className="cats" id="categories">
      <div className="cats-grid">
        <div className="cats-media">
          <img src="/hero/hero-model.jpg" alt="" loading="lazy" />
        </div>
        <div className="cats-panel">
          {preview && (
            <div className="cats-preview" style={{ '--tint': preview.themeColor || '#9a9a9a' } as React.CSSProperties}>
              <img src={preview.image} alt={preview.name} loading="lazy" />
            </div>
          )}
          <span className="eyebrow">Categories</span>
          <ul className="cats-list">
            {categories.map((c) => {
              const items = inCategory(c.id);
              const isActive = c.id === activeId;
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
                    {isActive && items.length > 0 && (
                      <span className="cats-blurb">
                        {items
                          .slice(0, 3)
                          .map((p) => p.name)
                          .join(', ')}
                        {items.length > 3 ? ` and ${items.length - 3} more` : ''}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="btn btn-dark" onClick={() => onFilter(ALL_PRODUCTS)}>
            All products
          </button>
        </div>
      </div>
    </section>
  );
}
