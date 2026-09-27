import React, { useState } from 'react';

interface SogaLogoProps {
  variant?: 'full' | 'symbol' | 'compact' | 'monogram';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  inverted?: boolean;
  animateOnHover?: boolean;
}

export const SogaSymbol: React.FC<{ 
  size?: number; 
  className?: string; 
  strokeWidth?: number; 
  withOrangeAccent?: boolean;
  isSpinning?: boolean;
}> = ({ 
  size = 32, 
  className = '',
  strokeWidth = 2.8,
  withOrangeAccent = true,
  isSpinning = false
}) => {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 36 36" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 transition-transform duration-700 ease-in-out ${
        isSpinning ? 'rotate-[360deg] scale-110 drop-shadow-[0_0_12px_rgba(255,85,0,0.8)]' : ''
      } ${className}`}
    >
      {/* SÖGA Iconic Umlaut Dots in Solar Orange (#FF5500) positioned directly above the stylized 'S' */}
      <circle cx="13" cy="5.5" r="2.3" fill={withOrangeAccent ? "#FF5500" : "currentColor"} className="transition-all" />
      <circle cx="23" cy="5.5" r="2.3" fill={withOrangeAccent ? "#FF5500" : "currentColor"} className="transition-all" />
      
      {/* Dynamic S curve stylized like a turning manuscript page / sword slash */}
      <path 
        d="M 25 12 C 24 10.5 21.5 9.5 18 9.5 C 13.5 9.5 10.5 12 10.5 15 C 10.5 19 14.5 20.2 18 21.2 C 22.5 22.5 25.5 24 25.5 27.5 C 25.5 31.5 22 33.5 18 33.5 C 13 33.5 10.5 31.5 9.5 30" 
        stroke="currentColor" 
        strokeWidth={strokeWidth} 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
      {/* Solar Orange Dynamic Ribbon Accent sweeping across the central fold */}
      <path 
        d="M 14.5 20.2 C 17 21 19.5 21.8 22 23" 
        stroke={withOrangeAccent ? "#FF5500" : "currentColor"} 
        strokeWidth={strokeWidth + 0.4} 
        strokeLinecap="round" 
      />
    </svg>
  );
};

export const SogaLogo: React.FC<SogaLogoProps> = ({
  variant = 'full',
  size = 'md',
  className = '',
  inverted = false,
  animateOnHover = true,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);

  const sizeClasses = {
    xs: 'text-xs gap-1.5',
    sm: 'text-sm gap-2',
    md: 'text-base sm:text-lg gap-2.5',
    lg: 'text-xl sm:text-2xl gap-3',
    xl: 'text-2xl sm:text-3xl gap-3.5',
  };

  const symbolSizes = {
    xs: 20,
    sm: 24,
    md: 34,
    lg: 44,
    xl: 52,
  };

  const handleMouseEnter = () => {
    if (animateOnHover) {
      setIsSpinning(true);
    }
  };

  const handleAnimationEnd = () => {
    setIsSpinning(false);
  };

  if (variant === 'symbol' || variant === 'compact') {
    return (
      <span 
        className={`inline-flex items-center justify-center select-none group cursor-pointer ${className}`} 
        title="SÖGA Mangás"
        onMouseEnter={handleMouseEnter}
        onTransitionEnd={handleAnimationEnd}
      >
        <SogaSymbol 
          size={symbolSizes[size]} 
          isSpinning={isSpinning} 
          className="group-hover:rotate-[360deg] group-hover:scale-110 group-hover:drop-shadow-[0_0_12px_rgba(255,85,0,0.8)]" 
        />
      </span>
    );
  }

  return (
    <div 
      className={`inline-flex items-center select-none group cursor-pointer ${sizeClasses[size]} ${className}`}
      title="SÖGA — Leitura Digital de Mangás e Quadrinhos"
      onMouseEnter={handleMouseEnter}
      onTransitionEnd={handleAnimationEnd}
    >
      <div className="relative flex items-center justify-center p-1.5 rounded-xl bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 group-hover:border-[#FF5500]/50 group-hover:shadow-[0_0_15px_rgba(255,85,0,0.35)] transition-all">
        <SogaSymbol 
          size={symbolSizes[size]} 
          isSpinning={isSpinning}
          className="group-hover:rotate-[360deg] transition-transform duration-700 ease-in-out" 
        />
      </div>

      <div className="flex flex-col justify-center leading-none">
        <div className="flex items-center tracking-wider font-extrabold font-sans text-neutral-900 dark:text-white group-hover:text-white transition-colors">
          <span>S</span>
          <span className="text-[#FF5500] drop-shadow-[0_0_8px_rgba(255,85,0,0.6)]">Ö</span>
          <span>GA</span>
        </div>
        {variant === 'full' && (
          <span className="text-[9px] sm:text-[10px] tracking-[0.28em] font-bold text-[#FF5500] uppercase font-sans mt-0.5">
            COMICS
          </span>
        )}
      </div>
    </div>
  );
};
