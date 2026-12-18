import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Compass,
  BookMarked,
  User,
  Sparkles,
  Clock,
  Star,
  ArrowRight,
  X,
  CornerDownLeft,
  ShieldCheck,
  MessageSquare,
  Flame
} from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { Series } from '../../types';
import { CachedImage } from './CachedImage';
import { audioFx } from '../../services/audioFx';

interface YomiCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSeries: (seriesId: string) => void;
  onOpenReader: (seriesId: string, chapterId: string, page?: number) => void;
  onNavigateView: (view: 'EXPLORE' | 'LIBRARY' | 'RECOMMENDATIONS' | 'PROFILE' | 'ADMIN' | 'SUGGESTIONS') => void;
  canAccessAdmin?: boolean;
}

export const SogaCommandPalette: React.FC<YomiCommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectSeries,
  onOpenReader,
  onNavigateView,
  canAccessAdmin = false,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const allSeries = sogaStorage.getSeries().filter((s) => s.publication_status === 'PUBLISHED');
  const allChapters = sogaStorage.getChapters();
  const progresses = sogaStorage.getReadingProgress();

  const resumeItems = progresses
    .map((p) => {
      const s = allSeries.find((item) => item.id === p.series_id);
      const c = allChapters.find((item) => item.id === p.chapter_id);
      return { p, s, c };
    })
    .filter((item): item is { p: any; s: Series; c: any } => !!item.s && !!item.c && !item.p.completed)
    .slice(0, 3);

  const filteredSeries = query.trim()
    ? allSeries.filter((s) => {
        const q = query.toLowerCase().trim();
        return (
          s.title.toLowerCase().includes(q) ||
          s.author.toLowerCase().includes(q) ||
          s.artist.toLowerCase().includes(q) ||
          s.genres.some((g) => g.toLowerCase().includes(q)) ||
          s.alternative_titles?.some((alt) => alt.toLowerCase().includes(q))
        );
      }).slice(0, 6)
    : [];

  const navigationItems = [
    { id: 'nav-explore', label: 'Explorar Catálogo', icon: Compass, action: () => onNavigateView('EXPLORE') },
    { id: 'nav-library', label: 'Minha Biblioteca & Favoritos', icon: BookMarked, action: () => onNavigateView('LIBRARY') },
    { id: 'nav-recs', label: 'Recomendações', icon: Sparkles, action: () => onNavigateView('RECOMMENDATIONS') },
    { id: 'nav-profile', label: 'Meu Perfil & Conquistas', icon: User, action: () => onNavigateView('PROFILE') },
    ...(canAccessAdmin
      ? [{ id: 'nav-admin', label: 'Administração YOMI', icon: ShieldCheck, action: () => onNavigateView('ADMIN') }]
      : []),
    { id: 'nav-suggestions', label: 'Sugestões da Comunidade', icon: MessageSquare, action: () => onNavigateView('SUGGESTIONS') },
  ];

  const selectableItems = query.trim()
    ? filteredSeries.map((s) => ({ type: 'SERIES' as const, data: s }))
    : [
        ...resumeItems.map((r) => ({ type: 'RESUME' as const, data: r })),
        ...navigationItems.map((n) => ({ type: 'NAV' as const, data: n })),
      ];

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, selectableItems.length));
        audioFx.playClick();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + selectableItems.length) % Math.max(1, selectableItems.length));
        audioFx.playClick();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const active = selectableItems[selectedIndex];
        if (!active) return;
        audioFx.playClick();
        if (active.type === 'SERIES') {
          onSelectSeries(active.data.id);
          onClose();
        } else if (active.type === 'RESUME') {
          onOpenReader(active.data.s.id, active.data.c.id, active.data.p.page || 1);
          onClose();
        } else if (active.type === 'NAV') {
          active.data.action();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectableItems, selectedIndex, onClose, onSelectSeries, onOpenReader]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#100B18]/80 backdrop-blur-md animate-reader-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex items-center px-4 py-3.5 border-b border-[var(--color-border)]">
          <Search size={18} className="text-[var(--color-primary)] shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar obra, autor, gênero ou atalho..."
            className="w-full bg-transparent text-sm sm:text-base text-[var(--color-text)] placeholder-[var(--color-text-subtle)] focus:outline-none font-sans"
          />
          {query ? (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-mono text-[var(--color-text-muted)] bg-[var(--color-surface-elevated)] border border-[var(--color-border)] rounded">
              ESC
            </kbd>
          )}
        </div>

        <div ref={listRef} className="overflow-y-auto p-3 space-y-4">
          {query.trim() ? (
            <div>
              <div className="text-[11px] font-bold text-[var(--color-text-subtle)] uppercase tracking-wider px-2 pb-2">
                Obras Encontradas ({filteredSeries.length})
              </div>
              {filteredSeries.length === 0 ? (
                <div className="py-8 text-center text-sm text-[var(--color-text-muted)]">
                  Nenhuma obra encontrada para "{query}".
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredSeries.map((series, idx) => {
                    const isSelected = selectedIndex === idx;
                    return (
                      <div
                        key={series.id}
                        onClick={() => {
                          audioFx.playClick();
                          onSelectSeries(series.id);
                          onClose();
                        }}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/40 text-[var(--color-text)]'
                            : 'hover:bg-[var(--color-surface-elevated)] border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <CachedImage
                            src={series.cover_url}
                            alt=""
                            className="w-10 h-14 rounded-lg object-cover shrink-0 shadow-xs"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm truncate text-[var(--color-text)]">
                                {series.title}
                              </span>
                              <span className="text-[10px] font-bold uppercase text-[var(--color-primary)]">
                                {series.type}
                              </span>
                            </div>
                            <div className="text-xs text-[var(--color-text-muted)] flex items-center gap-2 mt-0.5 truncate">
                              <span>{series.author}</span>
                              {series.rating_count > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="text-amber-400 flex items-center gap-0.5">
                                    <Star size={11} fill="currentColor" /> {series.rating_avg.toFixed(1)}
                                  </span>
                                </>
                              )}
                              <span>·</span>
                              <span>{series.genres.slice(0, 2).join(', ')}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 pl-2">
                          <span className="text-xs text-[var(--color-text-muted)] hidden sm:inline">Ver obra</span>
                          <CornerDownLeft size={14} className="text-[var(--color-text-muted)]" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {resumeItems.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-[var(--color-text-subtle)] uppercase tracking-wider px-2 pb-2 flex items-center gap-1.5">
                    <Clock size={12} className="text-[var(--color-primary)]" />
                    <span>Continuar Leitura</span>
                  </div>
                  <div className="space-y-1">
                    {resumeItems.map((item, idx) => {
                      const isSelected = selectedIndex === idx;
                      return (
                        <div
                          key={item.p.chapter_id}
                          onClick={() => {
                            audioFx.playClick();
                            onOpenReader(item.s.id, item.c.id, item.p.page || 1);
                            onClose();
                          }}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/40'
                              : 'hover:bg-[var(--color-surface-elevated)] border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CachedImage
                              src={item.s.cover_url}
                              alt=""
                              className="w-10 h-14 rounded-lg object-cover shrink-0 shadow-xs"
                            />
                            <div className="min-w-0">
                              <span className="font-semibold text-sm truncate block text-[var(--color-text)]">
                                {item.s.title}
                              </span>
                              <div className="text-xs text-[var(--color-primary)] font-medium mt-0.5">
                                Capítulo {item.c.number} · Pág. {item.p.page || 1}
                              </div>
                            </div>
                          </div>
                          <button className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-xs font-semibold flex items-center gap-1 shrink-0">
                            <span>Retomar</span>
                            <ArrowRight size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11px] font-bold text-[var(--color-text-subtle)] uppercase tracking-wider px-2 pb-2">
                  Atalhos Rápidos
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {navigationItems.map((nav, idx) => {
                    const actualIdx = resumeItems.length + idx;
                    const isSelected = selectedIndex === actualIdx;
                    const Icon = nav.icon;
                    return (
                      <div
                        key={nav.id}
                        onClick={() => {
                          audioFx.playClick();
                          nav.action();
                          onClose();
                        }}
                        onMouseEnter={() => setSelectedIndex(actualIdx)}
                        className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/40 text-[var(--color-primary)]'
                            : 'hover:bg-[var(--color-surface-elevated)] border border-transparent text-[var(--color-text-muted)]'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-[var(--color-surface-elevated)] flex items-center justify-center shrink-0">
                          <Icon size={16} className={isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'} />
                        </div>
                        <span className="text-xs sm:text-sm font-medium text-[var(--color-text)]">
                          {nav.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--color-border)]">
                <div className="text-[11px] font-bold text-[var(--color-text-subtle)] uppercase tracking-wider px-2 pb-2 flex items-center gap-1.5">
                  <Flame size={12} className="text-[var(--color-primary)]" />
                  <span>Explorar por Categoria</span>
                </div>
                <div className="flex flex-wrap gap-1.5 px-1">
                  {['Ação', 'Fantasia', 'Sci-Fi', 'Drama', 'Romance', 'Manhwa', 'Mangá'].map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setQuery(tag)}
                      className="px-2.5 py-1 rounded-lg text-xs bg-[var(--color-surface-elevated)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] text-[var(--color-text-muted)] transition-colors cursor-pointer border border-[var(--color-border)]"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-4 py-2.5 bg-[var(--color-background)]/60 border-t border-[var(--color-border)] flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
          <div className="flex items-center gap-3">
            <span><kbd className="px-1.5 py-0.5 rounded bg-[var(--color-surface-elevated)] font-mono text-[10px]">↑</kbd> <kbd className="px-1.5 py-0.5 rounded bg-[var(--color-surface-elevated)] font-mono text-[10px]">↓</kbd> Navegar</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-[var(--color-surface-elevated)] font-mono text-[10px]">↵</kbd> Selecionar</span>
          </div>
          <span>Busca YOMI</span>
        </div>
      </div>
    </div>
  );
};
