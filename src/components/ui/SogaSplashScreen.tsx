import React, { useState, useEffect } from 'react';
import { SogaSymbol } from './SogaLogo';

interface SogaSplashScreenProps {
  onFinish?: () => void;
  duration?: number;
}

export const SogaSplashScreen: React.FC<SogaSplashScreenProps> = ({
  onFinish,
  duration = 1800,
}) => {
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Start fade out slightly before completion
    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, duration - 400);

    const finishTimer = setTimeout(() => {
      setIsVisible(false);
      onFinish?.();
    }, duration);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [duration, onFinish]);

  const handleDismiss = () => {
    setIsFadingOut(true);
    setTimeout(() => {
      setIsVisible(false);
      onFinish?.();
    }, 200);
  };

  if (!isVisible) return null;

  return (
    <div
      onClick={handleDismiss}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0E14] text-white select-none transition-all duration-500 ease-out cursor-pointer ${
        isFadingOut ? 'opacity-0 scale-102 pointer-events-none' : 'opacity-100 scale-100'
      }`}
      aria-label="SÖGA - Carregando experiência de leitura"
    >
      {/* Background ambient lighting */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] sm:w-[460px] h-[340px] sm:h-[460px] bg-[#FF5500]/20 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180px] h-[180px] bg-[#FF7700]/30 rounded-full blur-[60px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center px-4 space-y-6">
        {/* Animated 3D Spinning SÖGA 'S' Emblem */}
        <div className="relative flex items-center justify-center">
          {/* Glowing outer rotating halo */}
          <div className="absolute -inset-4 rounded-full border border-[#FF5500]/30 border-dashed animate-spin-slow pointer-events-none" />
          
          {/* Central Logo Container with smooth continuous 3D rotation of the letter S */}
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-[#121620] border-2 border-[#FF5500]/50 shadow-[0_0_40px_rgba(255,85,0,0.5)] flex items-center justify-center transform transition-transform duration-700">
            <div className="animate-soga-spin">
              <SogaSymbol size={64} withOrangeAccent={true} strokeWidth={3.2} />
            </div>
          </div>
        </div>

        {/* Brand reveal with high-impact typography */}
        <div className="space-y-1.5 animate-fadeInUp">
          <div className="flex items-center justify-center tracking-[0.25em] font-extrabold text-3xl sm:text-4xl font-sans drop-shadow-md">
            <span>S</span>
            <span className="text-[#FF5500] drop-shadow-[0_0_15px_rgba(255,85,0,0.8)]">Ö</span>
            <span>GA</span>
          </div>
          <p className="text-[11px] sm:text-xs tracking-[0.35em] text-neutral-400 uppercase font-semibold font-sans">
            MANGÁS · HISTÓRIAS · QUADRINHOS
          </p>
        </div>

        {/* Elegant loading progress line */}
        <div className="w-48 sm:w-56 h-1 bg-white/10 rounded-full overflow-hidden mt-4">
          <div className="h-full bg-gradient-to-r from-[#FF5500] via-[#FF8800] to-[#FF5500] rounded-full animate-soga-progress" />
        </div>

        {/* Skip hint */}
        <span className="text-[10px] text-neutral-500 font-mono tracking-wider pt-2">
          Toque para entrar
        </span>
      </div>
    </div>
  );
};
