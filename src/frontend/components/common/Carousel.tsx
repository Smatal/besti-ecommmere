'use client';

import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CarouselProps {
  title: string;
  id?: string;
  intro?: string;
  children: React.ReactNode;
  className?: string;
}

/** A section with a serif title, arrow buttons on the right and a snap-scrolling row of cards. */
export function Carousel({ title, id, intro, children, className = '' }: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <section className={`carousel-section ${className}`} id={id}>
      <div className="container">
        <div className="carousel-head">
          <div>
            <h2 className="sec-title">{title}</h2>
            {intro && <p className="sec-intro">{intro}</p>}
          </div>
          <div className="carousel-arrows">
            <button type="button" className="arrow-btn" onClick={() => scroll(-1)} aria-label="Scroll left">
              <ChevronLeft size={18} strokeWidth={1.8} />
            </button>
            <button type="button" className="arrow-btn" onClick={() => scroll(1)} aria-label="Scroll right">
              <ChevronRight size={18} strokeWidth={1.8} />
            </button>
          </div>
        </div>
        <div className="carousel-track" ref={trackRef}>
          {children}
        </div>
      </div>
    </section>
  );
}
