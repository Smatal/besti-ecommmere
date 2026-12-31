'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useCart } from '@/frontend/context/CartContext';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { BrandWordmark } from '../common/BrandWordmark';
import { groupByConcern } from '@/frontend/lib/concerns';
import { ALL_PRODUCTS, filterToSearch, type ShopFilter } from '@/frontend/lib/filters';
import { sized } from '@/frontend/lib/image';

interface HeaderProps {
  /** Narrows the shop grid; only the home page passes this. */
  onFilter?: (filter: ShopFilter) => void;
}

type Menu = 'shop' | 'concerns' | null;

export function Header({ onFilter }: HeaderProps) {
  const { cartCount, openCart, closePdp, activePdpId, openPdp } = useCart();
  const { products, bundles, categories } = useCatalog();
  const pathname = usePathname();
  const router = useRouter();

  const [menu, setMenu] = useState<Menu>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [atTop, setAtTop] = useState(true);

  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isHome = pathname === '/' || pathname.startsWith('/products/');
  const concerns = useMemo(() => groupByConcern(products), [products]);

  // Re-rendered once after hydration so the overlay class is applied from the client's
  // own state, whatever the server HTML carried.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 24);
    onScroll();
    setMounted(true);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenu(null);
        setSearchOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(null);
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 40);
  }, [searchOpen]);

  const closeAll = () => {
    setMenu(null);
    setMobileOpen(false);
    setSearchOpen(false);
  };

  /** Goes to a section of the home page, optionally narrowing the shop grid first. */
  const goTo = (targetId: string, filter?: ShopFilter) => {
    closeAll();
    if (activePdpId) closePdp();

    if (pathname !== '/') {
      router.push(`/${filter ? filterToSearch(filter) : ''}#${targetId}`);
      return;
    }
    if (filter && onFilter) onFilter(filter);
    setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  const searchResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return { products: products.slice(0, 5), bundles: bundles.slice(0, 2) };
    return {
      products: products
        .filter((p) => `${p.name} ${p.subtitle} ${p.actives} ${p.categoryName} ${p.concern}`.toLowerCase().includes(trimmed))
        .slice(0, 6),
      bundles: bundles.filter((b) => `${b.title} ${b.subtitle} ${b.itemNames}`.toLowerCase().includes(trimmed)).slice(0, 3),
    };
  }, [query, products, bundles]);

  const overlay = isHome && atTop && !menu && !searchOpen && !mobileOpen;
  const headerClass = `site-header${overlay ? ' is-overlay' : ''}${mounted ? ' is-mounted' : ''}`;

  return (
    <header className={headerClass} ref={headerRef}>
      <div className="header-inner">
        {/* Left: navigation */}
        <nav className="main-nav" aria-label="Main navigation">
          <div className="nav-item">
            <button
              type="button"
              className="nav-link"
              aria-expanded={menu === 'shop'}
              aria-haspopup="menu"
              onClick={() => {
                setSearchOpen(false);
                setMenu((m) => (m === 'shop' ? null : 'shop'));
              }}
            >
              Shop
              <ChevronDown size={14} strokeWidth={2} className={`nav-chevron${menu === 'shop' ? ' is-open' : ''}`} aria-hidden />
            </button>
            {menu === 'shop' && (
              <div className="nav-menu" role="menu">
                <button type="button" role="menuitem" className="nav-menu-item" onClick={() => goTo('shop', ALL_PRODUCTS)}>
                  All products
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="menuitem"
                    className="nav-menu-item"
                    onClick={() => goTo('shop', { kind: 'category', id: c.id })}
                  >
                    {c.name}
                  </button>
                ))}
                <button type="button" role="menuitem" className="nav-menu-item" onClick={() => goTo('kits')}>
                  Routine kits
                </button>
              </div>
            )}
          </div>

          <div className="nav-item">
            <button
              type="button"
              className="nav-link"
              aria-expanded={menu === 'concerns'}
              aria-haspopup="menu"
              onClick={() => {
                setSearchOpen(false);
                setMenu((m) => (m === 'concerns' ? null : 'concerns'));
              }}
            >
              Concerns
              <ChevronDown size={14} strokeWidth={2} className={`nav-chevron${menu === 'concerns' ? ' is-open' : ''}`} aria-hidden />
            </button>
            {menu === 'concerns' && (
              <div className="nav-menu" role="menu">
                {concerns.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    role="menuitem"
                    className="nav-menu-item"
                    onClick={() => goTo('shop', { kind: 'concern', id: g.id })}
                  >
                    {g.label}
                  </button>
                ))}
                <button type="button" role="menuitem" className="nav-menu-item" onClick={() => goTo('routineFinder')}>
                  Build my routine
                </button>
              </div>
            )}
          </div>

          <a
            href="/#kits"
            className="nav-link"
            onClick={(e) => {
              e.preventDefault();
              goTo('kits');
            }}
          >
            Kits
          </a>
          <a
            href="/#about"
            className="nav-link"
            onClick={(e) => {
              e.preventDefault();
              goTo('about');
            }}
          >
            About
          </a>
        </nav>

        {/* Centre: wordmark */}
        <Link
          href="/"
          className="header-logo"
          aria-label="Bestie Cares home"
          onClick={(e) => {
            closeAll();
            if (pathname === '/') {
              e.preventDefault();
              if (activePdpId) closePdp();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        >
          <BrandWordmark />
        </Link>

        {/* Right: utilities */}
        <div className="header-actions">
          <Link href="/contact" className="nav-link header-contact" onClick={() => closePdp()}>
            Contact
          </Link>
          <button
            type="button"
            className={`header-icon-btn${searchOpen ? ' is-active' : ''}`}
            onClick={() => {
              setMenu(null);
              setMobileOpen(false);
              setSearchOpen((v) => !v);
            }}
            aria-label="Search products"
            aria-expanded={searchOpen}
          >
            <Search size={19} strokeWidth={1.7} />
          </button>
          <Link href="/track-order" className="header-icon-btn" aria-label="Track your order" onClick={closeAll}>
            <User size={19} strokeWidth={1.7} />
          </Link>
          <button
            type="button"
            className="header-icon-btn header-cart-btn"
            onClick={() => {
              closeAll();
              openCart();
            }}
            aria-label={`Open cart, ${cartCount} items`}
          >
            <ShoppingBag size={19} strokeWidth={1.7} />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </button>
          <button
            type="button"
            className="header-icon-btn mobile-menu-toggle"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => {
              setSearchOpen(false);
              setMenu(null);
              setMobileOpen((v) => !v);
            }}
          >
            {mobileOpen ? <X size={21} strokeWidth={1.8} /> : <Menu size={21} strokeWidth={1.8} />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="header-panel header-search-panel">
          <div className="container">
            <div className="header-search-box">
              <Search size={18} strokeWidth={1.8} className="header-search-icon" aria-hidden />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sunscreen, vitamin C, kojic acid, hair care…"
                className="header-search-input"
                aria-label="Search products"
              />
              <button type="button" className="header-search-close" onClick={() => setSearchOpen(false)} aria-label="Close search">
                <X size={18} strokeWidth={1.8} />
              </button>
            </div>

            <div className="header-search-results">
              {searchResults.products.length === 0 && searchResults.bundles.length === 0 ? (
                <div className="header-search-empty">
                  Nothing matched &ldquo;{query}&rdquo;. Try an ingredient, or{' '}
                  <button type="button" className="text-link" onClick={() => goTo('routineFinder')}>
                    build a routine
                  </button>
                  .
                </div>
              ) : (
                <>
                  {searchResults.products.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      className="header-search-result"
                      onClick={() => {
                        setSearchOpen(false);
                        if (pathname === '/') openPdp(product.id);
                        else router.push(`/products/${product.id}`);
                      }}
                    >
                      <img src={sized(product.image, 128)} alt="" className="header-search-thumb" loading="lazy" />
                      <span className="header-search-meta">
                        <strong>{product.name}</strong>
                        <span>{product.subtitle}</span>
                      </span>
                      <span className="header-search-price">₹{product.singlePrice}</span>
                    </button>
                  ))}
                  {searchResults.bundles.map((bundle) => (
                    <button key={bundle.id} type="button" className="header-search-result" onClick={() => goTo('kits')}>
                      <span className="header-search-kit">Kit</span>
                      <span className="header-search-meta">
                        <strong>{bundle.title}</strong>
                        <span>{bundle.itemNames}</span>
                      </span>
                      <span className="header-search-price">₹{bundle.price}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {mobileOpen && (
        <div className="header-panel mobile-nav-panel">
          <div className="container mobile-nav-links">
            <button type="button" className="mobile-nav-link" onClick={() => goTo('shop', ALL_PRODUCTS)}>
              Shop all products
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className="mobile-nav-link mobile-nav-sub"
                onClick={() => goTo('shop', { kind: 'category', id: c.id })}
              >
                {c.name}
              </button>
            ))}
            <button type="button" className="mobile-nav-link" onClick={() => goTo('concerns')}>
              Shop by concern
            </button>
            <button type="button" className="mobile-nav-link" onClick={() => goTo('kits')}>
              Routine kits
            </button>
            <button type="button" className="mobile-nav-link" onClick={() => goTo('routineFinder')}>
              Build my routine
            </button>
            <button type="button" className="mobile-nav-link" onClick={() => goTo('about')}>
              About Bestie Cares
            </button>
            <Link href="/track-order" className="mobile-nav-link" onClick={closeAll}>
              Track your order
            </Link>
            <Link href="/contact" className="mobile-nav-link" onClick={closeAll}>
              Contact us
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
