import React from 'react';
import { X, CheckCircle2, Play, BookOpen, Clock, ListOrdered, ArrowUpDown } from 'lucide-react';
import { Series, Chapter, ReadingProgress } from '../../types';
import { calculateEstimatedReadingTime } from '../../utils/readingTime';

interface ChapterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  series: Series;
  currentChapterId: string;
  allChapters: Chapter[];
  onSelectChapter: (chapterId: string) => void;
  readingProgressList?: ReadingProgress[];
}

export const ChapterDrawer: React.FC<ChapterDrawerProps> = ({
  isOpen,
  onClose,
  series,
  currentChapterId,
  allChapters,
  onSelectChapter,
  readingProgressList = [],
}) => {
  const [ascending, setAscending] = React.useState<boolean>(true);

  if (!isOpen) return null;

  const sorted = [...allChapters].sort((a, b) => 
    ascending ? a.number - b.number : b.number - a.number
  );

  return (
    <div 
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md h-full bg-neutral-900/95 dark:bg-[#121217]/95 border-l border-white/10 text-white flex flex-col shadow-2xl backdrop-blur-xl animate-in slide-in-from-right duration-250"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3 bg-neutral-950/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
              <ListOrdered size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-sm sm:text-base font-bold text-white truncate">
                Capítulos de {series.title}
              </h3>
              <p className="text-xs text-neutral-400 font-sans">
                {allChapters.length} capítulos disponíveis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setAscending(!ascending)}
              className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title={ascending ? 'Ordenar: Mais recentes primeiro' : 'Ordenar: Mais antigos primeiro'}
            >
              <ArrowUpDown size={16} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Fechar gaveta"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Chapters Scrollable List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 divide-y divide-white/5">
          {sorted.map((c) => {
            const isCurrent = c.id === currentChapterId;
            const progress = readingProgressList.find((p) => p.chapter_id === c.id);
            const isCompleted = progress?.completed || (progress?.percentage ? progress.percentage >= 100 : false);
            const readTime = calculateEstimatedReadingTime(c.page_count || 18, series.type);

            return (
              <button
                key={c.id}
                onClick={() => {
                  onSelectChapter(c.id);
                  onClose();
                }}
                className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between gap-3 cursor-pointer pt-2.5 ${
                  isCurrent
                    ? 'bg-orange-500/15 border border-orange-500/40 text-orange-300 ring-1 ring-orange-500/20'
                    : 'hover:bg-white/5 border border-transparent text-neutral-300 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                    isCurrent
                      ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
                      : isCompleted
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'bg-white/10 text-neutral-400'
                  }`}>
                    {isCurrent ? <Play size={12} fill="currentColor" /> : isCompleted ? <CheckCircle2 size={14} /> : c.number}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-serif font-bold text-sm truncate">
                        Capítulo {c.number}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-orange-500/20 text-orange-400">
                          Lendo
                        </span>
                      )}
                    </div>
                    {c.title && (
                      <p className="text-xs text-neutral-400 truncate mt-0.5 font-sans">
                        {c.title}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0 text-right font-sans text-xs text-neutral-400">
                  <span className="font-mono text-[11px] text-neutral-300">{c.page_count || 18} pág.</span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-neutral-500">
                    <Clock size={10} />
                    {readTime.shortFormatted}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="p-3 border-t border-white/10 text-center text-xs text-neutral-500 font-sans bg-neutral-950/40">
          Toque para trocar de capítulo instantaneamente
        </div>
      </div>
    </div>
  );
};
