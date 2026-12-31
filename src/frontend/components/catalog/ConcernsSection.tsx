'use client';

import React from 'react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { groupByConcern } from '@/frontend/lib/concerns';
import type { ShopFilter } from '@/frontend/lib/filters';
import { sized } from '@/frontend/lib/image';

interface ConcernsSectionProps {
  onFilter: (filter: ShopFilter) => void;
}

/** One tile per concern the catalog covers, pictured by a product made for it. */
export function ConcernsSection({ onFilter }: ConcernsSectionProps) {
  const { products } = useCatalog();
  const groups = groupByConcern(products);
  if (groups.length === 0) return null;

  return (
    <section className="concerns" id="concerns">
      <div className="container">
        <div className="sec-head">
          <h2 className="sec-title">Shop by concern</h2>
          <p className="sec-intro">Pick what you want to care for and see the products made for it.</p>
        </div>
        <div className="concern-grid">
          {groups.map((g) => {
            const lead = g.products[0];
            return (
              <button
                type="button"
                className="ctile"
                key={g.id}
                style={{ '--tint': lead.themeColor || '#9a9a9a' } as React.CSSProperties}
                onClick={() => onFilter({ kind: 'concern', id: g.id })}
              >
                <img src={sized(lead.image, 640)} alt="" loading="lazy" decoding="async" />
                <span className="ctile-label">{g.label}</span>
                <span className="ctile-count">
                  {g.products.length} product{g.products.length === 1 ? '' : 's'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
