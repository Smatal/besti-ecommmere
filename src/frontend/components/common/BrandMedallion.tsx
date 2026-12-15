'use client';

import React, { useId } from 'react';

interface BrandMedallionProps {
  size?: number;
  className?: string;
  compact?: boolean;
}

/**
 * Vector emblem of the Bestie Cares black-and-gold circular medallion.
 * Shared across the storefront header and editorial hero lockup.
 */
export function BrandMedallion({ size = 160, className = '', compact = false }: BrandMedallionProps) {
  const uid = useId().replace(/:/g, '');
  const ringGrad = `bcRing-${uid}`;
  const textGrad = `bcText-${uid}`;
  const discGrad = `bcDisc-${uid}`;
  const heartGrad = `bcHeart-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={discGrad} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#26211b" />
          <stop offset="55%" stopColor="#12100d" />
          <stop offset="100%" stopColor="#070605" />
        </radialGradient>

        <linearGradient id={ringGrad} x1="20" y1="16" x2="200" y2="204" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8e39a" />
          <stop offset="30%" stopColor="#dfb648" />
          <stop offset="65%" stopColor="#b98a22" />
          <stop offset="100%" stopColor="#f3d67d" />
        </linearGradient>

        <linearGradient id={textGrad} x1="40" y1="45" x2="180" y2="155" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f9e69f" />
          <stop offset="48%" stopColor="#e2b94e" />
          <stop offset="100%" stopColor="#c59425" />
        </linearGradient>

        <linearGradient id={heartGrad} x1="92" y1="146" x2="128" y2="182" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fce8a6" />
          <stop offset="50%" stopColor="#dfb446" />
          <stop offset="100%" stopColor="#9f7219" />
        </linearGradient>
      </defs>

      {/* Outer dark bezel */}
      <circle cx="110" cy="110" r="106" fill="#12100d" />

      {/* Outer & inner metallic gold rings */}
      <circle cx="110" cy="110" r="102" fill={`url(#${discGrad})`} stroke={`url(#${ringGrad})`} strokeWidth="4.5" />
      <circle
        cx="110"
        cy="110"
        r="95.5"
        fill="none"
        stroke={`url(#${ringGrad})`}
        strokeOpacity="0.65"
        strokeWidth="1.2"
      />

      {/* Bestie Cares script wordmark */}
      <g transform="rotate(-4 110 92)">
        <text
          x="110"
          y="88"
          textAnchor="middle"
          fill={`url(#${textGrad})`}
          style={{
            fontFamily: "var(--font-script), 'Great Vibes', 'Brush Script MT', cursive",
            fontSize: compact ? '48px' : '46px',
            fontWeight: 400,
            letterSpacing: '0.01em',
          }}
        >
          Bestie
        </text>
        <text
          x="112"
          y="134"
          textAnchor="middle"
          fill={`url(#${textGrad})`}
          style={{
            fontFamily: "var(--font-script), 'Great Vibes', 'Brush Script MT', cursive",
            fontSize: compact ? '48px' : '46px',
            fontWeight: 400,
            letterSpacing: '0.01em',
          }}
        >
          Cares
        </text>
      </g>

      {/* Faceted golden heart ornament */}
      <path
        d="M110 183.5l-2.3-2.08C98.9 173.4 93 168.05 93 161.45c0-5.22 4.1-9.3 9.35-9.3 2.95 0 5.78 1.38 7.65 3.55 1.87-2.17 4.7-3.55 7.65-3.55 5.25 0 9.35 4.08 9.35 9.3 0 6.6-5.9 11.95-14.7 19.97L110 183.5z"
        fill={`url(#${heartGrad})`}
      />
      <path
        d="M102.35 153.65c-3.95 0-7.25 3.05-7.6 6.95 1.7-3.15 4.95-4.4 7.75-4.4 2.4 0 5.1 1.1 7.5 3.25-1.55-3.55-4.35-5.8-7.65-5.8z"
        fill="#fff6cf"
        fillOpacity="0.45"
      />
    </svg>
  );
}

