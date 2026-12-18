import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  StickyNote,
  Timer,
  ZoomIn,
  ZoomOut,
  X,
  Trash2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Chapter, ChapterPage, ReadingMode, Series } from '../../types';
import { sogaStorage } from '../../services/storage';
import { yomiFirestore } from '../../services/yomiFirestore';
import { useAuth } from '../../hooks/useAuth';
import { ReaderModeSelector } from './ReaderModeSelector';
import { ChapterCommentsSection } from './ChapterCommentsSection';
import { toast } from '../ui/toaster';

interface ReaderEngineProps {
  seriesId: string;
  chapterId: string;
  initialPage?: number;
  onExit: () => void;
  onChangeChapter: (chapterId: string) => void;
  onRequireAuth?: () => void;
}

const PRELOAD_AHEAD = 3;

export const ReaderEngine: React.FC<ReaderEngineProps> = ({
  seriesId,
  chapterId,
  initialPage = 1,
  onExit,
  onChangeChapter,
  onRequireAuth,
}) => {
  const { user, isVisitor, canManageCatalog } = useAuth();
  const [series] = useState<Series | undefined>(() => sogaStorage.getSeriesById(seriesId));
  const [chapters, setChapters] = useState<Chapter[]>(() => sogaStorage.getChaptersBySeries(seriesId));
  const currentChapter = useMemo(
    () => chapters.find((c) => c.id === chapterId) || sogaStorage.getChapterById(chapterId),
    [chapters, chapterId],
  );

  const [pages, setPages] = useState<ChapterPage[]>([]);
  const [loadingPages, setLoadingPages] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(Math.max(1, initialPage));
  const [mode, setMode] = useState<ReadingMode>(() => sogaStorage.getDefaultReadingMode());
  const [zoom, setZoom] = useState(100);
  const [scrollPosition, setScrollPosition] = useState(0);

  // Page preloading queue state
  const [preloadQueue, setPreloadQueue] = useState<string[]>([]);
  const preloadedSetRef = useRef<Set<string>>(new Set());

  // Private page notes state
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [hasCurrentNote, setHasCurrentNote] = useState(false);

  // Bookmark state
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Time Spent Reading tracker state
  const [readingSeconds, setReadingSeconds] = useState(0);
  const [milestoneBadgeMinutes, setMilestoneBadgeMinutes] = useState<number | null>(null);
  const loggedSecondsRef = useRef(0);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Ensure chapter list & real pages load from Firestore (with IndexedDB offline fallback)
  useEffect(() => {
    let active = true;
    setLoadingPages(true);
    setLoadError(null);
    setPages([]);
    setCurrentPage(Math.max(1, initialPage));

    void sogaStorage.syncSeriesChapters(seriesId, canManageCatalog).then((list) => {
      if (active) setChapters(list);
    });

    const fetchPages = async () => {
      try {
        const offline = await sogaStorage.getOfflineChapterById(chapterId);
        if (offline && offline.pages.length > 0 && !navigator.onLine) {
          if (active) setPages(offline.pages);
          return;
        }
        const remotePages = await yomiFirestore.getChapterPages(chapterId);
        if (active) {
          if (remotePages.length > 0) {
            setPages(remotePages);
          } else if (offline && offline.pages.length > 0) {
            setPages(offline.pages);
          } else {
            setPages([]);
          }
        }
      } catch (err: unknown) {
        const offline = await sogaStorage.getOfflineChapterById(chapterId);
        if (offline && offline.pages.length > 0 && active) {
          setPages(offline.pages);
        } else if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar as páginas deste capítulo.',
          );
        }
      } finally {
        if (active) setLoadingPages(false);
      }
    };

    void fetchPages();
    return () => {
      active = false;
    };
  }, [seriesId, chapterId, initialPage, canManageCatalog]);

  // Queue next pages for instant transitions
  useEffect(() => {
    if (pages.length === 0) return;
    const nextUrls: string[] = [];
    for (let offset = 1; offset <= PRELOAD_AHEAD; offset++) {
      const target = pages[currentPage - 1 + offset];
      if (target?.image_url && !preloadedSetRef.current.has(target.image_url)) {
        nextUrls.push(target.image_url);
      }
    }
    if (nextUrls.length > 0) {
      setPreloadQueue(nextUrls);
    }
  }, [currentPage, pages]);

  useEffect(() => {
    if (preloadQueue.length === 0) return;
    preloadQueue.forEach((url) => {
      if (preloadedSetRef.current.has(url)) return;
      preloadedSetRef.current.add(url);
      const img = new Image();
      img.src = url;
    });
  }, [preloadQueue]);

  // Sync bookmark & private note state for current page
  useEffect(() => {
    const uid = user?.uid;
    const existingNote = sogaStorage.getPageNoteForPage(chapterId, currentPage, uid);
    setNoteDraft(existingNote?.text || '');
    setHasCurrentNote(Boolean(existingNote));

    const bms = sogaStorage.getBookmarks(chapterId);
    setIsBookmarked(bms.some((b) => b.page_number === currentPage));
  }, [chapterId, currentPage, user?.uid]);

  // Internal reading time tracker & milestone badge
  useEffect(() => {
    if (isVisitor || loadingPages || pages.length === 0) return;
    const timer = setInterval(() => {
      setReadingSeconds((prev) => {
        const next = prev + 1;
        if (next % 15 === 0) {
          sogaStorage.logReadingTime(15, user?.uid);
          loggedSecondsRef.current += 15;
        }
        const mins = Math.floor(next / 60);
        if (next % 60 === 0 && [1, 5, 10, 15, 30, 60].includes(mins)) {
          setMilestoneBadgeMinutes(mins);
        }
        return next;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [isVisitor, loadingPages, pages.length, user?.uid]);

  // Save reading progress whenever page/mode changes & flush to Firestore on completion or unmount
  const flushProgress = useCallback(
    (immediateFirestore: boolean) => {
      if (isVisitor || pages.length === 0) return;
      sogaStorage.saveReadingProgress({
        series_id: seriesId,
        chapter_id: chapterId,
        page: currentPage,
        totalPages: pages.length,
        scroll_position: scrollPosition,
        reading_mode: mode,
        immediateFirestore,
      });
    },
    [isVisitor, pages.length, seriesId, chapterId, currentPage, scrollPosition, mode],
  );

  useEffect(() => {
    if (pages.length === 0) return;
    const reachedEnd = currentPage >= pages.length;
    flushProgress(reachedEnd);
  }, [currentPage, pages.length, flushProgress]);

  useEffect(() => {
    return () => {
      const leftover = readingSeconds - loggedSecondsRef.current;
      if (leftover > 0 && !isVisitor) {
        sogaStorage.logReadingTime(leftover, user?.uid);
      }
      flushProgress(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId]);

  const totalPages = pages.length;
  const stepSize = mode === 'DOUBLE_PAGE' ? 2 : 1;

  const goNext = useCallback(() => {
    if (totalPages === 0) return;
    setCurrentPage((p) => Math.min(totalPages, p + stepSize));
  }, [totalPages, stepSize]);

  const goPrev = useCallback(() => {
    if (totalPages === 0) return;
    setCurrentPage((p) => Math.max(1, p - stepSize));
  }, [totalPages, stepSize]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      if (e.key === 'Escape') {
        flushProgress(true);
        onExit();
      } else if (e.key === 'ArrowRight') {
        if (mode === 'RTL') goPrev();
        else goNext();
      } else if (e.key === 'ArrowLeft') {
        if (mode === 'RTL') goNext();
        else goPrev();
      } else if (e.key.toLowerCase() === 'n') {
        setNoteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, goNext, goPrev, onExit, flushProgress]);

  const handleSaveNote = () => {
    if (!noteDraft.trim()) {
      sogaStorage.deletePageNote(chapterId, currentPage, user?.uid);
      setHasCurrentNote(false);
      toast.info('Anotação removida.');
      return;
    }
    sogaStorage.savePageNote({
      seriesId,
      chapterId,
      chapterNumber: currentChapter?.number,
      pageNumber: currentPage,
      text: noteDraft.trim(),
      userId: user?.uid,
    });
    setHasCurrentNote(true);
    toast.success(`Anotação privada salva na página ${currentPage}.`);
    setNoteOpen(false);
  };

  const handleToggleBookmark = () => {
    if (isVisitor) {
      onRequireAuth?.();
      return;
    }
    const added = sogaStorage.toggleBookmark({
      seriesId,
      seriesTitle: series?.title,
      chapterId,
      chapterNumber: currentChapter?.number || 1,
      pageNumber: currentPage,
    });
    setIsBookmarked(added);
    toast.success(added ? `Página ${currentPage} marcada!` : 'Marcador removido.');
  };

  const chapterIdx = chapters.findIndex((c) => c.id === chapterId);
  const prevChapter = chapterIdx > 0 ? chapters[chapterIdx - 1] : null;
  const nextChapter = chapterIdx >= 0 && chapterIdx < chapters.length - 1 ? chapters[chapterIdx + 1] : null;
  const pagesRemaining = Math.max(0, totalPages - currentPage);
  const estimatedMinutesLeft = Math.max(1, Math.ceil(pagesRemaining * 0.4));

  const visiblePages = useMemo(() => {
    if (pages.length === 0) return [];
    if (mode === 'WEBTOON') return pages;
    if (mode === 'DOUBLE_PAGE') {
      const first = pages[currentPage - 1];
      const second = pages[currentPage];
      return second ? [first, second] : first ? [first] : [];
    }
    const single = pages[currentPage - 1];
    return single ? [single] : [];
  }, [pages, mode, currentPage]);

  return (
    <div className="fixed inset-0 z-40 bg-[#0A0710] text-[#F5F0F2] flex flex-col">
      {/* Top Reader Toolbar */}
      <header className="px-4 py-3 bg-[#100B18]/95 border-b border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              flushProgress(true);
              onExit();
            }}
            className="p-2 rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary)] text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span className="hidden sm:inline">Sair</span>
          </button>

          <img
            src="/assets/brand/symbol/yomi-symbol.svg"
            alt="YOMI"
            className="hidden sm:block w-6 h-6 rounded-md shrink-0 opacity-85"
          />

          <div className="min-w-0">
            <h2 className="text-sm font-semibold truncate">
              {series?.title || 'Leitor YOMI'}
            </h2>
            <p className="text-[11px] text-[var(--color-text-muted)] truncate">
              Cap. {currentChapter?.number ?? 1}
              {currentChapter?.title ? ` — ${currentChapter.title}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ReaderModeSelector
            mode={mode}
            onChange={(m) => {
              setMode(m);
              sogaStorage.setDefaultReadingMode(m);
            }}
          />

          <div className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#21132F] border border-[var(--color-border)] text-xs">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(60, z - 15))}
              className="p-1 hover:text-[var(--color-primary)] cursor-pointer"
              title="Diminuir zoom"
            >
              <ZoomOut size={14} />
            </button>
            <span className="font-mono text-[11px] w-10 text-center">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(180, z + 15))}
              className="p-1 hover:text-[var(--color-primary)] cursor-pointer"
              title="Aumentar zoom"
            >
              <ZoomIn size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleBookmark}
            className={`p-2 rounded-xl border text-xs cursor-pointer ${
              isBookmarked
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/20 text-[var(--color-primary)]'
                : 'border-[var(--color-border)] hover:border-[var(--color-primary)]'
            }`}
            title="Marcar página"
          >
            <Bookmark size={15} className={isBookmarked ? 'fill-current' : ''} />
          </button>

          <button
            type="button"
            onClick={() => setNoteOpen((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs inline-flex items-center gap-1.5 cursor-pointer ${
              hasCurrentNote || noteOpen
                ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                : 'border-[var(--color-border)] hover:border-amber-400'
            }`}
            title="Anotação privada nesta página (N)"
          >
            <StickyNote size={14} />
            <span className="hidden sm:inline">Nota</span>
          </button>
        </div>
      </header>

      {/* Time Spent Reading Milestone Badge */}
      {milestoneBadgeMinutes !== null && (
        <div className="bg-[#7526C7]/25 border-b border-[#7526C7]/45 px-4 py-2 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[#EFE3FF]">
            <Timer size={14} className="text-[var(--color-primary)]" />
            Você está lendo há {milestoneBadgeMinutes}{' '}
            {milestoneBadgeMinutes === 1 ? 'minuto' : 'minutos'} na YOMI!
          </span>
          <button
            type="button"
            onClick={() => setMilestoneBadgeMinutes(null)}
            className="text-xs text-[var(--color-text-muted)] hover:text-white cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Main Viewport */}
      <div
        ref={scrollContainerRef}
        onScroll={(e) => {
          if (mode !== 'WEBTOON' || pages.length === 0) return;
          const el = e.currentTarget;
          const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
          const ratio = Math.min(1, Math.max(0, el.scrollTop / maxScroll));
          setScrollPosition(ratio);
          const estimatedPage = Math.min(pages.length, Math.max(1, Math.round(ratio * (pages.length - 1)) + 1));
          if (estimatedPage !== currentPage) setCurrentPage(estimatedPage);
        }}
        className="flex-1 overflow-y-auto flex flex-col items-center px-3 py-6 relative"
      >
        {loadingPages ? (
          <div className="my-auto flex flex-col items-center gap-3 text-xs text-[var(--color-text-muted)]">
            <Loader2 size={28} className="animate-spin text-[var(--color-primary)]" />
            <span>Carregando páginas do capítulo...</span>
          </div>
        ) : loadError ? (
          <div className="my-auto max-w-md text-center space-y-3 p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <AlertCircle size={28} className="mx-auto text-rose-400" />
            <p className="text-xs text-rose-200">{loadError}</p>
          </div>
        ) : pages.length === 0 ? (
          <div className="my-auto max-w-md text-center space-y-3 p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <p className="font-display text-base font-bold">Capítulo sem páginas carregadas</p>
            <p className="text-xs text-[var(--color-text-muted)]">
              As páginas deste capítulo ainda não foram enviadas ao Firebase Storage pelo painel editorial.
            </p>
          </div>
        ) : (
          <div
            className={`w-full flex ${
              mode === 'DOUBLE_PAGE'
                ? 'flex-row justify-center items-start gap-3 flex-wrap'
                : 'flex-col items-center gap-3'
            }`}
            style={{ maxWidth: `${Math.round((zoom / 100) * 920)}px` }}
          >
            {visiblePages.map((pg) => (
              <img
                key={pg.page_number}
                src={pg.image_url}
                alt={`Página ${pg.page_number}`}
                onClick={() => {
                  if (mode === 'LTR' || mode === 'DOUBLE_PAGE') goNext();
                  else if (mode === 'RTL') goPrev();
                }}
                className={`rounded-lg shadow-2xl select-none bg-[#100B18] ${
                  mode === 'DOUBLE_PAGE' ? 'max-w-[48%] h-auto' : 'w-full h-auto'
                } ${mode !== 'WEBTOON' ? 'cursor-pointer' : ''}`}
              />
            ))}
          </div>
        )}

        {/* Chapter Comments */}
        {pages.length > 0 && (
          <div className="w-full mt-12">
            <ChapterCommentsSection
              seriesId={seriesId}
              chapterId={chapterId}
              onRequireAuth={onRequireAuth}
            />
          </div>
        )}
      </div>

      {/* Private Note Drawer/Modal */}
      {noteOpen && (
        <div className="fixed bottom-20 right-4 z-50 w-80 max-w-[calc(100vw-32px)] rounded-2xl bg-[var(--color-surface)] border border-amber-500/40 p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <StickyNote size={14} />
              Nota Privada · Página {currentPage}
            </span>
            <button
              type="button"
              onClick={() => setNoteOpen(false)}
              className="text-[var(--color-text-muted)] hover:text-white cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
          <textarea
            rows={4}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            maxLength={1200}
            placeholder="Escreva uma anotação privada visível somente para você..."
            className="w-full text-xs p-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-amber-400 resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            {hasCurrentNote ? (
              <button
                type="button"
                onClick={() => {
                  sogaStorage.deletePageNote(chapterId, currentPage, user?.uid);
                  setNoteDraft('');
                  setHasCurrentNote(false);
                  toast.info('Nota excluída.');
                }}
                className="text-xs text-rose-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 size={12} /> Excluir
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={handleSaveNote}
              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold cursor-pointer"
            >
              Salvar Nota
            </button>
          </div>
        </div>
      )}

      {/* Persistent Footer Progress Bar */}
      <footer className="px-4 py-3 bg-[#100B18]/95 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!prevChapter}
            onClick={() => {
              if (prevChapter) {
                flushProgress(true);
                onChangeChapter(prevChapter.id);
              }
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] disabled:opacity-35 cursor-pointer"
          >
            Cap. Anterior
          </button>
          <button
            type="button"
            disabled={!nextChapter}
            onClick={() => {
              if (nextChapter) {
                flushProgress(true);
                onChangeChapter(nextChapter.id);
              }
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] disabled:opacity-35 cursor-pointer"
          >
            Próximo Cap.
          </button>
        </div>

        <div className="flex-1 max-w-md flex items-center gap-3 min-w-[200px]">
          <button
            type="button"
            disabled={currentPage <= 1 || mode === 'WEBTOON'}
            onClick={mode === 'RTL' ? goNext : goPrev}
            className="p-1.5 rounded-lg border border-[var(--color-border)] disabled:opacity-35 cursor-pointer"
            aria-label="Página anterior"
          >
            <ChevronLeft size={15} />
          </button>

          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--color-text-muted)]">
              <span>
                Pág. {totalPages > 0 ? currentPage : 0}/{totalPages}
              </span>
              <span>
                {pagesRemaining === 0
                  ? 'Fim do capítulo'
                  : `Faltam ${pagesRemaining} pág. (~${estimatedMinutesLeft} min)`}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[var(--color-primary)] transition-all"
                style={{
                  width: `${totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={currentPage >= totalPages || mode === 'WEBTOON'}
            onClick={mode === 'RTL' ? goPrev : goNext}
            className="p-1.5 rounded-lg border border-[var(--color-border)] disabled:opacity-35 cursor-pointer"
            aria-label="Próxima página"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 font-mono text-[11px] text-[var(--color-text-muted)]">
          <Timer size={13} className="text-[var(--color-primary)]" />
          <span>{Math.floor(readingSeconds / 60)}m {readingSeconds % 60}s</span>
        </div>
      </footer>
    </div>
  );
};
