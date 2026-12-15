import React from 'react';
import { Link } from 'react-router-dom';

/**
 * BrandLogo: Official MW tree monogram (borderless, seamless transparent background)
 * + "MUKUND WOODLINE" wordmark image beside it.
 */
export default function BrandLogo({
  size = 'md',       // 'xs', 'sm', 'md', 'lg', 'xl'
  variant = 'light', // 'light' | 'dark'
  asLink = true,
  className = ''
}) {
  const sizeMap = {
    xs: { monogram: 36, wordmark: 26, gap: 6 },
    sm: { monogram: 44, wordmark: 32, gap: 8 },
    md: { monogram: 56, wordmark: 40, gap: 10 },
    lg: { monogram: 72, wordmark: 52, gap: 14 },
    xl: { monogram: 92, wordmark: 66, gap: 18 },
  };

  const s = sizeMap[size] || sizeMap.md;
  const isDark = variant === 'dark';

  const content = (
    <div
      className={`inline-flex items-center group select-none ${className}`}
      style={{ gap: s.gap }}
    >
      {/* MW tree monogram — borderless, blends into background */}
      <img
        src="/logo-monogram.png"
        alt="MW Monogram"
        draggable={false}
        loading="eager"
        className="object-contain shrink-0 transition-transform duration-300 group-hover:scale-[1.03]"
        style={{
          height: s.monogram,
          width: 'auto',
        }}
      />

      {/* MUKUND WOODLINE wordmark image */}
      <img
        src={isDark ? '/logo-wordmark-light.png' : '/logo-wordmark.png'}
        alt="Mukund Woodline — Strength in Every Grain"
        draggable={false}
        loading="eager"
        className="object-contain shrink-0"
        style={{
          height: s.wordmark,
          width: 'auto',
        }}
      />
    </div>
  );

  if (asLink) {
    return (
      <Link to="/" className="inline-block shrink-0" aria-label="Mukund Woodline Home">
        {content}
      </Link>
    );
  }

  return content;
}
