'use client';

import React from 'react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { Carousel } from '../common/Carousel';
import { ProductCard } from './ProductCard';

/** Products carrying the NEW badge first, then the rest of the catalog. */
export function NewArrivalsSection() {
  const { products } = useCatalog();
  if (products.length === 0) return null;

  const isNew = (badge: string | null | undefined) => (badge ?? '').trim().toLowerCase() === 'new';
  const ordered = [...products.filter((p) => isNew(p.badge)), ...products.filter((p) => !isNew(p.badge))].slice(0, 8);

  return (
    <Carousel title="New arrivals" id="new-arrivals" className="arrivals">
      {ordered.map((p) => (
        <div className="carousel-cell" key={p.id}>
          <ProductCard product={p} />
        </div>
      ))}
    </Carousel>
  );
}
