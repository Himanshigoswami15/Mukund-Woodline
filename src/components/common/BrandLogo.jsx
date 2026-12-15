import React from 'react';
import { Link } from 'react-router-dom';

/**
 * BrandLogo: Official MW tree monogram (borderless, seamless transparent background)
 * + "MUKUND WOODLINE" wordmark image beside it, responsive across mobile, tablet & desktop.
 */
export default function BrandLogo({
  size = 'md',       // 'xs', 'sm', 'md', 'lg', 'xl'
  variant = 'light', // 'light' | 'dark'
  asLink = true,
  className = ''
}) {
  const sizeClassMap = {
    xs: {
      monogram: 'h-7 sm:h-9 w-auto',
      wordmark: 'h-5 sm:h-6.5 w-auto',
      gap: 'gap-1.5',
    },
    sm: {
      monogram: 'h-8 sm:h-11 w-auto',
      wordmark: 'h-6 sm:h-8 w-auto',
      gap: 'gap-1.5 sm:gap-2',
    },
    md: {
      monogram: 'h-7 min-[375px]:h-8.5 sm:h-11 lg:h-13 w-auto',
      wordmark: 'h-5 min-[375px]:h-6 sm:h-8.5 lg:h-10 w-auto',
      gap: 'gap-1.5 sm:gap-2.5',
    },
    lg: {
      monogram: 'h-12 sm:h-16 lg:h-[72px] w-auto',
      wordmark: 'h-9 sm:h-12 lg:h-[52px] w-auto',
      gap: 'gap-2.5 sm:gap-3.5',
    },
    xl: {
      monogram: 'h-16 sm:h-20 lg:h-[92px] w-auto',
      wordmark: 'h-11 sm:h-14 lg:h-[66px] w-auto',
      gap: 'gap-3 sm:gap-4',
    },
  };

  const s = sizeClassMap[size] || sizeClassMap.md;
  const isDark = variant === 'dark';

  const content = (
    <div className={`inline-flex items-center group select-none min-w-0 ${s.gap} ${className}`}>
      {/* MW tree monogram — borderless, blends into background */}
      <img
        src="/logo-monogram.png"
        alt="MW Monogram"
        draggable={false}
        loading="eager"
        className={`object-contain shrink-0 transition-transform duration-300 group-hover:scale-[1.03] ${s.monogram}`}
      />

      {/* MUKUND WOODLINE wordmark image */}
      <img
        src={isDark ? '/logo-wordmark-light.png' : '/logo-wordmark.png'}
        alt="Mukund Woodline — Strength in Every Grain"
        draggable={false}
        loading="eager"
        className={`object-contain shrink min-w-0 ${s.wordmark}`}
      />
    </div>
  );

  if (asLink) {
    return (
      <Link to="/" className="inline-flex items-center min-w-0 max-w-full shrink" aria-label="Mukund Woodline Home">
        {content}
      </Link>
    );
  }

  return content;
}
