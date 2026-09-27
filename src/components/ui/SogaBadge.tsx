import React from 'react';
import { CachedImage } from './CachedImage';

interface SogaBadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'outline' | 'subtle' | 'success' | 'warning' | 'danger' | 'accent' | 'brand';
  size?: 'xs' | 'sm';
  className?: string;
}

export const SogaBadge: React.FC<SogaBadgeProps> = ({
  children,
  variant = 'default',
  size = 'sm',
  className = '',
}) => {
  const sizeStyles = {
    xs: 'text-[11px] px-2 py-0.5 tracking-wider font-semibold',
    sm: 'text-xs px-2.5 py-1 tracking-normal font-medium',
  };

  const variantStyles = {
    default: 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900',
    brand: 'bg-orange-500/10 text-orange-600 border border-orange-500/30 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/40 font-semibold',
    outline: 'border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300',
    subtle: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800',
    warning: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800',
    danger: 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800',
    accent: 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800',
  };

  return (
    <span
      className={`inline-flex items-center justify-center font-sans font-medium rounded uppercase whitespace-nowrap ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const SogaCover: React.FC<{
  src: string;
  alt: string;
  aspectRatio?: 'portrait' | 'square' | 'banner';
  className?: string;
  badge?: string;
  showHoverEffect?: boolean;
}> = ({
  src,
  alt,
  aspectRatio = 'portrait',
  className = '',
  badge,
  showHoverEffect = true,
}) => {
  const aspects = {
    portrait: 'aspect-[2/3]',
    square: 'aspect-square',
    banner: 'aspect-[16/9]',
  };

  return (
    <div className={`relative overflow-hidden rounded-md bg-neutral-100 dark:bg-neutral-800 ${aspects[aspectRatio]} ${className}`}>
      <CachedImage
        src={src}
        alt={alt}
        className={`w-full h-full object-cover transition-transform duration-300 ${
          showHoverEffect ? 'group-hover:scale-[1.03]' : ''
        }`}
      />
      {badge && (
        <div className="absolute top-2 left-2 z-10">
          <span className="bg-black/75 backdrop-blur-xs text-white text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded uppercase">
            {badge}
          </span>
        </div>
      )}
    </div>
  );
};

export const SogaEmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}> = ({ title, description, actionLabel, onAction, icon }) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 sm:p-12 my-6 rounded-2xl border border-dashed border-[#E4E4E7] dark:border-neutral-800 bg-white dark:bg-[#18181F] shadow-xs">
      {icon && <div className="mb-4 text-[#FF5500]">{icon}</div>}
      <h3 className="font-serif text-xl font-medium text-[#121217] dark:text-neutral-100 mb-1.5">
        {title}
      </h3>
      <p className="font-sans text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 max-w-sm mb-5 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="text-xs font-semibold px-5 py-2.5 bg-[#FF5500] hover:bg-[#E64D00] text-white rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
