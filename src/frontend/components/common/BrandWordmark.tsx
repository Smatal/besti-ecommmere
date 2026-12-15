import React from 'react';
import { BrandHeartIcon } from './BrandHeartIcon';

/** The "Bestie Cares" script wordmark with its small heart. */
export function BrandWordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <span className={`wordmark wordmark-${size}`}>
      <span className="wordmark-text">Bestie Cares</span>
      <BrandHeartIcon size={size === 'lg' ? 18 : 14} className="wordmark-heart" />
    </span>
  );
}
