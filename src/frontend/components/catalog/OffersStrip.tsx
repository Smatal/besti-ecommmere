'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';

/** Whole-order coupons that are live right now, as tap-to-copy tickets. Hidden when there are none. */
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
        <div className="offers-head">
          <span className="eyebrow">Offers</span>
          <h2 className="offers-title">Codes you can use today</h2>
          <p className="offers-sub">Tap a code to copy it, then apply it at checkout.</p>
        </div>
        <div className="offers-list">
          {featuredCoupons.map((c) => {
            // The label reads "CODE (10% OFF)"; keep only the benefit part.
            const benefit = c.label.replace(c.code, '').replace(/^[\s(]+|[\s)]+$/g, '');
            const isCopied = copied === c.code;
            return (
              <button
                key={c.code}
                type="button"
                className={`offer-coupon${isCopied ? ' is-copied' : ''}`}
                onClick={() => copy(c.code)}
                aria-label={`Copy code ${c.code}, ${benefit}`}
              >
                <span className="offer-coupon-value">{benefit}</span>
                <span className="offer-coupon-body">
                  <span className="offer-coupon-code">{c.code}</span>
                  <span className="offer-coupon-min">
                    {c.minOrderValue > 0 ? `Min. order ₹${c.minOrderValue.toLocaleString('en-IN')}` : 'On any order'}
                  </span>
                </span>
                <span className="offer-coupon-copy">
                  {isCopied ? <Check size={13} strokeWidth={2.4} aria-hidden /> : <Copy size={13} strokeWidth={2} aria-hidden />}
                  {isCopied ? 'Copied' : 'Copy'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
