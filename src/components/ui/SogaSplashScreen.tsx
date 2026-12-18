import React, { useState, useEffect } from 'react';
import { YomiSymbol } from './SogaLogo';

interface YomiSplashScreenProps {
  onFinish?: () => void;
  duration?: number;
}

export const YomiSplashScreen: React.FC<YomiSplashScreenProps> = ({
  onFinish,
  duration = 1350,
}) => {
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, Math.max(400, duration - 350));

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
    }, 180);
  };

  if (!isVisible) return null;

  return (
    <div
      onClick={handleDismiss}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#100B18] text-[#F5F0F2] select-none transition-all duration-400 ease-out cursor-pointer ${
        isFadingOut ? 'opacity-0 scale-102 pointer-events-none' : 'opacity-100 scale-100'
      }`}
      aria-label="YOMI - Carregando plataforma de leitura"
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[440px] h-[320px] sm:h-[440px] bg-[#7526C7]/20 rounded-full blur-[110px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180px] h-[180px] bg-[#F12D70]/18 rounded-full blur-[70px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-5">
        <div className="relative flex items-center justify-center">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-[#21132F] border border-[#7526C7]/40 shadow-2xl flex items-center justify-center p-2 animate-soga-spin">
            <YomiSymbol size={80} className="rounded-2xl border-0" />
          </div>
        </div>

        <div className="space-y-2 animate-fadeInUp flex flex-col items-center">
          <img
            src="/assets/brand/logo/yomi-logo.svg"
            alt="YOMI — Leia · Descubra · Explore"
            className="h-14 sm:h-16 w-auto"
          />
        </div>

        <div className="w-48 sm:w-56 h-1 bg-white/10 rounded-full overflow-hidden mt-2">
          <div className="h-full bg-gradient-to-r from-[#7526C7] via-[#F12D70] to-[#F12D70] rounded-full animate-soga-progress" />
        </div>

        <span className="text-[11px] text-[#B8ADCA] tracking-wider pt-1">
          Toque para entrar
        </span>
      </div>
    </div>
  );
};

export const SogaSplashScreen = YomiSplashScreen;
