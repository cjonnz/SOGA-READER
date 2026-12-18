import React from 'react';
import { cn } from '@/lib/utils';

interface SogaBadgeProps {
  children: React.ReactNode;
  variant?: 'brand' | 'neutral' | 'success' | 'warning' | 'danger' | 'purple';
  size?: 'xs' | 'sm';
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<SogaBadgeProps['variant']>, string> = {
  brand: 'bg-[#F12D70]/15 text-[#F12D70] border-[#F12D70]/35',
  purple: 'bg-[#7526C7]/20 text-[#D4B5FF] border-[#7526C7]/40',
  neutral: 'bg-white/5 text-[var(--color-text-muted)] border-[var(--color-border)]',
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  warning: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  danger: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
};

export const SogaBadge: React.FC<SogaBadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'xs',
  className,
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border font-mono font-semibold tracking-wide',
        size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs',
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      {children}
    </span>
  );
};
