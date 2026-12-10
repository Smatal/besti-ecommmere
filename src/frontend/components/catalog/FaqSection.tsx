'use client';

import React, { useState } from 'react';

const FAQS = [
  {
    q: 'Which sunscreen should I choose?',
    a: 'Our recommendation chart pairs the Aqua Gel Sunscreen SPF 50+ PA++++ with dry and sensitive skin, and the Tinted Sunscreen with oily and combination skin. The Aqua Gel has a lightweight gel texture; the Tinted Sunscreen uses Iron Oxides for a natural-looking tinted finish. Use sunscreen in the morning and reapply according to exposure and the directions on the pack.',
  },
  {
    q: 'Can I use Niacinamide with Kojic Acid or Vitamin C?',
    a: 'Kojic Acid Serum and Niacinamide Serum, and Vitamin C Serum and Niacinamide Serum, can generally be used in the same routine if tolerated. Our kits are suggested combinations, not a requirement to layer every product at once, so introduce active serums gradually, especially on sensitive skin.',
  },
  {
    q: 'How fast is shipping and is Cash on Delivery (COD) available?',
    a: 'Orders are dispatched within 24 hours from our climate-controlled warehouse. Delivery typically takes 2 to 4 business days across metro and tier-2 Indian cities. Cash on Delivery (COD) is fully supported nationwide (prepaid online UPI/card checkout is launching soon).',
  },
  {
    q: 'I have sensitive or acne-prone skin. How should I start?',
    a: 'Choose products by your skin type, sensitivity and tolerance using the routine finder above. Introduce active serums one at a time and avoid starting several exfoliating products together. If you use the Glycolic Acid Face Wash with the Anti-Acne Serum, adjust the frequency or use them on alternate days as tolerated.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section
      className="section-padding"
      style={{ background: 'var(--bg-card)', borderTop: '1px solid var(--border-light)' }}
      id="faq"
    >
      <div className="container" style={{ maxWidth: '860px' }}>
        <div className="section-header">
          <span className="section-subhead">Got Questions? We&apos;ve Got Answers.</span>
          <h2 className="section-title">Frequently Asked Questions</h2>
          <p className="section-description">
            Everything you need to know about our active percentages, certifications, and delivery.
          </p>
        </div>

        <div className="faq-list">
          {FAQS.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div className={`faq-item ${isOpen ? 'active' : ''}`} key={index}>
                <button
                  className="faq-question-btn"
                  onClick={() => toggleFaq(index)}
                  type="button"
                >
                  <span>{item.q}</span>
                  <span className="faq-icon">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && (
                  <div className="faq-answer" style={{ display: 'block' }}>
                    <p>{item.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

