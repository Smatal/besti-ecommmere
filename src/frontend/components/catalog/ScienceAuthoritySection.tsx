import React from 'react';

export function ScienceAuthoritySection() {
  return (
    <section className="section-padding authority-section" id="about-us">
      <div className="container authority-grid">
        <div className="authority-text-col">
          <span className="section-subhead" style={{ marginBottom: '12px' }}>
            About Bestie Cares
          </span>
          <div className="quote-symbol">“</div>
          <p className="authority-quote">
            At BestieCares, we don&apos;t believe in <strong>one-size-fits-all skincare</strong>. We
            recommend products based on your unique skin type, sensitivity and specific skin
            concerns, helping you find the care that&apos;s right for your skin.
          </p>
          <div className="authority-bio">
            <h4>More Than Skincare, It&apos;s Bestie Care!</h4>
            <p>Love • Care • Compassion • Trust</p>
          </div>
        </div>

        <div className="promise-checklist">
          <div className="promise-item">
            <span className="check-icon">✓</span>
            <div>
              <h5>Matched to Your Skin Type</h5>
              <p>Separate picks for dry or sensitive, oily and combination skin.</p>
            </div>
          </div>
          <div className="promise-item">
            <span className="check-icon">✓</span>
            <div>
              <h5>One Concern, One Right Combination</h5>
              <p>Routines built for the concern you want to care for.</p>
            </div>
          </div>
          <div className="promise-item">
            <span className="check-icon">✓</span>
            <div>
              <h5>Ingredients Explained Simply</h5>
              <p>Every product shows what&apos;s inside and what it does for your skin or hair.</p>
            </div>
          </div>
          <div className="promise-item">
            <span className="check-icon">✓</span>
            <div>
              <h5>Gentle, Skin-Conscious Care</h5>
              <p>Introduce actives gradually and build the routine at your pace.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

