'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Header } from '@/frontend/components/critical/Header';
import { Hero } from '@/frontend/components/critical/Hero';
import { Footer } from '@/frontend/components/critical/Footer';
import { CategoryTicker } from '@/frontend/components/catalog/CategoryTicker';
import { NewArrivalsSection } from '@/frontend/components/catalog/NewArrivalsSection';
import { CategoriesSection } from '@/frontend/components/catalog/CategoriesSection';
import { AboutSection } from '@/frontend/components/catalog/AboutSection';
import { BestsellersBanner } from '@/frontend/components/catalog/BestsellersBanner';
import { ShopSection } from '@/frontend/components/catalog/ShopSection';
import { KitsSection } from '@/frontend/components/catalog/KitsSection';
import { OffersStrip } from '@/frontend/components/catalog/OffersStrip';
import { RoutineFinderSection } from '@/frontend/components/catalog/RoutineFinderSection';
import { ConcernsSection } from '@/frontend/components/catalog/ConcernsSection';
import { SpotlightSection } from '@/frontend/components/catalog/SpotlightSection';
import { FaqSection } from '@/frontend/components/catalog/FaqSection';
import { HelpSection } from '@/frontend/components/catalog/HelpSection';
import { ALL_PRODUCTS, filterFromSearch, type ShopFilter } from '@/frontend/lib/filters';

export function StorefrontView() {
  const [filter, setFilter] = useState<ShopFilter>(ALL_PRODUCTS);

  useEffect(() => {
    try {
      setFilter(filterFromSearch(new URLSearchParams(window.location.search)));
    } catch {
      // ignore URL parsing errors
    }
  }, []);

  /** Narrows the shop grid and brings it into view. */
  const shopFor = useCallback((next: ShopFilter) => {
    setFilter(next);
    setTimeout(() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }), 40);
  }, []);

  return (
    <>
      <Header onFilter={shopFor} />
      <main id="storefrontHomeView">
        <Hero />
        <CategoryTicker onSelect={(id) => shopFor({ kind: 'category', id })} />
        <NewArrivalsSection />
        <CategoriesSection onFilter={shopFor} />
        <AboutSection />
        <BestsellersBanner />
        <ShopSection filter={filter} onFilter={setFilter} />
        <OffersStrip />
        <KitsSection />
        <RoutineFinderSection />
        <ConcernsSection onFilter={shopFor} />
        <SpotlightSection />
        <FaqSection />
        <HelpSection />
      </main>
      <Footer onFilter={shopFor} />
    </>
  );
}
