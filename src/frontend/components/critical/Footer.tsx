'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Banknote, CreditCard, Smartphone } from 'lucide-react';
import { useCart } from '@/frontend/context/CartContext';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { BrandWordmark } from '../common/BrandWordmark';
import { ALL_PRODUCTS, filterToSearch, type ShopFilter } from '@/frontend/lib/filters';

interface FooterProps {
  onFilter?: (filter: ShopFilter) => void;
}

export function Footer({ onFilter }: FooterProps) {
  const { closePdp } = useCart();
  const { checkoutConfig, categories } = useCatalog();
  const pathname = usePathname();
  const router = useRouter();

  const goTo = (targetId: string, filter?: ShopFilter) => {
    closePdp();
    if (pathname !== '/') {
      router.push(`/${filter ? filterToSearch(filter) : ''}#${targetId}`);
      return;
    }
    if (filter && onFilter) onFilter(filter);
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const sectionLink = (label: string, targetId: string, filter?: ShopFilter) => (
    <li>
      <a
        href={`/${filter ? filterToSearch(filter) : ''}#${targetId}`}
        onClick={(e) => {
          e.preventDefault();
          goTo(targetId, filter);
        }}
      >
        {label}
      </a>
    </li>
  );

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <BrandWordmark size="lg" />
            <p>
              More than skincare, it&rsquo;s Bestie Care. Gentle formulations matched to your skin type, sensitivity and
              concern, so you find the care that suits you best.
            </p>
            <p className="footer-trust">Dermatologically tested · Cruelty-free · Made in India</p>
          </div>

          <div className="footer-col">
            <h4>Shop</h4>
            <ul className="footer-links">
              {sectionLink('All products', 'shop', ALL_PRODUCTS)}
              {categories.map((c) => (
                <React.Fragment key={c.id}>{sectionLink(c.name, 'shop', { kind: 'category', id: c.id })}</React.Fragment>
              ))}
              {sectionLink('Routine kits', 'kits')}
            </ul>
          </div>

          <div className="footer-col">
            <h4>Help</h4>
            <ul className="footer-links">
              {sectionLink('Build my routine', 'routineFinder')}
              {sectionLink('Shop by concern', 'concerns')}
              <li>
                <Link href="/track-order" onClick={() => closePdp()}>
                  Track your order
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" onClick={() => closePdp()}>
                  Delivery &amp; returns
                </Link>
              </li>
              <li>
                <Link href="/contact" onClick={() => closePdp()}>
                  Contact us
                </Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Payment</h4>
            <p className="footer-note">
              {checkoutConfig.razorpayEnabled
                ? 'Pay by UPI, card or Cash on Delivery.'
                : 'Cash on Delivery across India. Pay by cash or UPI at your door.'}
            </p>
            <div className="footer-pay">
              {checkoutConfig.codEnabled && (
                <span className="footer-pay-pill">
                  <Banknote size={15} strokeWidth={1.8} /> Cash on Delivery
                </span>
              )}
              {checkoutConfig.razorpayEnabled && (
                <>
                  <span className="footer-pay-pill">
                    <Smartphone size={15} strokeWidth={1.8} /> UPI
                  </span>
                  <span className="footer-pay-pill">
                    <CreditCard size={15} strokeWidth={1.8} /> Cards
                  </span>
                </>
              )}
            </div>
            <p className="footer-note">
              Free delivery on orders above ₹{checkoutConfig.freeShippingThreshold}.
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Bestie Cares. All rights reserved.</span>
          <nav className="footer-legal" aria-label="Policies">
            <Link href="/terms">Terms &amp; Conditions</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/refund-policy">Refund &amp; Cancellation</Link>
          </nav>
          <span>Love · Care · Compassion · Trust</span>
        </div>
      </div>
    </footer>
  );
}
