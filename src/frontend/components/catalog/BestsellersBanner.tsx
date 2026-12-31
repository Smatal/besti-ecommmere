'use client';

import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { useCart } from '@/frontend/context/CartContext';
import { sized } from '@/frontend/lib/image';

/**
 * Where each product sits on /hero/hero-products.jpg, as a percentage of its width and
 * height. A marker is only drawn when the product is in the catalog.
 */
const HOTSPOTS: { id: string; x: number; y: number }[] = [
  // Markers sit on plain parts of each pack (caps, pumps, volume text), never on the logo.
  { id: 'glycolic', x: 41, y: 26 },
  { id: 'sunscreen', x: 57, y: 23 },
  { id: 'tinted', x: 73.1, y: 28 },
  { id: 'lotion', x: 87.4, y: 17 },
  { id: 'niacinamide', x: 46.5, y: 84.5 },
  { id: 'vitaminc', x: 55.4, y: 84.5 },
  { id: 'kojic', x: 64.4, y: 84.5 },
  { id: 'collagen', x: 73.3, y: 84.5 },
  { id: 'antiacne', x: 82.3, y: 84.5 },
];

export function BestsellersBanner() {
  const { getProductById } = useCatalog();
  const { openPdp } = useCart();
  const [open, setOpen] = useState<string | null>(null);

  const spots = HOTSPOTS.map((h) => ({ ...h, product: getProductById(h.id) })).filter((h) => h.product);
  if (spots.length === 0) return null;

  return (
    <section className="spots" aria-label="Bestsellers">
      <div className="spots-grid">
        <div className="spots-copy">
          <h2 className="sec-title">Bestsellers</h2>
          <p>
            Face washes, serums, sunscreens and moisturisers for Indian skin. Tap a product to see what it does and
            what it costs.
          </p>
          <a
            href="#shop"
            className="btn btn-light"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Shop now
          </a>
        </div>

        <div className="spots-stage" onClick={() => setOpen(null)} role="presentation">
          <img src={sized('/hero/hero-products.jpg', 1600)} alt="The Bestie Cares collection" loading="lazy" decoding="async" />
          {spots.map(({ id, x, y, product }) => {
            const p = product!;
            const isOpen = open === id;
            const flip = x > 60;
            return (
              <div className={`spot${isOpen ? ' is-open' : ''}${flip ? ' is-flipped' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} key={id}>
                <button
                  type="button"
                  className="spot-dot"
                  aria-label={isOpen ? `Close ${p.name}` : `Show ${p.name}`}
                  aria-expanded={isOpen}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(isOpen ? null : id);
                  }}
                >
                  {isOpen ? <X size={12} strokeWidth={2.2} /> : <Plus size={12} strokeWidth={2.2} />}
                </button>
                {isOpen && (
                  <div className="spot-card" onClick={(e) => e.stopPropagation()} role="presentation">
                    <img src={sized(p.image, 256)} alt="" loading="lazy" decoding="async" />
                    <div className="spot-card-info">
                      <strong>{p.name}</strong>
                      <span>₹{p.singlePrice.toLocaleString('en-IN')}</span>
                    </div>
                    <button type="button" className="btn btn-dark btn-xs" onClick={() => openPdp(p.id)}>
                      View
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
