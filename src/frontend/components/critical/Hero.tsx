'use client';

import React from 'react';
import { ArrowRight, ShoppingCart } from 'lucide-react';
import { BrandMedallion } from '../common/BrandMedallion';
import { BrandHeartIcon } from '../common/BrandHeartIcon';

export function Hero() {
  const scrollToShop = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById('bestsellers')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="hero-section hero-editorial-stage" aria-label="Bestie Cares Featured Collection">
      {/* Subtle Sunlit Rays & Studio Surface Glow */}
      <div className="hero-sun-rays" aria-hidden="true" />
      <div className="hero-surface-horizon" aria-hidden="true" />

      <div className="hero-stage-shell">
        {/* Left Portrait: Sunlit Skincare Model */}
        <div className="hero-stage-left">
          <img
            src="/hero/hero-model.jpg"
            alt="Glowing healthy skin — Bestie Cares skincare"
            className="hero-model-img"
            loading="eager"
          />
        </div>

        {/* Center Lockup: Medallion Logo, Tagline, Headline & Primary CTA */}
        <div className="hero-stage-center">
          <div className="hero-medallion-frame">
            <BrandMedallion size={172} className="hero-medallion-svg" />
          </div>

          <div className="hero-brand-tagline-block">
            <div className="hero-tagline-divider">
              <span className="hero-rule" aria-hidden="true" />
              <span className="hero-tagline-copy">Love, Care, Compassion, Trust</span>
              <span className="hero-rule" aria-hidden="true" />
            </div>
            <div className="hero-heart-divider" aria-hidden="true">
              <span className="hero-rule hero-rule-short" />
              <BrandHeartIcon size={13} />
              <span className="hero-rule hero-rule-short" />
            </div>
          </div>

          <h1 className="hero-mockup-title">
            <span className="hero-title-serif">Your Skin &amp; Hair&apos;s</span>
            <span className="hero-title-script-wrap">
              <span className="hero-title-script">Best Friend</span>
              <svg
                className="hero-script-flourish"
                viewBox="0 0 360 66"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="heroFlourishGrad" x1="12" y1="54" x2="345" y2="12" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#cf9532" />
                    <stop offset="55%" stopColor="#aa6d17" />
                    <stop offset="100%" stopColor="#d19837" />
                  </linearGradient>
                </defs>
                <path
                  d="M12 52 C110 42, 232 37, 306 41 C312 41, 317 40, 320 38 C306 27, 301 16, 310 10 C317 5, 324 10, 327 17 C331 9, 339 5, 346 11 C354 17, 346 31, 320 39"
                  stroke="url(#heroFlourishGrad)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </h1>

          <a href="#bestsellers" className="hero-shop-cta" onClick={scrollToShop}>
            <ShoppingCart size={18} strokeWidth={2} aria-hidden="true" />
            <span>Shop Now</span>
            <ArrowRight size={17} strokeWidth={2.2} aria-hidden="true" />
          </a>
        </div>

        {/* Right Stage: Travertine Stone Plinth & Bestie Cares Skincare Collection */}
        <div className="hero-stage-right">
          <img
            src="/hero/hero-products.jpg"
            alt="Bestie Cares collection featuring Glycolic Acid Face Wash, Aqua Gel Sunscreen SPF 50+, Tinted Sunscreen, Moisturizer Lotion, and 30 ml Face Serums"
            className="hero-products-img"
            loading="eager"
          />
        </div>
      </div>
    </section>
  );
}
