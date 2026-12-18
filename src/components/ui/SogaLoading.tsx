import React from 'react';
import { motion } from 'motion/react';

interface SogaLoadingProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  fullscreen?: boolean;
}

export const SogaLoading: React.FC<SogaLoadingProps> = ({
  size = 'md',
  label = 'Abrindo capítulo...',
  fullscreen = false,
}) => {
  const pixelSizes = {
    sm: 24,
    md: 40,
    lg: 64,
  };

  const currentSize = pixelSizes[size];

  const content = (
    <div className="flex flex-col items-center justify-center gap-3 select-none">
      <div className="relative flex items-center justify-center" style={{ width: currentSize, height: currentSize }}>
        <svg
          width={currentSize}
          height={currentSize}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="text-[var(--color-primary)]"
        >
          <circle
            cx="24"
            cy="24"
            r="16"
            stroke="currentColor"
            strokeWidth="2"
            opacity="0.18"
          />
          <motion.circle
            cx="24"
            cy="24"
            r="16"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="64 40"
            animate={{ rotate: 360 }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
          />
        </svg>
      </div>

      {label && (
        <p className="text-xs font-medium tracking-wider text-[var(--color-text-muted)] font-sans uppercase">
          {label}
        </p>
      )}
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-background)] transition-colors">
        {content}
      </div>
    );
  }

  return content;
};

export const YomiLoading = SogaLoading;

export const SogaSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`animate-pulse bg-[var(--color-surface-elevated)] rounded-lg ${className}`}
    />
  );
};
