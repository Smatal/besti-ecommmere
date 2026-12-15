'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, PackageSearch, Phone } from 'lucide-react';
import { useCatalog } from '@/frontend/context/CatalogContext';

/** Ways to reach the store, from the checkout settings. */
export function HelpSection() {
  const { checkoutConfig } = useCatalog();
  const phoneHref = `tel:${checkoutConfig.supportPhone.replace(/[^\d+]/g, '')}`;

  return (
    <section className="help">
      <div className="container help-grid">
        <div className="help-copy">
          <span className="eyebrow">We&rsquo;re here</span>
          <h2 className="sec-title">Not sure what suits your skin?</h2>
          <p>
            Use the routine finder above, or write to us with your skin type and concern and we&rsquo;ll suggest a
            combination.
          </p>
        </div>
        <div className="help-cards">
          <a href={`mailto:${checkoutConfig.supportEmail}`} className="help-card">
            <Mail size={20} strokeWidth={1.6} aria-hidden />
            <strong>Email us</strong>
            <span>{checkoutConfig.supportEmail}</span>
          </a>
          <a href={phoneHref} className="help-card">
            <Phone size={20} strokeWidth={1.6} aria-hidden />
            <strong>Call us</strong>
            <span>{checkoutConfig.supportPhone}</span>
          </a>
          <Link href="/track-order" className="help-card">
            <PackageSearch size={20} strokeWidth={1.6} aria-hidden />
            <strong>Track an order</strong>
            <span>Order ID and mobile number</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
