'use client';

import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { ProductCard } from './ProductCard';
import { concernLabel } from '@/frontend/lib/concerns';
import { ALL_PRODUCTS, matchesFilter, sameFilter, type ShopFilter } from '@/frontend/lib/filters';

type Sort = 'featured' | 'price-asc' | 'price-desc' | 'rating';

interface ShopSectionProps {
  filter: ShopFilter;
  onFilter: (filter: ShopFilter) => void;
}

/** The full catalog grid with category chips and a sort menu. */
export function ShopSection({ filter, onFilter }: ShopSectionProps) {
  const { products, categories } = useCatalog();
  const [sort, setSort] = useState<Sort>('featured');

  const shown = useMemo(() => {
    const list = products.filter((p) => matchesFilter(p, filter));
    switch (sort) {
      case 'price-asc':
        return [...list].sort((a, b) => a.singlePrice - b.singlePrice);
      case 'price-desc':
        return [...list].sort((a, b) => b.singlePrice - a.singlePrice);
      case 'rating':
        return [...list].sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
      default:
        return list;
    }
  }, [products, filter, sort]);

  return (
    <section className="shop" id="shop">
      <div className="container">
        <div className="shop-head">
          <div>
            <h2 className="sec-title">Shop</h2>
            <p className="sec-intro">
              Showing {shown.length} of {products.length} products
            </p>
          </div>
          <label className="shop-sort">
            <span>Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Top rated</option>
            </select>
          </label>
        </div>

        <div className="chips" role="tablist" aria-label="Filter by category">
          <button
            type="button"
            role="tab"
            aria-selected={filter.kind === 'all'}
            className={`chip${filter.kind === 'all' ? ' is-on' : ''}`}
            onClick={() => onFilter(ALL_PRODUCTS)}
          >
            All
          </button>
          {categories.map((c) => {
            const f: ShopFilter = { kind: 'category', id: c.id };
            const on = sameFilter(filter, f);
            return (
              <button key={c.id} type="button" role="tab" aria-selected={on} className={`chip${on ? ' is-on' : ''}`} onClick={() => onFilter(f)}>
                {c.name}
              </button>
            );
          })}
          {filter.kind === 'concern' && (
            <button type="button" className="chip is-on chip-clear" onClick={() => onFilter(ALL_PRODUCTS)}>
              {concernLabel(filter.id)}
              <X size={13} strokeWidth={2} aria-hidden />
            </button>
          )}
        </div>

        {shown.length > 0 ? (
          <div className="pgrid">
            {shown.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="shop-empty">
            <p>No products here yet.</p>
            <button type="button" className="btn btn-dark btn-sm" onClick={() => onFilter(ALL_PRODUCTS)}>
              Show all products
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
