'use client';

import React from 'react';
import { Sparkle } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';

interface CategoryTickerProps {
  onSelect: (categoryId: string) => void;
}

/** A slowly scrolling strip of the catalog's categories, each a shortcut into the shop grid. */
export function CategoryTicker({ onSelect }: CategoryTickerProps) {
  const { categories } = useCatalog();
  if (categories.length === 0) return null;

  // Repeat until the strip is long enough to loop seamlessly.
  const copies = Math.max(2, Math.ceil(12 / categories.length));

  return (
    <div className="ticker" aria-label="Shop by category">
      <div className="ticker-track" style={{ '--copies': copies } as React.CSSProperties}>
        {Array.from({ length: copies }).map((_, copy) => (
          <div className="ticker-set" key={copy} aria-hidden={copy > 0}>
            {categories.map((c) => (
              <React.Fragment key={`${copy}-${c.id}`}>
                <button type="button" className="ticker-item" tabIndex={copy > 0 ? -1 : 0} onClick={() => onSelect(c.id)}>
                  {c.name}
                </button>
                <Sparkle size={13} strokeWidth={1.6} className="ticker-sep" aria-hidden />
              </React.Fragment>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
