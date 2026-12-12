'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useCatalog } from './CatalogContext';
import { MINI_CLEANSER_THRESHOLD as MINI_AT, TOTE_BAG_THRESHOLD as TOTE_AT } from '@/shared/data/milestones';

export interface CartItemModel {
  id: string;
  isBundle?: boolean;
  product: {
    id?: string;
    name: string;
    subtitle?: string;
    image: string;
  };
  packType?: 'single' | 'duo';
  packLabel: string;
  price: number;
  quantity: number;
}

interface AppliedCoupon {
  code: string;
  discountAmount: number;
  label: string;
}

interface CartContextType {
  cart: CartItemModel[];
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  isCheckoutOpen: boolean;
  openCheckout: () => void;
  closeCheckout: () => void;
  activePdpId: string | null;
  /** Opens a product popup. Its link (/products/<id>) goes in the address bar unless updateUrl is false. */
  openPdp: (id: string, opts?: { updateUrl?: boolean }) => void;
  closePdp: () => void;
  selectedPack: Record<string, 'single' | 'duo'>;
  setSelectedPackForProduct: (productId: string, pack: 'single' | 'duo') => void;
  /** Adds to cart and opens the cart drawer, unless openCart is false (quick-add buttons). */
  addToCart: (productId: string, packType?: 'single' | 'duo', opts?: { openCart?: boolean }) => void;
  addBundleToCart: (bundleId: string, opts?: { openCart?: boolean }) => void;
  updateItemQty: (index: number, delta: number) => void;
  removeItem: (index: number) => void;
  clearCart: () => void;
  appliedCoupon: AppliedCoupon | null;
  isApplyingCoupon: boolean;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  cartCount: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  finalTotal: number;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  shippingProgressPct: number;
  shippingMsg: string;
  freebieTierText: string;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { products, checkoutConfig, getProductById, getBundleById } = useCatalog();
  const [cart, setCart] = useState<CartItemModel[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activePdpId, setActivePdpId] = useState<string | null>(null);
  const [selectedPack, setSelectedPack] = useState<Record<string, 'single' | 'duo'>>({});
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  // Initialize packs from catalog
  useEffect(() => {
    const initialPacks: Record<string, 'single' | 'duo'> = {};
    products.forEach((p) => {
      initialPacks[p.id] = 'single';
    });
    setSelectedPack(initialPacks);

    try {
      const saved = localStorage.getItem('bestie_cart_v2');
      if (saved) {
        const items = JSON.parse(saved) as CartItemModel[];
        // Older saved carts labelled kits "Curated Kit + " with no free gift after the plus.
        // Prices come from today's catalog, so an offer that started or ended since
        // the cart was saved shows the same total the server will charge.
        setCart(
          items.map((saved) => {
            const item =
              saved.isBundle && /^Curated Kit \+\s*$/.test(saved.packLabel)
                ? { ...saved, packLabel: 'Curated Kit' }
                : saved;
            if (item.isBundle) {
              const bundle = getBundleById(item.id);
              return bundle ? { ...item, price: bundle.price } : item;
            }
            const product = getProductById(item.id);
            if (!product) return item;
            return { ...item, price: item.packType === 'duo' ? product.duoPrice : product.singlePrice };
          })
        );
      }
    } catch {
      // ignore
    }
    setIsMounted(true);
  }, [products]);

  // Save cart
  useEffect(() => {
    if (isMounted) {
      try {
        localStorage.setItem('bestie_cart_v2', JSON.stringify(cart));
      } catch (e) {
        console.warn('Storage quota', e);
      }
    }
  }, [cart, isMounted]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3200);
  };

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);
  const openCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };
  const closeCheckout = () => setIsCheckoutOpen(false);
  // Each open popup gets its own link (/products/<id>) so it can be shared and indexed,
  // and the phone Back button closes it. history.state.pdpDepth counts the popup
  // entries we pushed, so closing can step back to where the shopper started.
  const PRODUCT_PATH = /^\/products\/([^/?#]+)/;

  const openPdp = (id: string, opts?: { updateUrl?: boolean }) => {
    setActivePdpId(id);
    if (opts?.updateUrl === false || typeof window === 'undefined') return;
    const path = window.location.pathname;
    if (path !== '/' && !PRODUCT_PATH.test(path)) return;
    if (path === `/products/${id}`) return;
    const depth = (window.history.state?.pdpDepth as number | undefined) ?? 0;
    window.history.pushState({ pdpDepth: depth + 1 }, '', `/products/${encodeURIComponent(id)}`);
  };

  const closePdp = () => {
    setActivePdpId(null);
    if (typeof window === 'undefined' || !PRODUCT_PATH.test(window.location.pathname)) return;
    const depth = (window.history.state?.pdpDepth as number | undefined) ?? 0;
    if (depth > 0) {
      window.history.go(-depth);
    } else {
      // Arrived straight from a shared link: show the home address.
      window.history.replaceState({ pdpDepth: 0 }, '', '/');
    }
  };

  // Back / Forward buttons open or close the matching popup.
  useEffect(() => {
    const onPop = () => {
      const m = window.location.pathname.match(PRODUCT_PATH);
      setActivePdpId(m ? decodeURIComponent(m[1]!) : null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setSelectedPackForProduct = (productId: string, pack: 'single' | 'duo') => {
    setSelectedPack((prev) => ({ ...prev, [productId]: pack }));
  };

  const addToCart = (productId: string, packType?: 'single' | 'duo', opts?: { openCart?: boolean }) => {
    const product = getProductById(productId);
    if (!product) return;

    const chosenPack = packType || selectedPack[productId] || 'single';
    const isDuo = chosenPack === 'duo';
    const price = isDuo ? product.duoPrice : product.singlePrice;
    const packLabel = isDuo ? 'Pack of 2 (Duo Deal)' : 'Single Unit';

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.id === productId && item.packType === chosenPack && !item.isBundle
      );
      if (existingIdx > -1) {
        const next = [...prev];
        const existing = next[existingIdx];
        if (existing) {
          next[existingIdx] = { ...existing, quantity: existing.quantity + 1 };
        }
        return next;
      }
      return [
        ...prev,
        {
          id: productId,
          product: {
            id: product.id,
            name: product.name,
            subtitle: product.subtitle,
            image: product.image,
          },
          packType: chosenPack,
          packLabel,
          price,
          quantity: 1,
        },
      ];
    });

    showToast(`Added ${product.name} (${packLabel}) to your cart!`);
    if (opts?.openCart !== false) openCart();
  };

  const addBundleToCart = (bundleId: string, opts?: { openCart?: boolean }) => {
    const bundle = getBundleById(bundleId);
    if (!bundle) return;

    setCart((prev) => {
      const existingIdx = prev.findIndex((item) => item.id === bundle.id && item.isBundle);
      if (existingIdx > -1) {
        const next = [...prev];
        const existing = next[existingIdx];
        if (existing) {
          next[existingIdx] = { ...existing, quantity: existing.quantity + 1 };
        }
        return next;
      }
      const firstProduct = bundle.items[0] ? getProductById(bundle.items[0]) : undefined;
      return [
        ...prev,
        {
          id: bundle.id,
          isBundle: true,
          product: {
            name: bundle.title,
            subtitle: bundle.itemNames,
            image: firstProduct?.image || '/client_assets/sunscreen.jpg',
          },
          packLabel: bundle.freebie ? `Curated Kit + ${bundle.freebie}` : `Curated Kit · ${bundle.items.length} products`,
          price: bundle.price,
          quantity: 1,
        },
      ];
    });

    showToast(`Added ${bundle.title} to your cart with ${bundle.savings}!`);
    if (opts?.openCart !== false) openCart();
  };

  const updateItemQty = (index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const target = next[index];
      if (!target) return prev;
      const newQty = target.quantity + delta;
      if (newQty <= 0) {
        next.splice(index, 1);
      } else {
        next[index] = { ...target, quantity: newQty };
      }
      return next;
    });
  };

  const removeItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
    try {
      localStorage.removeItem('bestie_cart_v2');
    } catch {
      // ignore
    }
  };

  const validateCouponWithServer = async (
    code: string,
    silent = false
  ): Promise<boolean> => {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) return false;

    setIsApplyingCoupon(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: clean,
          items: cart
            .filter((item) => !item.isBundle)
            .map((item) => ({
              productId: item.id,
              packType: item.packType || 'single',
              quantity: item.quantity,
            })),
          bundles: cart
            .filter((item) => item.isBundle)
            .map((item) => ({ bundleId: item.id, quantity: item.quantity })),
        }),
      });

      const json = await res.json();
      if (res.ok && json.success && json.data?.valid) {
        setAppliedCoupon({
          code: json.data.code,
          discountAmount: json.data.discountAmount,
          label: json.data.label || 'Applied',
        });
        if (!silent) {
          showToast(json.data.message || `Coupon ${json.data.code} applied!`);
        }
        return true;
      } else {
        setAppliedCoupon(null);
        if (!silent) {
          showToast(json.error || 'Coupon is not valid for your current cart.');
        }
        return false;
      }
    } catch {
      if (!silent) {
        showToast('Could not validate coupon right now. Please try again.');
      }
      return false;
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const applyCoupon = (code: string) => validateCouponWithServer(code, false);

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showToast('Coupon removed.');
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Re-sync applied coupon discount when cart items change
  useEffect(() => {
    if (!appliedCoupon) return;
    if (cart.length === 0) {
      setAppliedCoupon(null);
      return;
    }
    const timer = setTimeout(() => {
      void validateCouponWithServer(appliedCoupon.code, true);
    }, 150);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal, cart.length]);

  const discountAmount = appliedCoupon ? Math.min(appliedCoupon.discountAmount, subtotal) : 0;
  // `??` not `||`: a threshold or fee of 0 set by the admin is a real value.
  const freeThreshold = checkoutConfig.freeShippingThreshold ?? 499;
  const standardFee = checkoutConfig.standardShippingFee ?? 50;
  const shippingFee = subtotal === 0 ? 0 : subtotal >= freeThreshold ? 0 : standardFee;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  // Milestone Progress
  let shippingProgressPct = 0;
  let shippingMsg = 'Add items to unlock <strong>FREE Delivery & Gifts</strong>';
  let freebieTierText = `Free Delivery at ₹${freeThreshold}`;

  if (subtotal > 0 && subtotal < freeThreshold) {
    const diff = freeThreshold - subtotal;
    shippingProgressPct = Math.round((subtotal / freeThreshold) * 33);
    shippingMsg = `Add <strong>₹${diff}</strong> more for <strong>FREE Delivery</strong>`;
    freebieTierText = `Step 1: Free Delivery at ₹${freeThreshold}`;
  } else if (subtotal >= freeThreshold && subtotal < MINI_AT) {
    const diff = MINI_AT - subtotal;
    shippingProgressPct = 33 + Math.round(((subtotal - freeThreshold) / Math.max(1, MINI_AT - freeThreshold)) * 33);
    shippingMsg = `<strong>FREE Delivery Unlocked!</strong> Add <strong>₹${diff}</strong> for a <strong>Free Deluxe Mini Cleanser</strong>`;
    freebieTierText = `Next: Free Mini Cleanser at ₹${MINI_AT}`;
  } else if (subtotal >= MINI_AT && subtotal < TOTE_AT) {
    const diff = TOTE_AT - subtotal;
    shippingProgressPct = 66 + Math.round(((subtotal - MINI_AT) / (TOTE_AT - MINI_AT)) * 34);
    shippingMsg = `<strong>Free Mini Cleanser Added!</strong> Add <strong>₹${diff}</strong> for a <strong>Free Bestie Tote Bag</strong>`;
    freebieTierText = `Next: Free Tote Bag at ₹${TOTE_AT.toLocaleString('en-IN')}`;
  } else if (subtotal >= TOTE_AT) {
    shippingProgressPct = 100;
    shippingMsg = '<strong>VIP Reward Unlocked!</strong> Free Delivery + Deluxe Mini + Bestie Tote Bag Included!';
    freebieTierText = 'All Milestone Freebies Unlocked!';
  }

  return (
    <CartContext.Provider
      value={{
        cart,
        isCartOpen,
        openCart,
        closeCart,
        isCheckoutOpen,
        openCheckout,
        closeCheckout,
        activePdpId,
        openPdp,
        closePdp,
        selectedPack,
        setSelectedPackForProduct,
        addToCart,
        addBundleToCart,
        updateItemQty,
        removeItem,
        clearCart,
        appliedCoupon,
        isApplyingCoupon,
        applyCoupon,
        removeCoupon,
        cartCount,
        subtotal,
        discountAmount,
        shippingFee,
        finalTotal,
        toastMessage,
        showToast,
        shippingProgressPct,
        shippingMsg,
        freebieTierText,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
