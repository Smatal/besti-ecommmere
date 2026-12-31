'use client';

import React, { useState, useEffect } from 'react';
import { useCart } from '@/frontend/context/CartContext';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { PairsWellWith, suggestPairings } from './PdpUpsells';
import { X, ShoppingBag, CheckCircle2, Tag, ArrowRight } from 'lucide-react';
import { BrandHeartIcon } from '../common/BrandHeartIcon';
import { sized } from '@/frontend/lib/image';

export function CartDrawer() {
  const { checkoutConfig, featuredCoupons, products, bundles } = useCatalog();
  const {
    cart,
    isCartOpen,
    closeCart,
    openCheckout,
    subtotal,
    discountAmount,
    shippingFee,
    finalTotal,
    appliedCoupon,
    isApplyingCoupon,
    applyCoupon,
    removeCoupon,
    updateItemQty,
    removeItem,
    shippingProgressPct,
    shippingMsg,
    freebieTierText,
    openPdp,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');

  // "Complete your routine": products that go with what is already in the cart.
  const inCart = new Set<string>();
  for (const item of cart) {
    if (item.isBundle) bundles.find((b) => b.id === item.id)?.items.forEach((id) => inCart.add(id));
    else inCart.add(item.id);
  }
  const routineSuggestions = cart.length > 0 ? suggestPairings([...inCart], bundles, products, inCart, 3) : [];

  useEffect(() => {
    if (!isCartOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = origOverflow;
    };
  }, [isCartOpen, closeCart]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (couponInput.trim() && !isApplyingCoupon) {
      const ok = await applyCoupon(couponInput);
      if (ok) {
        setCouponInput('');
      }
    }
  };

  const handleQuickApply = async (code: string) => {
    if (!isApplyingCoupon) {
      await applyCoupon(code);
    }
  };

  if (!isCartOpen) return null;

  // Only advertise coupons that are live in the database.
  const chipsToDisplay = featuredCoupons;

  return (
    <>
      <div
        className="drawer-backdrop active"
        id="drawerBackdrop"
        onClick={closeCart}
      ></div>

      <aside className="cart-drawer active" id="cartDrawer" aria-label="Shopping Cart">
        <div className="drawer-header">
          <h3 className="drawer-title">
            <span>Shopping Cart</span>
          </h3>
          <button
            className="drawer-close-btn"
            onClick={closeCart}
            aria-label="Close Cart"
          >
            <X size={20} strokeWidth={2.2} />
          </button>
        </div>

        {/* Free Delivery Milestone Progress Bar */}
        <div className="shipping-progress-banner">
          <div
            className="progress-label"
            id="shippingMsgText"
            dangerouslySetInnerHTML={{ __html: shippingMsg }}
          ></div>
          <div className="progress-track">
            <div
              className="progress-fill"
              id="shippingProgressFill"
              style={{ width: `${shippingProgressPct}%` }}
            ></div>
          </div>
          <div id="cartFreebieTierPill" className="freebie-tier-pill">
            {freebieTierText}
          </div>
        </div>

        {/* Items List */}
        <div className="drawer-body" id="cartDrawerItems">
          {cart.length === 0 ? (
            <div className="cart-empty-state">
              <div className="empty-cart-icon" style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                <BrandHeartIcon size={44} />
              </div>
              <h4 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '6px' }}>
                Your cart is feeling light
              </h4>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                Explore our clinical sunscreen, glow serums, and hair care routines.
              </p>
              <button
                className="btn btn-dark"
                onClick={() => {
                  closeCart();
                  document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <ShoppingBag size={16} strokeWidth={2.2} />
                <span>Start Exploring Products</span>
              </button>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div className="cart-item" key={`${item.id}-${item.packType || 'single'}-${idx}`}>
                <img
                  src={sized(item.product.image, 256)}
                  alt={item.product.name}
                  className="cart-item-img"
                />
                <div className="cart-item-details">
                  <h4>{item.product.name}</h4>
                  <span className="cart-item-pack">{item.packLabel.replace(' (Duo Deal)', '')}</span>
                  <div className="cart-qty-control">
                    <button className="qty-btn" onClick={() => updateItemQty(idx, -1)}>
                      −
                    </button>
                    <span className="qty-val">{item.quantity}</span>
                    <button className="qty-btn" onClick={() => updateItemQty(idx, 1)}>
                      +
                    </button>
                  </div>
                </div>
                <div className="cart-item-price-col">
                  <div className="cart-item-price">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </div>
                  <button className="cart-remove-btn" onClick={() => removeItem(idx)}>
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}

          <PairsWellWith
            items={routineSuggestions}
            title="Complete your routine"
            className="cart-routine"
            onView={(id) => {
              closeCart();
              openPdp(id);
            }}
          />
        </div>

        {/* Coupon Code Box */}
        {cart.length > 0 && (
          <div className="cart-coupon-box">
            {appliedCoupon ? (
              <div
                id="couponActiveBadge"
                className="coupon-active-badge"
                style={{ display: 'flex' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={16} strokeWidth={2.2} style={{ color: '#166534' }} />
                  <span style={{ fontWeight: 700, color: '#166534', fontSize: '0.82rem' }}>
                    {appliedCoupon.code} ({appliedCoupon.label} Applied)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  style={{
                    fontSize: '0.75rem',
                    color: '#dc2626',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    border: 'none',
                    background: 'none',
                  }}
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="coupon-input-row" id="couponInputRow">
                <input
                  type="text"
                  placeholder="Enter coupon code"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  disabled={isApplyingCoupon}
                />
                <button
                  type="submit"
                  className="btn btn-outline"
                  disabled={isApplyingCoupon}
                  style={{ padding: '8px 14px', fontSize: '0.8rem' }}
                >
                  {isApplyingCoupon ? 'Checking...' : 'Apply'}
                </button>
              </form>
            )}

            <div className="coupon-chips">
              {chipsToDisplay.map((chip) => (
                <span
                  key={chip.code}
                  className="coupon-chip"
                  onClick={() => handleQuickApply(chip.code)}
                  title={
                    chip.minOrderValue > 0
                      ? `Minimum order ₹${chip.minOrderValue}`
                      : undefined
                  }
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  <Tag size={12} strokeWidth={2} />
                  <span>{chip.label}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Drawer Footer */}
        {cart.length > 0 && (
          <div className="drawer-footer">
            <div className="cart-subtotal-row">
              <span>Items Subtotal:</span>
              <strong id="cartSubtotal">₹{subtotal.toLocaleString('en-IN')}</strong>
            </div>

            {discountAmount > 0 && (
              <div className="cart-subtotal-row discount-row" style={{ display: 'flex' }}>
                <span style={{ color: '#166534', fontWeight: 600 }}>Coupon Discount:</span>
                <strong style={{ color: '#166534' }}>
                  -₹{discountAmount.toLocaleString('en-IN')}
                </strong>
              </div>
            )}

            <div className="cart-subtotal-row">
              <span>Delivery Fee:</span>
              <strong style={{ color: shippingFee === 0 ? '#166534' : undefined }}>
                {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
              </strong>
            </div>

            <div className="cart-subtotal-row final-total-row">
              <span>Total Payable:</span>
              <strong id="cartFinalTotal">₹{finalTotal.toLocaleString('en-IN')}</strong>
            </div>

            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
              Tax included • Free Shipping on orders above ₹{checkoutConfig.freeShippingThreshold}
            </div>

            <button className="checkout-btn" onClick={openCheckout}>
              <span>Proceed to Secure Checkout</span>
              <ArrowRight size={16} strokeWidth={2.4} />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
