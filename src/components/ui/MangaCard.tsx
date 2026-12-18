import React, { useState } from 'react';
import { Star, Play, Bookmark, BookmarkCheck } from 'lucide-react';
import { Series } from '../../types';
import { CachedImage } from './CachedImage';
import { sogaStorage } from '../../services/storage';
import { audioFx } from '../../services/audioFx';

interface MangaCardProps {
  series: Series;
  onSelect: (seriesId: string) => void;
  onQuickRead?: (seriesId: string, chapterId: string) => void;
  showQuickActions?: boolean;
}

export const MangaCard: React.FC<MangaCardProps> = ({
  series,
  onSelect,
  onQuickRead,
  showQuickActions = true,
}) => {
  const library = sogaStorage.getLibrary();
  const isBookmarked = library.some((item) => item.series_id === series.id);
  const progresses = sogaStorage.getReadingProgress(series.id);
  const activeProgress = progresses.find((p) => !p.completed) || progresses[0];
  const chapters = sogaStorage.getChapters(series.id).sort((a, b) => a.number - b.number);

  const [bookmarked, setBookmarked] = useState(isBookmarked);
  const [isPopping, setIsPopping] = useState(false);

  const handleToggleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    audioFx.playBookmark();
    setIsPopping(true);
    setTimeout(() => setIsPopping(false), 350);
    if (bookmarked) {
      sogaStorage.removeFromLibrary(series.id);
      setBookmarked(false);
    } else {
      sogaStorage.setLibraryItem(series.id, 'READING', true);
      setBookmarked(true);
    }
  };

  const getOriginLabel = (type: string) => {
    switch (type) {
      case 'MANGA': return 'Mangá';
      case 'MANHWA': return 'Manhwa';
      case 'MANHUA': return 'Manhua';
      case 'WEBTOON': return 'Webtoon';
      case 'COMIC': return 'Comic';
      default: return 'HQ';
    }
  };

  const quickChapter = activeProgress
    ? chapters.find((c) => c.id === activeProgress.chapter_id) || chapters[0]
    : chapters[0];

  const hasRating = typeof series.rating_avg === 'number' && series.rating_avg > 0 && (series.rating_count ?? 0) > 0;

  return (
    <div
      onClick={() => {
        audioFx.playClick();
        onSelect(series.id);
      }}
      className="group relative flex flex-col cursor-pointer select-none transition-all duration-300"
    >
      <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-[var(--color-surface)] border border-[var(--color-border)] shadow-sm group-hover:border-[var(--color-primary)]/70 transition-all duration-300">
        <CachedImage
          src={series.cover_url}
          alt={series.title}
          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
        />

        {/* Top Metadata (Origin & Real Rating if available) */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none z-10">
          <span className="px-2 py-0.5 rounded-md bg-[#100B18]/85 backdrop-blur-md border border-white/10 text-[10px] font-bold text-[#F5F0F2] uppercase tracking-wider shadow-sm">
            {getOriginLabel(series.type)}
          </span>

          {hasRating && (
            <span className="px-2 py-0.5 rounded-md bg-[#100B18]/85 backdrop-blur-md border border-amber-400/35 text-amber-300 text-[11px] font-bold flex items-center gap-1 shadow-sm">
              <Star size={11} fill="currentColor" />
              <span>{series.rating_avg.toFixed(1)}</span>
            </span>
          )}
        </div>

        {/* Quick Bookmark Toggle */}
        {showQuickActions && (
          <button
            onClick={handleToggleBookmark}
            title={bookmarked ? 'Remover dos favoritos' : 'Salvar na biblioteca'}
            className={`absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all z-20 shadow-md ${
              isPopping ? 'animate-pop' : ''
            } ${
              bookmarked
                ? 'bg-[var(--color-primary)] text-white opacity-100 scale-100'
                : 'bg-[#100B18]/75 text-white/85 hover:bg-[var(--color-primary)] hover:text-white opacity-0 group-hover:opacity-100 hover:scale-110'
            }`}
          >
            {bookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={15} />}
          </button>
        )}

        {/* Hover Quick Read Button */}
        {showQuickActions && quickChapter && onQuickRead && (
          <div className="absolute inset-0 bg-[#100B18]/55 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center p-3 pointer-events-none">
            <button
              onClick={(e) => {
                e.stopPropagation();
                audioFx.playClick();
                onQuickRead(series.id, quickChapter.id);
              }}
              className="pointer-events-auto px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold shadow-lg flex items-center gap-1.5 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-200 hover:scale-105 cursor-pointer"
            >
              <Play size={13} fill="currentColor" />
              <span>{activeProgress ? `Cap. ${quickChapter.number}` : 'Ler'}</span>
            </button>
          </div>
        )}

        {activeProgress && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60 overflow-hidden z-10">
            <div
              className="h-full bg-[var(--color-primary)]"
              style={{
                width: `${Math.min(100, Math.max(8, activeProgress.percentage || ((activeProgress.page / (quickChapter?.page_count || 20)) * 100)))}%`,
              }}
            />
          </div>
        )}
      </div>

      {/* Card Typography & Metadata */}
      <div className="pt-2.5 space-y-1">
        <h3 className="font-serif font-bold text-sm text-[var(--color-text)] line-clamp-1 group-hover:text-[var(--color-primary)] transition-colors">
          {series.title}
        </h3>

        <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)] font-sans truncate">
          <span className={series.status === 'ONGOING' ? 'text-emerald-400 font-medium' : 'text-[var(--color-text-subtle)]'}>
            {series.status === 'ONGOING' ? 'Em andamento' : series.status === 'COMPLETED' ? 'Finalizado' : series.status}
          </span>
          {series.genres.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{series.genres.slice(0, 2).join(', ')}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
