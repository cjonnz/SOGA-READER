import React, { useState, useRef, useEffect } from 'react';
import { Scroll, BookOpen, Columns, Check, ChevronDown } from 'lucide-react';

export type ReaderDisplayMode = 'WEBTOON' | 'MANGA_RTL' | 'HQ_LTR';

interface ReaderModeSelectorProps {
  currentMode: ReaderDisplayMode;
  onSelectMode: (mode: ReaderDisplayMode) => void;
  variant?: 'toolbar' | 'bottom' | 'modal';
}

interface ModeOption {
  id: ReaderDisplayMode;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  icon: React.ReactNode;
}

export const ReaderModeSelector: React.FC<ReaderModeSelectorProps> = ({
  currentMode,
  onSelectMode,
  variant = 'toolbar',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const options: ModeOption[] = [
    {
      id: 'WEBTOON',
      label: 'Webtoon (Vertical)',
      shortLabel: 'Webtoon',
      badge: 'Scroll Contínuo',
      description: 'Páginas empilhadas com rolagem contínua (padrão para Manhwas/Webtoons)',
      icon: <Scroll size={22} className="shrink-0 stroke-[2.2]" />,
    },
    {
      id: 'MANGA_RTL',
      label: 'Mangá (Direita para Esquerda - RTL)',
      shortLabel: 'Mangá (RTL)',
      badge: 'Padrão Japonês ◀',
      description: 'Página por página da direita para a esquerda ao clicar ou com setas',
      icon: <BookOpen size={22} className="shrink-0 stroke-[2.2]" />,
    },
    {
      id: 'HQ_LTR',
      label: 'HQ / Ocidental (Esquerda para Direita - LTR)',
      shortLabel: 'HQ / Comic (LTR)',
      badge: 'Padrão Ocidental ▶',
      description: 'Página por página da esquerda para a direita ao avançar',
      icon: <Columns size={22} className="shrink-0 stroke-[2.2]" />,
    },
  ];

  const currentOption = options.find((o) => o.id === currentMode) || options[0];

  // Variante para o Modal de Ajustes (Exibição Completa)
  if (variant === 'modal') {
    return (
      <div className="space-y-2.5">
        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Modo e Direção de Leitura
        </label>
        <div className="grid grid-cols-1 gap-2.5">
          {options.map((opt) => {
            const isSelected = opt.id === currentMode;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectMode(opt.id)}
                className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#FF5500] bg-[#FF5500]/10 text-white shadow-xs'
                    : 'border-neutral-800 bg-neutral-900/60 hover:bg-neutral-800 text-neutral-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2.5 rounded-lg ${
                      isSelected
                        ? 'bg-[#FF5500] text-white'
                        : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {opt.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{opt.label}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 font-mono text-neutral-300">
                        {opt.badge}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-400 mt-0.5">{opt.description}</p>
                  </div>
                </div>
                {isSelected && (
                  <Check size={20} className="text-[#FF5500] shrink-0 ml-2" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Variante para a Barra Inferior (Bottom HUD)
  if (variant === 'bottom') {
    return (
      <div className="relative" ref={containerRef}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }}
          className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-2 border border-white/15 transition-all cursor-pointer"
          title={`Modo de leitura atual: ${currentOption.label}. Clique para alterar.`}
        >
          {currentOption.icon}
          <span className="hidden sm:inline font-sans">{currentOption.shortLabel}</span>
          <ChevronDown size={16} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div 
            className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 w-72 sm:w-80 p-2 rounded-2xl bg-[#121217] border border-neutral-700 shadow-2xl z-50 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-2 border-b border-neutral-800 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Escolha o Modo de Leitura
            </div>
            <div className="p-1 space-y-1">
              {options.map((opt) => {
                const isSelected = opt.id === currentMode;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSelectMode(opt.id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FF5500] text-white font-semibold'
                        : 'hover:bg-white/10 text-neutral-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {opt.icon}
                      <div>
                        <div className="text-xs font-medium">{opt.label}</div>
                        <div className={`text-[10px] ${isSelected ? 'text-white/80' : 'text-neutral-400'}`}>
                          {opt.badge}
                        </div>
                      </div>
                    </div>
                    {isSelected && <Check size={18} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Variante Padrão para a Barra Superior (Top HUD)
  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center gap-2 border border-white/15 transition-all cursor-pointer"
        title={`Modo de Leitura: ${currentOption.label} (Clique para alterar)`}
      >
        {currentOption.icon}
        <span className="hidden md:inline text-xs font-semibold tracking-wide">
          {currentOption.shortLabel}
        </span>
        <ChevronDown size={16} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div 
          className="absolute top-full mt-2 right-0 w-72 sm:w-84 p-2 rounded-2xl bg-[#121217] border border-neutral-700 shadow-2xl z-50 animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-2 border-b border-neutral-800 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
            <span>Modo de Leitura</span>
            <span className="text-[10px] text-[#FF5500] font-mono">Configurável</span>
          </div>

          <div className="p-1 space-y-1 mt-1">
            {options.map((opt) => {
              const isSelected = opt.id === currentMode;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onSelectMode(opt.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#FF5500] text-white font-semibold shadow-xs'
                      : 'hover:bg-white/10 text-neutral-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={isSelected ? 'text-white' : 'text-[#FF5500]'}>
                      {opt.icon}
                    </div>
                    <div>
                      <div className="text-xs font-medium">{opt.label}</div>
                      <div className={`text-[10px] line-clamp-1 ${isSelected ? 'text-white/80' : 'text-neutral-400'}`}>
                        {opt.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && <Check size={18} className="shrink-0 ml-2" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
