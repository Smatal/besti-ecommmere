import React from 'react';
import { Star } from 'lucide-react';

/** Five stars, filled to a fraction of `value` out of 5. */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="rv-stars" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="rv-star" style={{ width: size, height: size }}>
            <Star size={size} className="rv-star-empty" strokeWidth={1.6} />
            <span className="rv-star-fill" style={{ width: `${fill * 100}%` }}>
              <Star size={size} strokeWidth={1.6} />
            </span>
          </span>
        );
      })}
    </span>
  );
}
