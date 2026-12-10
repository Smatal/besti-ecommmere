'use client';

import React from 'react';
import { useCart } from '@/frontend/context/CartContext';
import { Sun, Sparkles, Dna, Target, Leaf, Droplets, ArrowRight } from 'lucide-react';

interface ConcernsSectionProps {
  onSelectCategory?: (category: string) => void;
}

export function ConcernsSection({ onSelectCategory }: ConcernsSectionProps) {
  const { openPdp } = useCart();

  const handleConcernClick = (cat?: string, pdpId?: string) => {
    if (pdpId) {
      openPdp(pdpId);
      return;
    }
    if (cat && onSelectCategory) {
      onSelectCategory(cat);
    }
    document.getElementById('bestsellers')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      className="section-padding"
      style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border-light)' }}
      id="concerns"
    >
      <div className="container">
        <div className="section-header">
          <span className="section-subhead">Targeted Treatments</span>
          <h2 className="section-title">Shop by Skin &amp; Scalp Concern</h2>
          <p className="section-description">
            We recommend products based on your skin type, sensitivity and specific concerns. Pick
            yours to see the right combination.
          </p>
        </div>

        <div className="concern-grid">
          {/* Sun Protection */}
          <div
            className="concern-card"
            onClick={() => handleConcernClick('sunscreen')}
            style={{ cursor: 'pointer' }}
          >
            <div
              className="concern-icon-bubble"
              style={{ background: 'var(--amber-subtle)', color: 'var(--amber-primary)' }}
            >
              <Sun size={24} strokeWidth={1.8} />
            </div>
            <h3 className="concern-title">Sun Damage &amp; Tanning</h3>
            <p className="concern-desc">
              Aqua Gel Sunscreen SPF 50+ PA++++ for dry and sensitive skin, Tinted Sunscreen for oily
              and combination skin.
            </p>
            <span className="concern-link">
              <span>View Sunscreens</span>
              <ArrowRight size={14} strokeWidth={2.2} />
            </span>
          </div>

          {/* Pigmentation & Spots */}
          <div
            className="concern-card"
            onClick={() => handleConcernClick('serums')}
            style={{ cursor: 'pointer' }}
          >
            <div
              className="concern-icon-bubble"
              style={{ background: 'var(--wine-subtle)', color: 'var(--wine-primary)' }}
            >
              <Sparkles size={24} strokeWidth={1.8} />
            </div>
            <h3 className="concern-title">Dark Spots &amp; Melasma</h3>
            <p className="concern-desc">
              Kojic Acid Serum with 2% Kojic Acid and 1% Alpha Arbutin, paired with Niacinamide Serum
              for the look of dark spots and uneven tone.
            </p>
            <span className="concern-link">
              <span>View Serums</span>
              <ArrowRight size={14} strokeWidth={2.2} />
            </span>
          </div>

          {/* Anti-Aging & Loss of Bounce */}
          <div
            className="concern-card"
            onClick={() => handleConcernClick(undefined, 'collagen')}
            style={{ cursor: 'pointer' }}
          >
            <div
              className="concern-icon-bubble"
              style={{ background: 'var(--sapphire-subtle)', color: 'var(--sapphire-primary)' }}
            >
              <Dna size={24} strokeWidth={1.8} />
            </div>
            <h3 className="concern-title">Fine Lines &amp; Loss of Firmness</h3>
            <p className="concern-desc">
              Collagen Peptide Serum with Copper Tripeptide-1 and peptides for smoother, firmer-looking
              skin.
            </p>
            <span className="concern-link">
              <span>View Collagen Peptide Serum</span>
              <ArrowRight size={14} strokeWidth={2.2} />
            </span>
          </div>

          {/* Acne & Clogged Pores */}
          <div
            className="concern-card"
            onClick={() => handleConcernClick(undefined, 'antiacne')}
            style={{ cursor: 'pointer' }}
          >
            <div
              className="concern-icon-bubble"
              style={{ background: 'var(--berry-subtle)', color: 'var(--berry-primary)' }}
            >
              <Target size={24} strokeWidth={1.8} />
            </div>
            <h3 className="concern-title">Acne &amp; Clogged Pores</h3>
            <p className="concern-desc">
              Anti-Acne Serum with Salicylic Acid, Mandelic Acid and Zinc PCA, with Glycolic Acid Face
              Wash for oily skin.
            </p>
            <span className="concern-link">
              <span>View Anti-Acne Serum</span>
              <ArrowRight size={14} strokeWidth={2.2} />
            </span>
          </div>

          {/* Dandruff & Scalp Flakes */}
          <div
            className="concern-card"
            onClick={() => handleConcernClick('haircare')}
            style={{ cursor: 'pointer' }}
          >
            <div
              className="concern-icon-bubble"
              style={{ background: 'var(--forest-subtle)', color: 'var(--forest-primary)' }}
            >
              <Leaf size={24} strokeWidth={1.8} />
            </div>
            <h3 className="concern-title">Dandruff &amp; Frizzy Hair</h3>
            <p className="concern-desc">
              Dandruff-Free Shampoo with Ciclopirox Olamine and Tea Tree Oil, followed by Hair
              Conditioner with Argan Oil.
            </p>
            <span className="concern-link">
              <span>View Hair Care</span>
              <ArrowRight size={14} strokeWidth={2.2} />
            </span>
          </div>

          {/* Dryness & Damaged Barrier */}
          <div
            className="concern-card"
            onClick={() => handleConcernClick(undefined, 'lotion')}
            style={{ cursor: 'pointer' }}
          >
            <div
              className="concern-icon-bubble"
              style={{ background: 'var(--teal-subtle)', color: 'var(--teal-primary)' }}
            >
              <Droplets size={24} strokeWidth={1.8} />
            </div>
            <h3 className="concern-title">Dryness &amp; Barrier Support</h3>
            <p className="concern-desc">
              Moisturizer Lotion with Ceramides NP, AP and EOP, Hyaluronic Acid and Squalane for lasting
              moisturisation.
            </p>
            <span className="concern-link">
              <span>View Moisturizer Lotion</span>
              <ArrowRight size={14} strokeWidth={2.2} />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

