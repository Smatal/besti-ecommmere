'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCart } from '@/frontend/context/CartContext';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { BrandMedallion } from '../common/BrandMedallion';
import { ChevronDown, Menu, Search, ShoppingCart, User, X } from 'lucide-react';

interface HeaderProps {
  onSelectCategory?: (category: string) => void;
  activeCategory?: string;
}

const CONCERN_ITEMS = [
  { label: 'Sun Protection (SPF 50+)', category: 'sunscreen', targetId: 'bestsellers' },
  { label: 'Serums: Glow, Acne & Firming', category: 'serums', targetId: 'bestsellers' },
  { label: 'Cleansers & Barrier Lotion', category: 'cleansers', targetId: 'bestsellers' },
  { label: 'Scalp & Hair Care', category: 'haircare', targetId: 'bestsellers' },
  { label: 'All Skin & Hair Concerns', category: 'all', targetId: 'concerns' },
  { label: 'Build Your Routine', category: undefined, targetId: 'routineFinder' },
] as const;

export function Header({ onSelectCategory, activeCategory = 'all' }: HeaderProps) {
  const { cartCount, openCart, closePdp, activePdpId, openPdp } = useCart();
  const { products, bundles } = useCatalog();
  const pathname = usePathname();
  const router = useRouter();

  const [concernsOpen, setConcernsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');

  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setConcernsOpen(false);
        setSearchOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConcernsOpen(false);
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
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const navigateSection = (cat?: string, targetId?: string) => {
    setConcernsOpen(false);
    setMobileOpen(false);
    setSearchOpen(false);

    if (activePdpId) {
      closePdp();
    }

    if (pathname !== '/') {
      const search = cat && cat !== 'all' ? `?category=${encodeURIComponent(cat)}` : '';
      const hash = targetId ? `#${targetId}` : '';
      router.push(`/${search}${hash}`);
      return;
    }

    if (onSelectCategory && cat) {
      onSelectCategory(cat);
    }

    if (targetId) {
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  const searchResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return {
        products: products.slice(0, 5),
        bundles: bundles.slice(0, 2),
      };
    }

    return {
      products: products
        .filter((p) =>
          `${p.name} ${p.subtitle} ${p.actives} ${p.categoryName} ${p.concern}`
            .toLowerCase()
            .includes(trimmed)
        )
        .slice(0, 6),
      bundles: bundles
        .filter((b) =>
          `${b.title} ${b.subtitle} ${b.itemNames}`.toLowerCase().includes(trimmed)
        )
        .slice(0, 3),
    };
  }, [query, products, bundles]);

  return (
    <header className="site-header" ref={headerRef}>
      <div className="container header-inner">
        {/* Left Circular Medallion Logo */}
        <Link
          href="/"
          className="header-brand-badge"
          aria-label="Bestie Cares Home"
          onClick={(e) => {
            setConcernsOpen(false);
            setMobileOpen(false);
            if (pathname === '/') {
              e.preventDefault();
              if (activePdpId) closePdp();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        >
          <BrandMedallion size={46} compact className="header-medallion-svg" />
          <span className="sr-only">Bestie Cares</span>
        </Link>

        {/* Center Desktop Navigation */}
        <nav className="main-nav" aria-label="Main Navigation">
          <a
            href="/#bestsellers"
            className="nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigateSection('all', 'bestsellers');
            }}
          >
            Shop
          </a>

          <a
            href="/#about-us"
            className="nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigateSection(undefined, 'about-us');
            }}
          >
            About Us
          </a>

          <div className="nav-dropdown-wrap">
            <button
              type="button"
              className="nav-link nav-dropdown-trigger"
              aria-expanded={concernsOpen}
              aria-haspopup="menu"
              onClick={() => {
                setSearchOpen(false);
                setConcernsOpen((prev) => !prev);
              }}
            >
              <span>Skin &amp; Hair Concerns</span>
              <ChevronDown
                size={15}
                strokeWidth={2.2}
                className={`nav-chevron ${concernsOpen ? 'is-open' : ''}`}
                aria-hidden="true"
              />
            </button>

            {concernsOpen && (
              <div className="nav-concerns-menu" role="menu">
                {CONCERN_ITEMS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    className="nav-concerns-item"
                    onClick={() => navigateSection(item.category, item.targetId)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <a
            href="/#bundles"
            className="nav-link"
            onClick={(e) => {
              e.preventDefault();
              navigateSection('all', 'bundles');
            }}
          >
            Combos &amp; Offers
          </a>
        </nav>

        {/* Right Action Utilities */}
        <div className="header-actions">
          <button
            type="button"
            className={`header-icon-btn ${searchOpen ? 'is-active' : ''}`}
            onClick={() => {
              setConcernsOpen(false);
              setMobileOpen(false);
              setSearchOpen((prev) => !prev);
            }}
            aria-label="Search Products"
            aria-expanded={searchOpen}
            title="Search Formulations"
          >
            <Search size={20} strokeWidth={1.85} />
          </button>

          <Link
            href="/track-order"
            className="header-icon-btn"
            aria-label="Track Order"
            title="Track Your Order"
            onClick={() => {
              setConcernsOpen(false);
              setSearchOpen(false);
              setMobileOpen(false);
            }}
          >
            <User size={20} strokeWidth={1.85} />
          </Link>

          <button
            type="button"
            className="header-icon-btn header-cart-btn"
            id="cartToggleBtn"
            onClick={() => {
              setConcernsOpen(false);
              setSearchOpen(false);
              setMobileOpen(false);
              openCart();
            }}
            aria-label="Open Shopping Cart"
            title="Shopping Bag"
          >
            <ShoppingCart size={20} strokeWidth={1.85} />
            <span className="cart-count" id="cartCountBadge">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            className="header-icon-btn mobile-menu-toggle"
            aria-label={mobileOpen ? 'Close Menu' : 'Open Menu'}
            aria-expanded={mobileOpen}
            onClick={() => {
              setSearchOpen(false);
              setConcernsOpen(false);
              setMobileOpen((prev) => !prev);
            }}
          >
            {mobileOpen ? <X size={21} strokeWidth={2} /> : <Menu size={21} strokeWidth={2} />}
          </button>
        </div>
      </div>

      {/* Expandable Live Product Search Bar */}
      {searchOpen && (
        <div className="header-search-panel">
          <div className="container">
            <div className="header-search-box">
              <Search size={18} strokeWidth={2} className="header-search-icon" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sunscreen, vitamin c, kojic serum, hair care..."
                className="header-search-input"
                aria-label="Search skincare and haircare products"
              />
              <button
                type="button"
                className="header-search-close"
                onClick={() => setSearchOpen(false)}
                aria-label="Close Search"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>

            <div className="header-search-results">
              {searchResults.products.length === 0 && searchResults.bundles.length === 0 ? (
                <div className="header-search-empty">
                  No formulations matched &ldquo;{query}&rdquo;. Try searching ingredients or try our{' '}
                  <button
                    type="button"
                    className="header-search-finder-link"
                    onClick={() => navigateSection(undefined, 'routineFinder')}
                  >
                    Routine Finder →
                  </button>
                </div>
              ) : (
                <>
                  {searchResults.products.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      className="header-search-result-item"
                      onClick={() => {
                        setSearchOpen(false);
                        if (pathname === '/') {
                          openPdp(product.id);
                        } else {
                          router.push(`/products/${product.id}`);
                        }
                      }}
                    >
                      <img src={product.image} alt={product.name} className="header-search-thumb" />
                      <div className="header-search-meta">
                        <strong>{product.name}</strong>
                        <span>{product.subtitle}</span>
                      </div>
                      <span className="header-search-price">₹{product.singlePrice}</span>
                    </button>
                  ))}
                  {searchResults.bundles.map((bundle) => (
                    <button
                      key={bundle.id}
                      type="button"
                      className="header-search-result-item"
                      onClick={() => navigateSection('all', 'bundles')}
                    >
                      <span className="header-search-kit-tag">KIT</span>
                      <div className="header-search-meta">
                        <strong>{bundle.title}</strong>
                        <span>{bundle.itemNames}</span>
                      </div>
                      <span className="header-search-price">₹{bundle.price}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="mobile-nav-panel">
          <div className="container mobile-nav-links">
            <a
              href="/#bestsellers"
              className="mobile-nav-link"
              onClick={(e) => {
                e.preventDefault();
                navigateSection('all', 'bestsellers');
              }}
            >
              Shop All Formulations
            </a>
            <a
              href="/#about-us"
              className="mobile-nav-link"
              onClick={(e) => {
                e.preventDefault();
                navigateSection(undefined, 'about-us');
              }}
            >
              About Us
            </a>
            <a
              href="/#concerns"
              className="mobile-nav-link"
              onClick={(e) => {
                e.preventDefault();
                navigateSection('all', 'concerns');
              }}
            >
              Skin &amp; Hair Concerns
            </a>
            <a
              href="/#bundles"
              className="mobile-nav-link"
              onClick={(e) => {
                e.preventDefault();
                navigateSection('all', 'bundles');
              }}
            >
              Combos &amp; Offers
            </a>
            <Link
              href="/track-order"
              className="mobile-nav-link"
              onClick={() => setMobileOpen(false)}
            >
              Track Your Order
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
