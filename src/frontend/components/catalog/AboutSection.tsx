import React from 'react';
import { Droplets, Leaf, ShieldCheck } from 'lucide-react';

const BENEFITS = [
  {
    icon: Droplets,
    tone: 'cream',
    title: 'Matched to your skin type',
    text: 'Separate picks for dry or sensitive, oily and combination skin, so nothing is one-size-fits-all.',
  },
  {
    icon: ShieldCheck,
    tone: 'lavender',
    title: 'Dermatologically tested',
    text: 'Gentle, skin-conscious formulations you can introduce gradually and build on at your own pace.',
  },
  {
    icon: Leaf,
    tone: 'pink',
    title: 'Ingredients explained simply',
    text: 'Every product shows what is inside and what it does for your skin or hair, in plain words.',
  },
];

export function AboutSection() {
  return (
    <section className="about" id="about">
      <div className="container">
        <span className="eyebrow">About us</span>
        <h2 className="about-statement">
          We don&rsquo;t believe in one-size-fits-all skincare. We recommend products based on your unique skin
          type, sensitivity and concerns, helping you find the care that&rsquo;s right for you.
        </h2>
        <div className="benefits">
          {BENEFITS.map(({ icon: Icon, tone, title, text }) => (
            <div className="benefit" key={title}>
              <span className={`benefit-icon tone-${tone}`}>
                <Icon size={22} strokeWidth={1.5} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
