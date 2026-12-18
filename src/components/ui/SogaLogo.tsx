import React from 'react';

interface YomiLogoProps {
  variant?: 'full' | 'symbol' | 'compact' | 'monogram';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  inverted?: boolean;
  animateOnHover?: boolean;
}

export const YomiSymbol: React.FC<{
  size?: number;
  className?: string;
  strokeWidth?: number;
  withAccent?: boolean;
  withOrangeAccent?: boolean;
  isSpinning?: boolean;
}> = ({
  size = 32,
  className = '',
  isSpinning = false,
}) => {
  return (
    <img
      src="/assets/brand/icons/yomi-icon-192.png"
      alt="YOMI"
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size }}
      className={`inline-block shrink-0 rounded-xl object-cover border border-white/10 transition-transform duration-500 ease-out ${
        isSpinning ? 'scale-105' : ''
      } ${className}`}
    />
  );
};

export const YomiLogo: React.FC<YomiLogoProps> = ({
  variant = 'full',
  size = 'md',
  className = '',
}) => {
  const iconSizes = {
    xs: 22,
    sm: 26,
    md: 34,
    lg: 40,
    xl: 48,
  };

  const wordmarkHeights = {
    xs: 'h-6',
    sm: 'h-7',
    md: 'h-9',
    lg: 'h-10',
    xl: 'h-12',
  };

  if (variant === 'symbol' || variant === 'compact' || variant === 'monogram') {
    return (
      <span
        className={`inline-flex items-center justify-center select-none group cursor-pointer ${className}`}
        title="YOMI — Leia · Descubra · Explore"
      >
        <YomiSymbol
          size={iconSizes[size]}
          className="group-hover:scale-105 shadow-sm"
        />
      </span>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none group cursor-pointer ${className}`}
      title="YOMI — Leia · Descubra · Explore"
    >
      <YomiSymbol
        size={iconSizes[size]}
        className="group-hover:scale-105 shadow-sm"
      />
      <img
        src="/assets/brand/logo/yomi-logo.svg"
        alt="YOMI — Leia · Descubra · Explore"
        draggable={false}
        className={`${wordmarkHeights[size]} w-auto object-contain hidden sm:block`}
      />
      <span className="sm:hidden font-display font-extrabold tracking-tight text-base text-[var(--color-text)]">
        YOM<span className="text-[var(--color-primary)]">i</span>
      </span>
    </div>
  );
};

// Backwards-compatible aliases during incremental migration
export const SogaSymbol = YomiSymbol;
export const SogaLogo = YomiLogo;
