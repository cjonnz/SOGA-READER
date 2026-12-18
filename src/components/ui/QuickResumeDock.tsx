import React, { useState, useEffect } from 'react';
import { Play, X, Clock, BookOpen, ChevronRight } from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { Series, Chapter, ReadingProgress } from '../../types';

interface QuickResumeDockProps {
  onOpenReader: (seriesId: string, chapterId: string, initialPage?: number) => void;
  userId?: string;
}

export const QuickResumeDock: React.FC<QuickResumeDockProps> = ({ onOpenReader, userId }) => {
  const [sessionItem, setSessionItem] = useState<{
    progress: ReadingProgress;
    series: Series;
    chapter: Chapter;
  } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const update = () => {
      try {
        const latest = sogaStorage.getLatestReadingItem(userId);
        if (latest && !latest.progress.completed && (latest.progress.percentage || 0) < 100) {
          setSessionItem(latest);
        } else {
          setSessionItem(null);
        }
      } catch {
        setSessionItem(null);
      }
    };

    update();
    const unsub = sogaStorage.subscribe(update);
    return () => unsub();
  }, [userId]);

  if (!sessionItem || dismissed) {
    return null;
  }

  const { series, chapter, progress } = sessionItem;
  const chapterTotalPages = chapter.page_count || 20;
  const pct = Math.min(100, Math.max(1, progress.percentage || 5));
  const remainingPages = Math.max(1, chapterTotalPages - (progress.page || 1));
  const estimatedMinLeft = Math.max(1, Math.round((remainingPages * 15) / 60));

  return (
    <aside
      aria-label="Continuar leitura"
      className="fixed bottom-20 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-40 transition-all duration-300"
    >
      <div className="relative overflow-hidden rounded-2xl bg-[var(--color-surface)]/95 backdrop-blur-xl border border-[var(--color-border)] p-3.5 shadow-2xl">
        <div className="relative flex items-center gap-3.5">
          <div className="relative w-12 h-16 flex-shrink-0 rounded-lg overflow-hidden border border-[var(--color-border)] shadow-md">
            <img
              src={series.cover_url}
              alt={series.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>

          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-1.5 text-[11px] font-sans text-[var(--color-primary)] font-semibold tracking-wide uppercase">
              <BookOpen size={11} className="stroke-[2.5]" />
              <span>Continuar Leitura</span>
            </div>

            <h4 className="font-serif text-sm font-bold text-[var(--color-text)] truncate leading-snug mt-0.5">
              {series.title}
            </h4>

            <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)] font-sans mt-0.5">
              <span>Capítulo {chapter.number}</span>
              <span>·</span>
              <span className="font-mono text-[11px]">Pág. {progress.page}/{chapter.page_count || '?'}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[11px]">
                <Clock size={10} />
                ~{estimatedMinLeft} min
              </span>
            </div>

            <div className="w-full h-1 bg-[var(--color-surface-elevated)] rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--color-purple)] to-[var(--color-primary)] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onOpenReader(series.id, chapter.id, progress.page)}
              className="px-3.5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-sans text-xs font-bold shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
              title="Retomar leitura de onde parou"
            >
              <Play size={13} fill="currentColor" />
              <span className="hidden sm:inline">Ler</span>
              <ChevronRight size={13} className="hidden sm:inline opacity-75" />
            </button>

            <button
              onClick={() => setDismissed(true)}
              className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-elevated)] transition-colors cursor-pointer"
              title="Fechar lembrete"
              aria-label="Fechar"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
