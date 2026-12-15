'use client';

import React, { useState } from 'react';
import { Check, Copy, Tag } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';

/** Whole-order coupons that are live right now. Hidden when there are none. */
export function OffersStrip() {
  const { featuredCoupons } = useCatalog();
  const [copied, setCopied] = useState<string | null>(null);
  if (featuredCoupons.length === 0) return null;

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      /* clipboard blocked: the code is still visible to type */
    }
  };

  return (
    <section className="offers" aria-label="Offers">
      <div className="container offers-inner">
        <span className="offers-title">
          <Tag size={16} strokeWidth={1.8} aria-hidden /> Offers
        </span>
        <div className="offers-list">
          {featuredCoupons.map((c) => {
            // The label reads "CODE (10% OFF)"; keep only the benefit part.
            const benefit = c.label.replace(c.code, '').replace(/^[\s(]+|[\s)]+$/g, '');
            return (
              <button
                key={c.code}
                type="button"
                className="offer-coupon"
                onClick={() => copy(c.code)}
                title={c.minOrderValue > 0 ? `On orders above ₹${c.minOrderValue}` : 'Use at checkout'}
              >
                <strong>{c.code}</strong>
                <span>{benefit}</span>
                {c.minOrderValue > 0 && <span className="offer-coupon-min">above ₹{c.minOrderValue}</span>}
                {copied === c.code ? <Check size={14} strokeWidth={2.4} aria-hidden /> : <Copy size={14} strokeWidth={2} aria-hidden />}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
