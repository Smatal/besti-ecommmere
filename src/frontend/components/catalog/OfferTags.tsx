'use client';

import React from 'react';
import { Tag } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';

interface OfferTagsProps {
  /** Product or kit id. */
  itemId: string;
  compact?: boolean;
}

/** Lists the active coupon offers that cover one product or kit. */
export function OfferTags({ itemId, compact = false }: OfferTagsProps) {
  const { getOffersFor } = useCatalog();
  const offers = getOffersFor(itemId);
  if (offers.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: compact ? '6px 0' : '12px 0' }}>
      {offers.map((o) => (
        <div
          key={o.code}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: compact ? '5px 8px' : '8px 12px',
            borderRadius: '8px',
            border: '1px dashed #15803d',
            background: '#f0fdf4',
            color: '#166534',
            fontSize: compact ? '0.74rem' : '0.85rem',
            lineHeight: 1.35,
          }}
        >
          <Tag size={compact ? 13 : 15} strokeWidth={2.2} style={{ flexShrink: 0 }} />
          <span>
            <strong>{o.benefit}</strong> with code <strong>{o.code}</strong>
            {o.minOrderValue > 0 && !compact && <> on orders above ₹{o.minOrderValue}</>}
          </span>
        </div>
      ))}
    </div>
  );
}
