'use client';

import React, { useState, useEffect } from 'react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { useCart } from '@/frontend/context/CartContext';
import { X, ShoppingBag, Truck, ShieldCheck, Award, Share2 } from 'lucide-react';
import { OfferTags } from '@/frontend/components/catalog/OfferTags';
import { ProductReviews } from './ProductReviews';
import { Stars } from '../common/Stars';
import { KitOfferCard, PairsWellWith, suggestPairings } from './PdpUpsells';
import { findIngredients, friendlyHighlights, splitIngredientText } from '@/shared/data/ingredient-glossary';
import { sized } from '@/frontend/lib/image';

export function ProductDetailModal() {
  const { products, bundles, checkoutConfig, getProductById } = useCatalog();
  const {
    activePdpId,
    closePdp,
    openPdp,
    addToCart,
    addBundleToCart,
    openCheckout,
    selectedPack,
    setSelectedPackForProduct,
    showToast,
  } = useCart();

  const [activeTab, setActiveTab] = useState<'specs' | 'howTo' | 'inci' | 'comparison'>('specs');
  const [selectedImg, setSelectedImg] = useState<string | null>(null);
  const [pincode, setPincode] = useState('');
  const [pincodeFeedback, setPincodeFeedback] = useState<{
    valid: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!activePdpId) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePdp();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = origOverflow;
    };
  }, [activePdpId, closePdp]);

  // Opening another product from inside the modal (e.g. Frequently Bought Together)
  // starts it fresh: its own image, the first tab, scrolled to the top.
  useEffect(() => {
    setSelectedImg(null);
    setActiveTab('specs');
    document.querySelector('.pdp-modal')?.scrollTo({ top: 0 });
  }, [activePdpId]);

  if (!activePdpId) return null;

  const product = getProductById(activePdpId) || products[0];
  if (!product) return null;

  // Frequently bought together: the kits that include this product, and the products
  // most often paired with it across those kits.
  const pairedKits = bundles.filter((b) => b.items.includes(product.id));
  const pairCounts = new Map<string, number>();
  for (const kit of pairedKits) {
    for (const id of kit.items) {
      if (id !== product.id) pairCounts.set(id, (pairCounts.get(id) ?? 0) + 1);
    }
  }
  const pairedProducts = [...pairCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => getProductById(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);
  // Ingredients in plain words: key ones with what they do, then the supporting ones.
  const ingredientText = splitIngredientText(product.inci || '');
  const keyIngredients = findIngredients(ingredientText.key || product.actives || '');
  const keyIds = new Set(keyIngredients.map((i) => i.key));
  const supportingIngredients = findIngredients(ingredientText.supporting).filter((i) => !keyIds.has(i.key));
  const quickPairs = suggestPairings([product.id], bundles, products, new Set([product.id]), 3);

  const currentPack = selectedPack[product.id] || 'single';
  const isDuo = currentPack === 'duo';
  const currentPrice = isDuo ? product.duoPrice : product.singlePrice;
  const currentMrp = isDuo ? product.duoMrp : product.singleMrp;
  const discountPct =
    currentMrp && currentPrice && currentMrp > currentPrice
      ? Math.round(((currentMrp - currentPrice) / currentMrp) * 100)
      : 0;

  const duoSavingsPct =
    product.duoMrp && product.duoPrice && product.duoMrp > product.duoPrice
      ? Math.round(((product.duoMrp - product.duoPrice) / product.duoMrp) * 100)
      : product.singlePrice && product.duoPrice && product.singlePrice * 2 > product.duoPrice
      ? Math.round(((product.singlePrice * 2 - product.duoPrice) / (product.singlePrice * 2)) * 100)
      : 0;

  const heroImage = selectedImg || product.image;

  const handleCheckPincode = () => {
    if (/^\d{6}$/.test(pincode.trim())) {
      const today = new Date();
      today.setDate(today.getDate() + 3);
      const dateStr = today.toLocaleDateString('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      setPincodeFeedback({
        valid: true,
        text: `Delivery by ${dateStr} to ${pincode} • Cash on Delivery (COD) Available • Free Shipping`,
      });
    } else {
      setPincodeFeedback({
        valid: false,
        text: 'Please enter a valid 6-digit Indian PIN code.',
      });
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/products/${product.id}`;
    const data = { title: `${product.name} | Bestie Cares`, text: `${product.name}: ${product.subtitle}`, url };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(url);
      showToast('Product link copied. Paste it in WhatsApp or anywhere to share.');
    } catch {
      /* share sheet closed or clipboard blocked */
    }
  };

  const handleAddToCart = () => {
    addToCart(product.id, currentPack);
    closePdp();
  };

  const handleBuyNow = () => {
    addToCart(product.id, currentPack);
    closePdp();
    openCheckout();
  };

  return (
    <div
      className="pdp-modal active"
      id="pdpModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closePdp();
        }
      }}
    >
      <div className="pdp-modal-content" style={{ maxWidth: '1100px', padding: '32px', position: 'relative' }}>
        <button
          className="pdp-close-btn"
          onClick={closePdp}
          aria-label="Close details"
          title="Close (Esc)"
        >
          <X size={18} strokeWidth={2.4} />
        </button>

        {/* Breadcrumbs & Back */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px',
            flexWrap: 'wrap',
            gap: '12px',
            paddingRight: '48px',
          }}
        >
          <div
            style={{
              fontSize: '0.84rem',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span
              onClick={closePdp}
              style={{ textDecoration: 'underline', cursor: 'pointer' }}
            >
              Home
            </span>
            <span>/</span>
            <span>{product.categoryName}</span>
            <span>/</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{product.name}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="btn btn-outline"
              style={{ padding: '6px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              onClick={handleShare}
            >
              <Share2 size={14} /> Share
            </button>
            <button
              className="btn btn-outline"
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              onClick={closePdp}
            >
              ← Back to All Formulations
            </button>
          </div>
        </div>

        {/* 50/50 Buy Box Grid */}
        <div className="pdp-hero-grid">
          {/* Left: Gallery Media Showcase */}
          <div className="pdp-media-column">
            <div className="pdp-main-image-card">
              <div className="badge-corner">
                {product.badge && (
                  <span className={`badge-pill ${product.badgeType || 'badge-gold'}`}>{product.badge}</span>
                )}
              </div>
              {discountPct > 0 && (
                <div className="badge-corner-right">
                  <span className="badge-pill badge-save">SAVE {discountPct}%</span>
                </div>
              )}
              <img src={sized(heroImage, 1200)} alt={product.name} className="pdp-hero-image" />
            </div>

            {/* Thumbnails */}
            <div className="pdp-thumbnail-row">
              <div
                className={`thumb-box ${heroImage === product.image ? 'active' : ''}`}
                onClick={() => setSelectedImg(product.image)}
              >
                <img src={sized(product.image, 256)} alt="Packshot" />
              </div>
              <div
                className={`thumb-box ${heroImage === '/client_assets/video_thumb.jpg' ? 'active' : ''}`}
                onClick={() => setSelectedImg('/client_assets/video_thumb.jpg')}
              >
                <img src={sized('/client_assets/video_thumb.jpg', 256)} alt="Texture Swatch" />
              </div>
            </div>
          </div>

          {/* Right: Buy Box */}
          <div className="pdp-buybox-column">
            <div className="pdp-category-tag">Bestie Cares • Clinical Dermatological Care</div>
            <h1 className="pdp-product-title">{product.name}</h1>
            <p className="pdp-product-subtitle">{product.subtitle}</p>

            <OfferTags itemId={product.id} />

            <button
              type="button"
              className="pdp-social-proof-line rv-jump"
              onClick={() => document.getElementById('pdp-reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              {product.reviewsCount > 0 ? (
                <>
                  <Stars value={product.rating} size={16} />
                  <strong>{product.rating.toFixed(1)} / 5</strong>
                  <span style={{ color: 'var(--text-muted)' }}>
                    ({product.reviewsCount} review{product.reviewsCount === 1 ? '' : 's'})
                  </span>
                </>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>No reviews yet · Write the first review</span>
              )}
            </button>

            {/* Benefit Pill Cloud */}
            <div className="pdp-benefit-pill-cloud">
              {friendlyHighlights(product.highlights ?? []).map((h, i) => (
                <span className={`pdp-pill${h.detail ? ' pdp-pill-benefit' : ''}`} key={i}>
                  <span className="pdp-pill-benefit-text">✓ {h.benefit}</span>
                  {h.detail && <span className="pdp-pill-detail">{h.detail}</span>}
                </span>
              ))}
            </div>

            {/* Pack Selector Cards */}
            <div className="bundle-selector-card-group">
              <div
                className={`bundle-card ${!isDuo ? 'selected' : ''}`}
                onClick={() => setSelectedPackForProduct(product.id, 'single')}
              >
                <div className="bundle-card-header">
                  <div>
                    <strong>Single Pack</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>
                      {product.volume}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span
                      style={{
                        fontSize: '1.15rem',
                        fontWeight: 800,
                        color: 'var(--text-primary)',
                      }}
                    >
                      ₹{product.singlePrice}
                    </span>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--text-muted)',
                        textDecoration: 'line-through',
                        display: 'block',
                      }}
                    >
                      ₹{product.singleMrp}
                    </span>
                  </div>
                </div>
              </div>

              <div
                className={`bundle-card ${isDuo ? 'selected' : ''}`}
                onClick={() => setSelectedPackForProduct(product.id, 'duo')}
              >
                <div className="bundle-card-badge">RECOMMENDED DUO VALUE</div>
                <div className="bundle-card-header">
                  <div>
                    <strong style={{ color: 'var(--ink-soft)' }}>Pack of 2</strong>
                    <span style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 700, display: 'block' }}>
                      {duoSavingsPct > 0 ? `SAVE ${duoSavingsPct}% • ` : ''}₹{Math.round(product.duoPrice / 2)}/each
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span
                      style={{
                        fontSize: '1.15rem',
                        fontWeight: 800,
                        color: 'var(--text-primary)',
                      }}
                    >
                      ₹{product.duoPrice}
                    </span>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--text-muted)',
                        textDecoration: 'line-through',
                        display: 'block',
                      }}
                    >
                      ₹{product.duoMrp}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <KitOfferCard kits={pairedKits} />

            {/* Primary Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
              <button
                className="btn btn-dark"
                style={{
                  padding: '16px',
                  fontSize: '1.05rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
                onClick={handleAddToCart}
              >
                <ShoppingBag size={18} strokeWidth={2.2} />
                <span>Add to Cart — ₹{currentPrice}</span>
              </button>
              <button
                className="btn btn-primary"
                style={{
                  padding: '14px',
                  fontSize: '0.95rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
                onClick={handleBuyNow}
              >
                <Truck size={17} strokeWidth={2.2} style={{ color: 'var(--lilac)' }} />
                <span>
                  {checkoutConfig.razorpayEnabled
                    ? 'Buy Now with Instant Checkout'
                    : 'Buy Now — Cash on Delivery (COD)'}
                </span>
              </button>
            </div>

            <PairsWellWith items={quickPairs} />

            {/* Pincode Delivery Estimator */}
            <div className="pincode-checker-box">
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
                Check Delivery Time &amp; COD:
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  placeholder="Enter 6-digit Pincode (e.g. 600008)"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '8px 16px', fontSize: '0.82rem' }}
                  onClick={handleCheckPincode}
                >
                  Check
                </button>
              </div>
              {pincodeFeedback && (
                <div
                  style={{
                    fontSize: '0.78rem',
                    marginTop: '6px',
                    color: pincodeFeedback.valid ? '#166534' : '#dc2626',
                  }}
                >
                  {pincodeFeedback.text}
                </div>
              )}
            </div>

            {/* Trust Badges */}
            <div className="pdp-trust-row" style={{ marginTop: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textAlign: 'center' }}>
                <Truck size={17} strokeWidth={2} style={{ color: 'var(--ink-soft)' }} />
                <span>
                  <strong>Free Shipping</strong> on ₹{checkoutConfig.freeShippingThreshold}+
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textAlign: 'center' }}>
                <ShieldCheck size={17} strokeWidth={2} style={{ color: 'var(--ink-soft)' }} />
                <span>
                  {checkoutConfig.razorpayEnabled ? (
                    <><strong>100% Safe Checkout</strong> via UPI / Cards</>
                  ) : (
                    <><strong>Pay at Doorstep</strong> via Cash on Delivery</>
                  )}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textAlign: 'center' }}>
                <Award size={17} strokeWidth={2} style={{ color: 'var(--ink-soft)' }} />
                <span><strong>Dermatologist Formulated</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Frequently Bought Together */}
        {(pairedProducts.length > 0 || pairedKits.length > 0) && (
          <div className="pdp-fbt" id="pdp-fbt" style={{ marginTop: '44px', scrollMarginTop: '20px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '4px' }}>
              Frequently Bought Together
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Products usually combined with the {product.name}.
            </p>

            {pairedProducts.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
                  gap: '12px',
                  marginBottom: pairedKits.length ? '18px' : 0,
                }}
              >
                {pairedProducts.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'center',
                      padding: '10px',
                      background: '#fff',
                      border: '1px solid var(--border-light)',
                      borderRadius: '12px',
                    }}
                  >
                    <img
                      src={sized(p.image, 384)}
                      alt={p.name}
                      loading="lazy"
                      onClick={() => openPdp(p.id)}
                      style={{ width: '52px', height: '64px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer', flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        onClick={() => openPdp(p.id)}
                        style={{ fontSize: '0.85rem', fontWeight: 700, lineHeight: 1.3, cursor: 'pointer' }}
                      >
                        {p.name}
                      </div>
                      <div style={{ fontSize: '0.82rem', margin: '3px 0 6px' }}>
                        <strong>₹{p.singlePrice}</strong>{' '}
                        {p.singleMrp > p.singlePrice && (
                          <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through' }}>₹{p.singleMrp}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-dark"
                        style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                        onClick={() => addToCart(p.id)}
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {pairedKits.slice(0, 3).map((kit) => (
              <div
                key={kit.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '14px 16px',
                  marginTop: '10px',
                  background: 'var(--bg-surface)',
                  borderRadius: '12px',
                }}
              >
                <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                  <div style={{ fontWeight: 800 }}>{kit.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {kit.itemNames}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span>
                    <strong>₹{kit.price.toLocaleString('en-IN')}</strong>{' '}
                    <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through', fontSize: '0.85rem' }}>
                      ₹{kit.mrp.toLocaleString('en-IN')}
                    </span>{' '}
                    {kit.savings && (
                      <span style={{ color: '#166534', fontWeight: 700, fontSize: '0.8rem' }}>{kit.savings}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    className="btn btn-dark"
                    style={{ padding: '8px 14px', fontSize: '0.8rem' }}
                    onClick={() => addBundleToCart(kit.id)}
                  >
                    Add Kit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Below The Fold: Benefits, How to Use, What's Inside */}
        <div style={{ marginTop: '50px' }}>
          <div className="pdp-tabs-nav">
            <button
              className={`pdp-tab-trigger ${activeTab === 'specs' ? 'active' : ''}`}
              onClick={() => setActiveTab('specs')}
            >
              Benefits
            </button>
            <button
              className={`pdp-tab-trigger ${activeTab === 'howTo' ? 'active' : ''}`}
              onClick={() => setActiveTab('howTo')}
            >
              How to Use
            </button>
            <button
              className={`pdp-tab-trigger ${activeTab === 'inci' ? 'active' : ''}`}
              onClick={() => setActiveTab('inci')}
            >
              What&apos;s Inside
            </button>
          </div>

          {activeTab === 'specs' && (
            <div className="pdp-tab-pane active" style={{ display: 'block' }}>
              <div className="pdp-info-card">
                <h4 className="pdp-info-title">Why you&apos;ll love it</h4>
                <p className="pdp-info-text">{product.description}</p>
                {keyIngredients.length > 0 && (
                  <ul className="pdp-benefit-list">
                    {keyIngredients.slice(0, 4).map((ing) => (
                      <li key={ing.key}>
                        <span className="pdp-benefit-check" aria-hidden>✓</span>
                        <span>
                          <strong>{ing.benefit}</strong>
                          <span className="pdp-benefit-src"> with {ing.strength ? `${ing.strength} ` : ''}{ing.name}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === 'howTo' && (
            <div className="pdp-tab-pane active" style={{ display: 'block' }}>
              <div className="pdp-info-card">
                <h4 className="pdp-info-title">How to use</h4>
                <ol className="pdp-steps">
                  {(product.howToUse ?? []).map((step, i) => (
                    <li key={i}>
                      <span className="pdp-step-num">{i + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'inci' && (
            <div className="pdp-tab-pane active" style={{ display: 'block' }}>
              <div className="pdp-info-card">
                <h4 className="pdp-info-title">What&apos;s inside &amp; what it does</h4>
                {keyIngredients.length > 0 ? (
                  <div className="pdp-ingredient-grid">
                    {keyIngredients.map((ing) => (
                      <div className="pdp-ingredient" key={ing.key}>
                        <div className="pdp-ingredient-name">
                          {ing.strength && <span className="pdp-ingredient-pct">{ing.strength}</span>}
                          {ing.name}
                        </div>
                        <div className="pdp-ingredient-benefit">{ing.benefit}</div>
                        <p className="pdp-ingredient-why">{ing.why}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="pdp-info-text">{product.inci}</p>
                )}
                {supportingIngredients.length > 0 && (
                  <p className="pdp-supporting">
                    <strong>Also with:</strong>{' '}
                    {supportingIngredients.map((ing, i) => (
                      <span key={ing.key}>
                        {i > 0 && ', '}
                        {ing.name} <span className="pdp-supporting-benefit">({ing.benefit.toLowerCase()})</span>
                      </span>
                    ))}
                  </p>
                )}
                <p className="pdp-pack-note">The full ingredient list is printed on the pack.</p>
              </div>
            </div>
          )}
        </div>

        <ProductReviews productId={product.id} productName={product.name} />
      </div>
    </div>
  );
}
