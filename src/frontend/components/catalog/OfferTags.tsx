'use client';

import React, { useState } from 'react';
import { Check, Copy, Tag, Zap } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import type { ProductOffer } from '@/shared/types/store.types';
import type { LiveOffer } from '@/shared/types/product';

interface OfferTagsProps {
  /** Product or kit id. */
  itemId: string;
  /** Small chip for cards; the full ticket (with copy button) is for the product popup. */
  compact?: boolean;
}

const fmtEnd = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** The running no-code offer and the coupon offers that cover one product or kit. */
export function OfferTags({ itemId, compact = false }: OfferTagsProps) {
  const { getOffersFor, getProductById, getBundleById } = useCatalog();
  const offers = getOffersFor(itemId);
  const live = (getProductById(itemId) ?? getBundleById(itemId))?.offer;
  if (offers.length === 0 && !live) return null;

  if (compact) {
    return (
      <div className="offer-chips">
        {live && (
          <span className="offer-chip offer-chip-live" title={`${live.name}: ${live.label}, already in the price`}>
            <Zap size={12} strokeWidth={2.4} aria-hidden />
            <strong>{live.label}</strong>
            <span className="offer-chip-sep" aria-hidden>·</span>
            <span>{live.name}</span>
          </span>
        )}
        {offers.map((o) => (
          <span key={o.code} className="offer-chip" title={`Use code ${o.code} at checkout`}>
            <Tag size={12} strokeWidth={2.4} aria-hidden />
            <strong>{o.benefit}</strong>
            <span className="offer-chip-sep" aria-hidden>·</span>
            <span className="offer-chip-code">{o.code}</span>
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="offer-tickets">
      {live && <LiveOfferBanner offer={live} />}
      {offers.map((o) => (
        <OfferTicket key={o.code} offer={o} />
      ))}
    </div>
  );
}

function LiveOfferBanner({ offer }: { offer: LiveOffer }) {
  return (
    <div className="offer-ticket offer-ticket-live">
      <div className="offer-ticket-value">
        <Zap size={16} strokeWidth={2.2} aria-hidden />
        <span>{offer.label}</span>
      </div>
      <div className="offer-ticket-body">
        <span className="offer-ticket-text">
          <strong>{offer.name}</strong>: already taken off the price, no code needed
          {offer.endsAt && <> · ends {fmtEnd(offer.endsAt)}</>}
        </span>
      </div>
    </div>
  );
}

function OfferTicket({ offer }: { offer: ProductOffer }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(offer.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the code is still visible to type */
    }
  };

  return (
    <div className="offer-ticket">
      <div className="offer-ticket-value">
        <Tag size={16} strokeWidth={2.2} aria-hidden />
        <span>{offer.benefit}</span>
      </div>
      <div className="offer-ticket-body">
        <span className="offer-ticket-text">
          Use code <strong>{offer.code}</strong> at checkout
          {offer.minOrderValue > 0 && <> on orders above ₹{offer.minOrderValue}</>}
        </span>
        <button type="button" className="offer-ticket-copy" onClick={copy} aria-label={`Copy code ${offer.code}`}>
          {copied ? <Check size={14} strokeWidth={2.6} /> : <Copy size={14} strokeWidth={2.2} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}
