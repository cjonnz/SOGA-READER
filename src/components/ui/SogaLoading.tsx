import React from 'react';
import { motion } from 'motion/react';

interface SogaLoadingProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  fullscreen?: boolean;
}

export const SogaLoading: React.FC<SogaLoadingProps> = ({
  size = 'md',
  label = 'Abrindo história...',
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
      {/* SÖGA LOOP Minimalist Animation */}
      <div className="relative flex items-center justify-center" style={{ width: currentSize, height: currentSize }}>
        <svg
          width={currentSize}
          height={currentSize}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="text-neutral-900 dark:text-neutral-100"
        >
          {/* Umlaut dots with subtle opacity pulse */}
          <motion.circle
            cx="19"
            cy="10"
            r="2"
            fill="currentColor"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.circle
            cx="29"
            cy="10"
            r="2"
            fill="currentColor"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
          />

          {/* Background subtle ring */}
          <circle
            cx="24"
            cy="27"
            r="12"
            stroke="currentColor"
            strokeWidth="2"
            opacity="0.15"
          />

          {/* SÖGA Loop foreground aperture */}
          <motion.circle
            cx="24"
            cy="27"
            r="12"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeDasharray="45 30"
            animate={{ rotate: 360 }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
          />
        </svg>
      </div>

      {label && (
        <p className="text-xs font-medium tracking-wider text-neutral-500 dark:text-neutral-400 font-sans uppercase">
          {label}
        </p>
      )}
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAF9F6] dark:bg-[#121214] amoled:bg-black transition-colors">
        {content}
      </div>
    );
  }

  return content;
};

export const SogaSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div 
      className={`animate-pulse bg-neutral-200/70 dark:bg-neutral-800/60 rounded-md ${className}`} 
    />
  );
};
