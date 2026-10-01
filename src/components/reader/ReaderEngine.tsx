import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, 
  ChevronLeft, 
  ChevronRight, 
  Sliders, 
  Bookmark as BookmarkIcon, 
  BookmarkCheck,
  MessageSquare, 
  Maximize, 
  Minimize, 
  Sun, 
  Moon, 
  Eye, 
  CheckCircle2,
  Settings,
  Share2,
  ZoomIn,
  ZoomOut,
  DownloadCloud,
  HardDrive,
  WifiOff,
  FolderDown,
  Trash2,
  Check,
  LayoutGrid,
  Scroll,
  BookOpen,
  Columns
} from 'lucide-react';
import { Chapter, Series, ReaderSettings, PageItem, Bookmark } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaButton } from '../ui/SogaButton';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaModal } from '../ui/SogaModal';
import { SogaSymbol } from '../ui/SogaLogo';
import { OfflineManagerModal } from '../offline/OfflineManagerModal';
import { ChapterCommentsSection } from './ChapterCommentsSection';
import { ReaderModeSelector, ReaderDisplayMode } from './ReaderModeSelector';
import { ComicPageViewer } from './ComicPageViewer';

interface ReaderEngineProps {
  series: Series;
  chapter: Chapter;
  onBack: () => void;
  onSelectChapter: (chapterId: string) => void;
  allChapters: Chapter[];
  initialPage?: number;
}

export const ReaderEngine: React.FC<ReaderEngineProps> = ({
  series,
  chapter,
  onBack,
  onSelectChapter,
  allChapters,
  initialPage,
}) => {
  // Reading state
  const [currentPage, setCurrentPage] = useState<number>(initialPage || 1);
  const [controlsVisible, setControlsVisible] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isImmersiveMode, setIsImmersiveMode] = useState<boolean>(true);
  const [showImmersiveToast, setShowImmersiveToast] = useState<boolean>(false);
  const [chapterTransitionToast, setChapterTransitionToast] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  
  // Reading Background theme (Sepia, Dark, Gray, Pure White, AMOLED)
  type ReaderBgTheme = 'sepia' | 'dark' | 'gray' | 'white' | 'amoled';
  const [readerBackground, setReaderBackground] = useState<ReaderBgTheme>(() => {
    try {
      const saved = localStorage.getItem('soga_reader_bg');
      if (saved && ['sepia', 'dark', 'gray', 'white', 'amoled'].includes(saved)) {
        return saved as ReaderBgTheme;
      }
    } catch {}
    return 'dark';
  });

  // Modo e direção de leitura (Webtoon, Mangá RTL, HQ LTR)
  const getInitialReaderMode = (): ReaderDisplayMode => {
    try {
      const saved = localStorage.getItem(`soga_readermode_${series.id}`);
      if (saved === 'WEBTOON' || saved === 'MANGA_RTL' || saved === 'HQ_LTR') {
        return saved as ReaderDisplayMode;
      }
    } catch {}

    const type = (series.type || '').toUpperCase();
    if (
      type === 'MANHWA' || 
      type === 'WEBTOON' || 
      series.reader_mode === 'WEBTOON' || 
      series.reader_mode === 'VERTICAL' ||
      series.reading_direction === 'VERTICAL'
    ) {
      return 'WEBTOON';
    }
    if (
      type === 'MANGA' || 
      series.reading_direction === 'RTL'
    ) {
      return 'MANGA_RTL';
    }
    return 'HQ_LTR';
  };

  const [readerMode, setReaderMode] = useState<ReaderDisplayMode>(getInitialReaderMode);

  const handleSelectMode = (newMode: ReaderDisplayMode) => {
    setReaderMode(newMode);
    try {
      localStorage.setItem(`soga_readermode_${series.id}`, newMode);
    } catch {}

    if (newMode === 'WEBTOON') {
      setSettings((prev) => ({
        ...prev,
        mode: 'WEBTOON',
        direction: 'VERTICAL',
      }));
    } else if (newMode === 'MANGA_RTL') {
      setSettings((prev) => ({
        ...prev,
        mode: 'PAGE',
        direction: 'RTL',
      }));
    } else if (newMode === 'HQ_LTR') {
      setSettings((prev) => ({
        ...prev,
        mode: 'PAGE',
        direction: 'LTR',
      }));
    }
  };

  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showPageGridModal, setShowPageGridModal] = useState<boolean>(false);
  const [showBookmarkModal, setShowBookmarkModal] = useState<boolean>(false);
  const [showCompleteNotice, setShowCompleteNotice] = useState<boolean>(false);
  const [bookmarkNote, setBookmarkNote] = useState<string>('');
  const [bookmarkToast, setBookmarkToast] = useState<string | null>(null);
  const [chapterBookmarks, setChapterBookmarks] = useState<Bookmark[]>([]);

  // Offline state
  const [showOfflineModal, setShowOfflineModal] = useState<boolean>(false);
  const [isDownloaded, setIsDownloaded] = useState<boolean>(sogaStorage.isChapterDownloaded(chapter.id));
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isOfflineActive, setIsOfflineActive] = useState<boolean>(sogaStorage.isOfflineMode());

  const readerContainerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastScrollTopRef = useRef<number>(0);

  // Listen for storage changes (offline mode / download sync)
  useEffect(() => {
    const checkOfflineStatus = () => {
      setIsDownloaded(sogaStorage.isChapterDownloaded(chapter.id));
      setIsOfflineActive(sogaStorage.isOfflineMode());
    };
    checkOfflineStatus();
    const unsub = sogaStorage.subscribe(checkOfflineStatus);
    return () => {
      unsub();
    };
  }, [chapter.id]);

  const handleDownloadCurrentChapter = () => {
    setIsDownloading(true);
    setTimeout(() => {
      sogaStorage.downloadChapter(series.id, chapter.id);
      setIsDownloaded(true);
      setIsDownloading(false);
    }, 450);
  };

  // Settings
  const initialDisplayMode = getInitialReaderMode();
  const [settings, setSettings] = useState<ReaderSettings>({
    mode: initialDisplayMode === 'WEBTOON' ? 'WEBTOON' : 'PAGE',
    direction: initialDisplayMode === 'MANGA_RTL' ? 'RTL' : initialDisplayMode === 'HQ_LTR' ? 'LTR' : 'VERTICAL',
    fit: 'FIT_WIDTH',
    brightness: 100,
    contrast: 100,
    nightFilter: false,
    grayscale: false,
    invert: false,
    amoledBg: true,
    pageGap: 0,
    zoomScale: 1,
  });

  // Resolve pages considering offline storage
  const offlineCopy = sogaStorage.getOfflineChapterById(chapter.id);
  const pages = (offlineCopy && (isOfflineActive || !chapter.pages?.length))
    ? offlineCopy.pages
    : (chapter.pages && chapter.pages.length > 0 ? chapter.pages : (offlineCopy?.pages || []));
  const totalPages = pages.length || 1;

  // Restore existing progress or jump to initialPage if specified
  useEffect(() => {
    if (initialPage && initialPage >= 1 && initialPage <= totalPages) {
      setCurrentPage(initialPage);
      setScrollProgress(Math.round((initialPage / totalPages) * 100));
      if (settings.mode === 'WEBTOON' || settings.mode === 'VERTICAL') {
        setTimeout(() => {
          const el = document.getElementById(`page-${initialPage}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 200);
      }
    } else {
      const progressList = sogaStorage.getReadingProgress(series.id);
      const existing = progressList.find((p) => p.chapter_id === chapter.id);
      if (existing && existing.page > 0 && existing.page <= totalPages) {
        setCurrentPage(existing.page);
        setScrollProgress(Math.round((existing.page / totalPages) * 100));
      } else {
        setCurrentPage(1);
        setScrollProgress(Math.round((1 / totalPages) * 100));
      }
    }
    setShowCompleteNotice(false);
  }, [chapter.id, series.id, totalPages, initialPage, settings.mode]);

  // Toast e transição suave ao mudar de capítulo
  useEffect(() => {
    setChapterTransitionToast(`Capítulo ${chapter.number}${chapter.title ? ` • ${chapter.title}` : ''}`);
    const timer = setTimeout(() => {
      setChapterTransitionToast(null);
    }, 2200);
    return () => clearTimeout(timer);
  }, [chapter.id, chapter.number, chapter.title]);

  const [shareSuccessToast, setShareSuccessToast] = useState(false);

  // Web Share API with clipboard fallback
  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/leitor/${series.id}/${chapter.id}/${currentPage}`;
    const shareData = {
      title: `${series.title} — Capítulo ${chapter.number} | SÖGA Comics`,
      text: `Estou lendo ${series.title}, Capítulo ${chapter.number} no SÖGA! Acompanhe a leitura:`,
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareSuccessToast(true);
      setTimeout(() => setShareSuccessToast(false), 3000);
    } catch {}
  };

  // Smart Adaptive Lookahead Preload: 3 páginas à frente e 1 para trás com prioridade de rede
  useEffect(() => {
    const indices = [
      currentPage,     // Próxima página (+1)
      currentPage + 1, // Página seguinte (+2)
      currentPage + 2, // Página seguinte (+3)
      currentPage - 2  // Página anterior (-1)
    ];

    indices.forEach((idx, priorityIdx) => {
      if (idx >= 0 && idx < pages.length && pages[idx]?.image_url) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        if ('fetchPriority' in img) {
          (img as any).fetchPriority = priorityIdx === 0 ? 'high' : 'low';
        }
        img.src = pages[idx].image_url;
      }
    });
  }, [currentPage, pages]);

  // Sync chapter bookmarks for current chapter
  useEffect(() => {
    const updateBookmarks = () => {
      setChapterBookmarks(sogaStorage.getBookmarksByChapter(chapter.id));
    };
    updateBookmarks();
    const unsub = sogaStorage.subscribe(updateBookmarks);
    return () => unsub();
  }, [chapter.id]);

  const isCurrentPageBookmarked = chapterBookmarks.some((b) => b.page_number === currentPage);
  const currentBookmark = chapterBookmarks.find((b) => b.page_number === currentPage);

  // Sync bookmark note when modal opens
  useEffect(() => {
    if (showBookmarkModal) {
      const existing = sogaStorage.isPageBookmarked(chapter.id, currentPage);
      setBookmarkNote(existing?.note || '');
    }
  }, [showBookmarkModal, chapter.id, currentPage]);

  // Sync scroll progress in paginated modes
  useEffect(() => {
    if (settings.mode === 'PAGE' || settings.mode === 'DOUBLE_PAGE') {
      const pct = totalPages > 0 ? (currentPage / totalPages) * 100 : 0;
      setScrollProgress(pct);
    }
  }, [currentPage, totalPages, settings.mode]);

  // Auto-save progress
  useEffect(() => {
    sogaStorage.saveReadingProgress({
      series_id: series.id,
      chapter_id: chapter.id,
      page: currentPage,
      totalPages: totalPages,
    });

    if (currentPage === totalPages && !showCompleteNotice) {
      setShowCompleteNotice(true);
    }
  }, [currentPage, chapter.id, series.id, totalPages, showCompleteNotice]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (settings.direction === 'RTL') prevPage();
        else nextPage();
      } else if (e.key === 'ArrowLeft') {
        if (settings.direction === 'RTL') nextPage();
        else prevPage();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'Escape' && controlsVisible) {
        setControlsVisible(false);
      } else if (e.key === '+' || e.key === '=') {
        setSettings(s => ({ ...s, zoomScale: Math.min(2.0, Math.round((s.zoomScale + 0.1) * 10) / 10) }));
      } else if (e.key === '-') {
        setSettings(s => ({ ...s, zoomScale: Math.max(0.5, Math.round((s.zoomScale - 0.1) * 10) / 10) }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, settings.direction, controlsVisible, settings.zoomScale]);

  const nextPage = () => {
    const step = settings.mode === 'DOUBLE_PAGE' ? 2 : 1;
    if (currentPage < totalPages) {
      setCurrentPage((prev) => Math.min(totalPages, prev + step));
      if (isImmersiveMode) {
        setControlsVisible(false);
      }
    }
  };

  const prevPage = () => {
    const step = settings.mode === 'DOUBLE_PAGE' ? 2 : 1;
    if (currentPage > 1) {
      setCurrentPage((prev) => Math.max(1, prev - step));
      if (isImmersiveMode) {
        setControlsVisible(false);
      }
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleToggleImmersive = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const next = !isImmersiveMode;
    setIsImmersiveMode(next);
    setShowImmersiveToast(true);
    setTimeout(() => {
      setShowImmersiveToast(false);
      if (next) {
        setControlsVisible(false);
      }
    }, 1800);
  };

  // Scroll listener for Immersive Mode & Top Progress Bar
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const maxScroll = scrollHeight - clientHeight;

    if (maxScroll > 0) {
      const pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
      setScrollProgress(pct);

      if (settings.mode === 'WEBTOON' || settings.mode === 'VERTICAL') {
        const pageHeight = scrollHeight / totalPages;
        const pageIdx = Math.min(totalPages, Math.max(1, Math.floor((scrollTop + clientHeight * 0.35) / pageHeight) + 1));
        if (pageIdx !== currentPage) {
          setCurrentPage(pageIdx);
        }
      }
    }

    // Auto-hide controls when scrolling down in Immersive Mode
    if (isImmersiveMode) {
      const delta = scrollTop - lastScrollTopRef.current;
      if (delta > 14 && scrollTop > 40) {
        setControlsVisible(false);
      } else if (delta < -14) {
        setControlsVisible(true);
      }
    }
    lastScrollTopRef.current = scrollTop;
  };

  const handleCenterClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('.soga-interactive-hud')) {
      return;
    }
    setControlsVisible((prev) => !prev);
  };

  // Find next/prev chapters
  const sortedChapters = [...allChapters].sort((a, b) => a.number - b.number);
  const currentIndex = sortedChapters.findIndex((c) => c.id === chapter.id);
  const prevChapter = currentIndex > 0 ? sortedChapters[currentIndex - 1] : null;
  const nextChapter = currentIndex < sortedChapters.length - 1 ? sortedChapters[currentIndex + 1] : null;

  // Bookmarking
  const handleSaveBookmark = () => {
    const pageImage = pages[currentPage - 1]?.image_url;
    sogaStorage.addBookmark({
      series_id: series.id,
      chapter_id: chapter.id,
      chapter_number: chapter.number,
      page_number: currentPage,
      note: bookmarkNote.trim() || undefined,
      page_image_url: pageImage,
      series_title: series.title,
      chapter_title: chapter.title,
    });
    setBookmarkToast(`Página ${currentPage} favoritada nos Marcadores!`);
    setTimeout(() => setBookmarkToast(null), 3000);
    setShowBookmarkModal(false);
  };

  const handleRemoveCurrentBookmark = () => {
    sogaStorage.removeBookmarkByPage(chapter.id, currentPage);
    setBookmarkToast(`Marcador da Página ${currentPage} removido`);
    setTimeout(() => setBookmarkToast(null), 2500);
    setShowBookmarkModal(false);
  };

  const handleRemoveSpecificBookmark = (id: string) => {
    sogaStorage.removeBookmark(id);
    setChapterBookmarks(sogaStorage.getBookmarksByChapter(chapter.id));
  };

  const handleJumpToBookmarkedPage = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    setShowBookmarkModal(false);
    if (settings.mode === 'WEBTOON' || settings.mode === 'VERTICAL') {
      setTimeout(() => {
        const el = document.getElementById(`page-${pageNumber}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  };

  const handleSelectBackground = (theme: ReaderBgTheme) => {
    setReaderBackground(theme);
    setSettings((s) => ({ ...s, amoledBg: theme === 'amoled' }));
    try {
      localStorage.setItem('soga_reader_bg', theme);
    } catch (err) {
      console.error(err);
    }
  };

  // Chapter comments count
  const comments = sogaStorage.getComments(series.id, chapter.id);

  // Visual filter styles
  const filterStyle = {
    filter: `
      brightness(${settings.brightness}%) 
      contrast(${settings.contrast}%) 
      ${settings.grayscale ? 'grayscale(100%)' : ''} 
      ${settings.invert ? 'invert(100%)' : ''}
      ${settings.nightFilter ? 'sepia(45%) hue-rotate(-20deg)' : ''}
    `,
  };

  const getReaderBackgroundClass = () => {
    switch (readerBackground) {
      case 'sepia':
        return 'bg-[#F4EBD9] text-[#2C2117]';
      case 'gray':
        return 'bg-[#27272A] text-[#E4E4E7]';
      case 'white':
        return 'bg-[#FFFFFF] text-[#18181B]';
      case 'dark':
        return 'bg-[#121214] text-[#F4F4F5]';
      case 'amoled':
      default:
        return 'bg-black text-white';
    }
  };

  return (
    <div 
      ref={readerContainerRef}
      className={`fixed inset-0 z-40 overflow-hidden select-none transition-colors duration-200 ${getReaderBackgroundClass()}`}
      onClick={handleCenterClick}
    >
      {/* --- 1. TOP CHAPTER VISUAL PROGRESS BAR (Fixed at top edge) --- */}
      <div 
        className="fixed top-0 left-0 right-0 z-50 h-1.5 sm:h-2 bg-neutral-950/80 backdrop-blur-xs pointer-events-none"
        title={`Progresso no capítulo: ${Math.round(scrollProgress)}%`}
      >
        <div 
          className="h-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 transition-all duration-150 ease-out shadow-[0_0_12px_rgba(249,115,22,0.85)]"
          style={{ width: `${Math.max(2, Math.min(100, scrollProgress))}%` }}
        />
      </div>

      {/* --- 2. FLOATING IMMERSIVE & CHAPTER TRANSITION TOAST NOTIFICATION --- */}
      {showImmersiveToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-neutral-900/95 text-white px-4 py-2 rounded-full border border-orange-500/50 shadow-2xl flex items-center gap-2 text-xs font-medium backdrop-blur-md animate-fade-in pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
          <span>
            {isImmersiveMode 
              ? "Modo Imersivo ATIVADO: Role para baixo para ocultar as barras e focar na leitura." 
              : "Modo Imersivo DESATIVADO: As barras permanecem fixas."}
          </span>
        </div>
      )}

      {chapterTransitionToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#121721]/95 text-white px-5 py-2.5 rounded-full border border-orange-500/40 shadow-[0_8px_30px_rgba(255,85,0,0.25)] flex items-center gap-2.5 text-xs font-semibold backdrop-blur-md animate-chapter-fade pointer-events-none">
          <SogaSymbol size={14} className="text-orange-500" />
          <span className="tracking-wide">{chapterTransitionToast}</span>
        </div>
      )}

      {/* --- 3. TOP HUD (Disappears for pure immersion when scrolling down) --- */}
      <div 
        className={`soga-interactive-hud absolute top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/95 via-black/80 to-transparent p-2.5 sm:p-4 transition-all duration-300 ${
          controlsVisible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Back button and chapter title */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={onBack}
              className="min-w-[44px] min-h-[44px] p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              title="Voltar para a obra"
            >
              <ArrowLeft size={22} className="stroke-[2.2]" />
              <span className="hidden xl:inline text-xs font-semibold">Voltar</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-xs sm:text-base font-semibold text-white tracking-wide truncate max-w-[140px] sm:max-w-xs md:max-w-sm">
                  {series.title}
                </h2>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono bg-orange-500/20 text-orange-400 border border-orange-500/30">
                  {Math.round(scrollProgress)}%
                </span>
              </div>
              <p className="font-sans text-[10px] sm:text-[11px] text-neutral-300 truncate">
                Cap. {chapter.number} {chapter.title ? `— ${chapter.title}` : ''}
              </p>
            </div>
          </div>

          {/* Right Toolbar Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* SELETOR DE MODO DE LEITURA (Webtoon, Mangá RTL, HQ LTR) */}
            <ReaderModeSelector 
              currentMode={readerMode} 
              onSelectMode={handleSelectMode} 
              variant="toolbar" 
            />

            {/* Quick Zoom Buttons */}
            <div className="hidden lg:flex items-center bg-white/10 rounded-xl p-1 border border-white/10">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSettings(s => ({ ...s, zoomScale: Math.max(0.5, Math.round((s.zoomScale - 0.1) * 10) / 10) }));
                }}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-neutral-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                title="Diminuir Zoom (-)"
              >
                <ZoomOut size={18} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSettings(s => ({ ...s, zoomScale: 1 }));
                }}
                className="px-2 text-xs font-mono font-medium text-neutral-200 hover:text-white cursor-pointer"
                title="Redefinir Zoom (100%)"
              >
                {Math.round(settings.zoomScale * 100)}%
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSettings(s => ({ ...s, zoomScale: Math.min(2.0, Math.round((s.zoomScale + 0.1) * 10) / 10) }));
                }}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-neutral-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                title="Aumentar Zoom (+)"
              >
                <ZoomIn size={18} />
              </button>
            </div>

            {/* BOTÃO MODO IMERSIVO */}
            <button
              onClick={handleToggleImmersive}
              className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all select-none cursor-pointer ${
                isImmersiveMode 
                  ? 'bg-orange-500 text-white shadow-sm ring-1 ring-orange-400 hover:bg-orange-600' 
                  : 'bg-white/10 text-neutral-300 hover:bg-white/20 hover:text-white'
              }`}
              title={isImmersiveMode ? "Modo Imersivo ATIVO (role para baixo para ocultar tudo)" : "Ativar Modo Imersivo"}
            >
              <Eye size={22} className="shrink-0 stroke-[2.2]" />
              <span className="hidden xl:inline">Modo Imersivo</span>
            </button>

            {/* Offline status & download trigger */}
            {isOfflineActive && (
              <span className="hidden 2xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-300 text-[11px] font-mono border border-amber-500/30">
                <WifiOff size={15} /> Offline
              </span>
            )}

            {isDownloaded ? (
              <button
                onClick={() => setShowOfflineModal(true)}
                className="min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-medium transition-colors cursor-pointer"
                title="Capítulo salvo no dispositivo (Offline)"
              >
                <CheckCircle2 size={22} className="stroke-[2.2]" />
                <span className="hidden 2xl:inline">Baixado</span>
              </button>
            ) : (
              <button
                onClick={handleDownloadCurrentChapter}
                disabled={isDownloading}
                className="min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                title="Baixar este capítulo para ler offline"
              >
                <DownloadCloud size={22} className={`stroke-[2.2] ${isDownloading ? 'animate-bounce' : ''}`} />
                <span className="hidden 2xl:inline">{isDownloading ? 'Baixando...' : 'Baixar'}</span>
              </button>
            )}

            <button
              onClick={() => setShowOfflineModal(true)}
              className="min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center rounded-xl hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
              title="Gerenciador de Armazenamento Offline"
            >
              <HardDrive size={22} className="stroke-[2.2]" />
            </button>

            <button
              onClick={() => setShowBookmarkModal(true)}
              className={`min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center rounded-xl transition-colors relative cursor-pointer ${
                isCurrentPageBookmarked
                  ? 'bg-orange-500/25 text-orange-400 hover:bg-orange-500/35 ring-1 ring-orange-500/40'
                  : 'hover:bg-white/10 text-neutral-300 hover:text-white'
              }`}
              title={isCurrentPageBookmarked ? `Página ${currentPage} marcada nos favoritos (Clique para gerenciar)` : `Marcar Página ${currentPage}`}
            >
              {isCurrentPageBookmarked ? (
                <BookmarkCheck size={22} className="text-orange-400 fill-orange-400/20 stroke-[2.2]" />
              ) : (
                <BookmarkIcon size={22} className="stroke-[2.2]" />
              )}
              {isCurrentPageBookmarked && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-orange-500 ring-2 ring-neutral-900 animate-pulse" />
              )}
            </button>

            {/* BOTÃO COMENTÁRIOS: Rola suavemente para a seção fixa no rodapé */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                const el = document.getElementById('secao-comentarios-capitulo');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className="min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center gap-1.5 rounded-xl hover:bg-white/10 text-neutral-300 hover:text-white transition-colors relative cursor-pointer"
              title="Ir para a seção de Comentários Fixos do Capítulo"
            >
              <MessageSquare size={22} className="stroke-[2.2]" />
              <span className="hidden xl:inline text-xs font-semibold">Comentários</span>
              {comments.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-orange-500 ring-2 ring-neutral-900" />
              )}
            </button>

            <button
              onClick={() => setShowPageGridModal(true)}
              className="min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center rounded-xl hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
              title="Grade de Miniaturas das Páginas (Navegação Rápida)"
            >
              <LayoutGrid size={22} className="stroke-[2.2]" />
            </button>

            <button
              onClick={() => setShowSettingsModal(true)}
              className="min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center rounded-xl hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
              title="Ajustes do Leitor (Scroll, Cores, Zoom)"
            >
              <Sliders size={22} className="stroke-[2.2]" />
            </button>

            <button
              onClick={handleShare}
              className="min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center rounded-xl hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
              title="Compartilhar Obra e Capítulo (WhatsApp, Twitter, Link)"
            >
              <Share2 size={22} className="stroke-[2.2]" />
            </button>

            <button
              onClick={toggleFullscreen}
              className="min-h-[44px] min-w-[44px] p-2.5 flex items-center justify-center rounded-xl hover:bg-white/10 text-neutral-300 hover:text-white transition-colors hidden sm:flex cursor-pointer"
              title="Tela Cheia (F)"
            >
              {isFullscreen ? <Minimize size={22} className="stroke-[2.2]" /> : <Maximize size={22} className="stroke-[2.2]" />}
            </button>
          </div>
        </div>
      </div>

      {/* --- READING CANVAS / VIEWPORT --- */}
      <div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="w-full h-full flex flex-col items-center overflow-y-auto overflow-x-hidden"
        style={filterStyle}
      >
        {/* WEBTOON / VERTICAL MODE (Scroll Infinito) */}
        {(settings.mode === 'WEBTOON' || settings.mode === 'VERTICAL') ? (
          <div 
            className="w-full max-w-3xl mx-auto flex flex-col items-center py-6 px-0"
            style={{ gap: `${settings.pageGap}px` }}
          >
            {pages.map((p) => (
              <div 
                key={`${chapter.id}-${p.id}`} 
                id={`page-${p.page_number}`}
                className="w-full relative shadow-2xl transition-transform duration-100 animate-reader-fade"
                style={{ transform: `scale(${settings.zoomScale})`, transformOrigin: 'top center' }}
              >
                <ComicPageViewer
                  src={p.image_url}
                  pageNumber={p.page_number}
                  className="w-full h-auto block"
                />
              </div>
            ))}

            {/* End of Chapter notice */}
            <div className="w-full text-center py-12 px-6">
              <div className="inline-flex items-center gap-2 mb-3">
                <SogaSymbol size={26} className="text-orange-500" />
                <span className="font-sans text-xs font-semibold uppercase tracking-widest text-neutral-400">
                  Capítulo {chapter.number} Concluído
                </span>
              </div>
              <p className="font-serif text-sm text-neutral-400 mb-6">
                Você leu todas as {totalPages} páginas deste capítulo.
              </p>
              <div className="flex items-center justify-center gap-3">
                {nextChapter ? (
                  <SogaButton 
                    onClick={() => onSelectChapter(nextChapter.id)}
                    variant="brand"
                    size="md"
                    icon={<ChevronRight size={18} />}
                  >
                    Próximo: Cap. {nextChapter.number}
                  </SogaButton>
                ) : (
                  <SogaButton onClick={onBack} variant="outline" size="md">
                    Voltar à Obra
                  </SogaButton>
                )}
              </div>
            </div>

            {/* SEÇÃO FIXA DE COMENTÁRIOS NO RODAPÉ DO CAPÍTULO */}
            <div className="w-full px-2 sm:px-4 pb-24">
              <ChapterCommentsSection 
                seriesId={series.id}
                chapterId={chapter.id}
                chapterNumber={chapter.number}
                chapterTitle={chapter.title}
                readerTheme={readerBackground}
              />
            </div>
          </div>
        ) : settings.mode === 'DOUBLE_PAGE' ? (
          /* DOUBLE PAGE MODE (Dois Lados - Mangá Aberto) */
          <div className="relative w-full min-h-full flex flex-col items-center justify-center p-2 sm:p-6 gap-4">
            {/* Previous Page click zone */}
            <div 
              className="absolute left-0 top-0 bottom-0 w-1/4 z-10 cursor-w-resize"
              onClick={(e) => {
                e.stopPropagation();
                if (settings.direction === 'RTL') nextPage();
                else prevPage();
              }}
              title={settings.direction === 'RTL' ? 'Avançar (RTL)' : 'Voltar (LTR)'}
            />

            <div 
              key={`double-${chapter.id}-${currentPage}`}
              className="flex items-center justify-center gap-1 sm:gap-3 max-h-[92vh] max-w-[96vw] transition-transform duration-150 my-auto animate-reader-fade"
              style={{ transform: `scale(${settings.zoomScale})` }}
            >
              {/* Left page */}
              {pages[currentPage - 1] && (
                <div className="relative max-h-[90vh] shadow-2xl rounded-xs overflow-hidden">
                  <ComicPageViewer
                    src={pages[currentPage - 1].image_url}
                    pageNumber={currentPage}
                    className="h-[88vh] w-auto block"
                  />
                </div>
              )}
              {/* Right page */}
              {currentPage < totalPages && pages[currentPage] && (
                <div className="relative max-h-[90vh] shadow-2xl rounded-xs overflow-hidden">
                  <ComicPageViewer
                    src={pages[currentPage].image_url}
                    pageNumber={currentPage + 1}
                    className="h-[88vh] w-auto block"
                  />
                </div>
              )}
            </div>

            {/* Next Page click zone */}
            <div 
              className="absolute right-0 top-0 bottom-0 w-1/4 z-10 cursor-e-resize"
              onClick={(e) => {
                e.stopPropagation();
                if (settings.direction === 'RTL') prevPage();
                else nextPage();
              }}
              title={settings.direction === 'RTL' ? 'Voltar (RTL)' : 'Avançar (LTR)'}
            />

            {/* Fim do Capítulo e Seção Fixa de Comentários no Rodapé */}
            {currentPage >= totalPages - 1 && (
              <div className="w-full max-w-3xl mx-auto mt-8 pb-24 px-2 sm:px-4 z-20">
                <div className="text-center py-10 px-6 rounded-2xl bg-white/5 border border-white/10 mb-8 backdrop-blur-xs">
                  <div className="inline-flex items-center gap-2 mb-3">
                    <SogaSymbol size={26} className="text-orange-500" />
                    <span className="font-sans text-xs font-semibold uppercase tracking-widest text-neutral-400">
                      Capítulo {chapter.number} Concluído
                    </span>
                  </div>
                  <p className="font-serif text-sm text-neutral-400 mb-6">
                    Você leu todas as {totalPages} páginas deste capítulo.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    {nextChapter ? (
                      <SogaButton 
                        onClick={() => onSelectChapter(nextChapter.id)}
                        variant="brand"
                        size="md"
                        icon={<ChevronRight size={18} />}
                      >
                        Próximo: Cap. {nextChapter.number}
                      </SogaButton>
                    ) : (
                      <SogaButton onClick={onBack} variant="outline" size="md">
                        Voltar à Obra
                      </SogaButton>
                    )}
                  </div>
                </div>

                <ChapterCommentsSection 
                  seriesId={series.id}
                  chapterId={chapter.id}
                  chapterNumber={chapter.number}
                  chapterTitle={chapter.title}
                  readerTheme={readerBackground}
                />
              </div>
            )}
          </div>
        ) : (
          /* PAGE MODE (Paginação Individual - Página por Página) */
          <div className="relative w-full min-h-full flex flex-col items-center justify-center p-2 sm:p-6">
            {/* Previous Page click zone */}
            <div 
              className="absolute left-0 top-0 bottom-0 w-1/4 z-10 cursor-w-resize"
              onClick={(e) => {
                e.stopPropagation();
                if (settings.direction === 'RTL') nextPage();
                else prevPage();
              }}
              title={settings.direction === 'RTL' ? 'Avançar (RTL)' : 'Voltar (LTR)'}
            />

            {/* Current Page Display with Smooth Fade-in */}
            {pages[currentPage - 1] && (
              <div 
                key={`page-${chapter.id}-${currentPage}`}
                className="relative max-h-full max-w-full flex items-center justify-center transition-transform duration-150 my-auto animate-reader-fade"
                style={{
                  transform: `scale(${settings.zoomScale})`,
                }}
              >
                <ComicPageViewer
                  src={pages[currentPage - 1].image_url}
                  pageNumber={currentPage}
                  className={`rounded-xs shadow-2xl transition-all ${
                    settings.fit === 'FIT_HEIGHT' 
                      ? 'h-[90vh] w-auto' 
                      : settings.fit === 'FIT_WIDTH' 
                      ? 'w-[90vw] sm:w-[70vw] max-w-3xl h-auto' 
                      : 'max-h-[90vh] max-w-[90vw]'
                  }`}
                />
              </div>
            )}

            {/* Next Page click zone */}
            <div 
              className="absolute right-0 top-0 bottom-0 w-1/4 z-10 cursor-e-resize"
              onClick={(e) => {
                e.stopPropagation();
                if (settings.direction === 'RTL') prevPage();
                else nextPage();
              }}
              title={settings.direction === 'RTL' ? 'Voltar (RTL)' : 'Avançar (LTR)'}
            />

            {/* Fim do Capítulo e Seção Fixa de Comentários no Rodapé na Última Página */}
            {currentPage === totalPages && (
              <div className="w-full max-w-3xl mx-auto mt-8 pb-24 px-2 sm:px-4 z-20">
                <div className="text-center py-10 px-6 rounded-2xl bg-white/5 border border-white/10 mb-8 backdrop-blur-xs">
                  <div className="inline-flex items-center gap-2 mb-3">
                    <SogaSymbol size={26} className="text-orange-500" />
                    <span className="font-sans text-xs font-semibold uppercase tracking-widest text-neutral-400">
                      Capítulo {chapter.number} Concluído
                    </span>
                  </div>
                  <p className="font-serif text-sm text-neutral-400 mb-6">
                    Você leu todas as {totalPages} páginas deste capítulo.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    {nextChapter ? (
                      <SogaButton 
                        onClick={() => onSelectChapter(nextChapter.id)}
                        variant="brand"
                        size="md"
                        icon={<ChevronRight size={18} />}
                      >
                        Próximo: Cap. {nextChapter.number}
                      </SogaButton>
                    ) : (
                      <SogaButton onClick={onBack} variant="outline" size="md">
                        Voltar à Obra
                      </SogaButton>
                    )}
                  </div>
                </div>

                <ChapterCommentsSection 
                  seriesId={series.id}
                  chapterId={chapter.id}
                  chapterNumber={chapter.number}
                  chapterTitle={chapter.title}
                  readerTheme={readerBackground}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* --- BOTTOM HUD (Page Slider & Navigation) --- */}
      <div 
        className={`soga-interactive-hud absolute bottom-0 left-0 right-0 z-50 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-4 sm:p-6 transition-all duration-300 ${
          controlsVisible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="max-w-3xl mx-auto flex flex-col gap-3">
          {/* Progress Slider */}
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="font-sans text-xs font-semibold text-neutral-300 min-w-[44px] text-right">
              {currentPage} / {totalPages}
            </span>

            <div className="relative flex-1 flex items-center">
              <input
                type="range"
                min={1}
                max={totalPages}
                value={currentPage}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCurrentPage(val);
                  if (settings.mode === 'WEBTOON' || settings.mode === 'VERTICAL') {
                    const el = document.getElementById(`page-${val}`);
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="w-full accent-orange-500 h-2 bg-neutral-700/80 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <span className="font-sans text-xs font-semibold text-orange-400 min-w-[48px]">
              {Math.round(scrollProgress)}%
            </span>
          </div>

          {/* Chapter switches and Page Jump */}
          <div className="flex items-center justify-between text-xs text-neutral-300 pt-1">
            <button
              onClick={() => prevChapter && onSelectChapter(prevChapter.id)}
              disabled={!prevChapter}
              className="min-h-[44px] min-w-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none transition-colors text-white cursor-pointer"
              title="Ir para o Capítulo Anterior"
            >
              <ChevronLeft size={22} className="stroke-[2.2]" />
              <span className="hidden sm:inline font-semibold">Capítulo Anterior</span>
            </button>

            {/* Reading Mode Selector & Page Navigation */}
            <div className="flex items-center gap-2">
              <ReaderModeSelector 
                currentMode={readerMode} 
                onSelectMode={handleSelectMode} 
                variant="bottom" 
              />

              {/* Botões de avançar/voltar página em modos paginados */}
              {(settings.mode === 'PAGE' || settings.mode === 'DOUBLE_PAGE') && (
                <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl border border-white/10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (settings.direction === 'RTL') nextPage();
                      else prevPage();
                    }}
                    className="min-h-[38px] px-2.5 flex items-center gap-1.5 text-xs text-neutral-200 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                    title={settings.direction === 'RTL' ? "Avançar Página (RTL)" : "Página Anterior (LTR)"}
                  >
                    <ChevronLeft size={20} className="stroke-[2.2]" />
                    <span className="hidden md:inline font-medium">Pág. Anterior</span>
                  </button>
                  <span className="text-neutral-500 text-xs">•</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (settings.direction === 'RTL') prevPage();
                      else nextPage();
                    }}
                    className="min-h-[38px] px-2.5 flex items-center gap-1.5 text-xs text-neutral-200 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                    title={settings.direction === 'RTL' ? "Página Anterior (RTL)" : "Próxima Página (LTR)"}
                  >
                    <span className="hidden md:inline font-medium">Próxima Página</span>
                    <ChevronRight size={20} className="stroke-[2.2]" />
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => nextChapter && onSelectChapter(nextChapter.id)}
              disabled={!nextChapter}
              className="min-h-[44px] min-w-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none transition-colors text-white cursor-pointer"
              title="Ir para o Próximo Capítulo"
            >
              <span className="hidden sm:inline font-semibold">Próximo Capítulo</span>
              <ChevronRight size={22} className="stroke-[2.2]" />
            </button>
          </div>
        </div>
      </div>

      {/* --- STORY COMPLETE NOTICE (Efeito 4: sem confetes) --- */}
      {showCompleteNotice && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 bg-[#18181B] text-white px-5 py-3 rounded-full shadow-2xl border border-neutral-700 flex items-center gap-3 animate-fade-in">
          <CheckCircle2 size={18} className="text-emerald-400" />
          <span className="font-sans text-xs font-medium tracking-wide">
            Capítulo {chapter.number} concluído.
          </span>
          {nextChapter && (
            <button
              onClick={() => {
                setShowCompleteNotice(false);
                onSelectChapter(nextChapter.id);
              }}
              className="text-xs font-semibold underline hover:text-neutral-200 ml-2"
            >
              Ler Cap. {nextChapter.number} →
            </button>
          )}
          <button 
            onClick={() => setShowCompleteNotice(false)} 
            className="text-neutral-400 hover:text-white text-xs ml-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* --- READER SETTINGS MODAL --- */}
      <SogaModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        title="Ajustes de Leitura SÖGA"
        subtitle="Personalize sua experiência de visualização, zoom e imersão"
        maxWidth="md"
      >
        <div className="space-y-6 text-neutral-800 dark:text-neutral-200 font-sans text-sm pb-2">
          {/* Seletor de Modo de Leitura (Webtoon, Mangá RTL, HQ LTR) */}
          <ReaderModeSelector 
            currentMode={readerMode} 
            onSelectMode={handleSelectMode} 
            variant="modal" 
          />

          {/* Ajuste de Zoom da Página */}
          <div className="p-3.5 bg-neutral-50 dark:bg-neutral-900/70 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ZoomIn size={16} className="text-orange-500" />
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                  Ajuste de Zoom da Página
                </label>
              </div>
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                {Math.round(settings.zoomScale * 100)}%
              </span>
            </div>

            {/* Slider de Zoom */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSettings(s => ({ ...s, zoomScale: Math.max(0.5, Math.round((s.zoomScale - 0.1) * 10) / 10) }))}
                className="p-1.5 rounded bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
                title="Diminuir Zoom"
              >
                <ZoomOut size={15} />
              </button>

              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.05}
                value={settings.zoomScale}
                onChange={(e) => setSettings((s) => ({ ...s, zoomScale: Number(e.target.value) }))}
                className="w-full accent-orange-500 h-2 bg-neutral-200 dark:bg-neutral-700 rounded-lg appearance-none cursor-pointer"
              />

              <button
                type="button"
                onClick={() => setSettings(s => ({ ...s, zoomScale: Math.min(2.0, Math.round((s.zoomScale + 0.1) * 10) / 10) }))}
                className="p-1.5 rounded bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer"
                title="Aumentar Zoom"
              >
                <ZoomIn size={15} />
              </button>
            </div>

            {/* Presets de Zoom rápido */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSettings(s => ({ ...s, zoomScale: preset }))}
                  className={`px-2 py-1 text-[11px] font-mono rounded border transition-all cursor-pointer ${
                    Math.abs(settings.zoomScale - preset) < 0.01
                      ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold border-transparent'
                      : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {Math.round(preset * 100)}%
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSettings(s => ({ ...s, zoomScale: 1.0 }))}
                className="ml-auto text-[11px] font-medium text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
              >
                Redefinir
              </button>
            </div>

            {/* Ajuste de Enquadramento */}
            <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-800">
              <label className="block text-[11px] font-semibold text-neutral-500 mb-1.5">
                Enquadramento na Tela
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { key: 'FIT_WIDTH', label: 'Ajustar Largura' },
                  { key: 'FIT_HEIGHT', label: 'Ajustar Altura' },
                  { key: 'FIT_SCREEN', label: 'Tela Inteira' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, fit: f.key as any }))}
                    className={`py-1.5 px-2 text-xs font-medium rounded border text-center transition-all cursor-pointer ${
                      settings.fit === f.key 
                        ? 'bg-neutral-800 text-white border-neutral-800 dark:bg-neutral-200 dark:text-neutral-900' 
                        : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Modo Imersivo Toggle (Solicitado pelo Usuário) */}
          <div className="p-3.5 bg-orange-500/10 border border-orange-500/30 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye size={17} className="text-orange-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                  Modo Imersivo Automático
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggleImmersive()}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  isImmersiveMode ? 'bg-orange-500' : 'bg-neutral-300 dark:bg-neutral-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isImmersiveMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Oculta automaticamente o cabeçalho, rodapé e botões do sistema ao rolar para baixo, focando apenas nas ilustrações. Rolar para cima ou tocar no centro da tela restaura os controles.
            </p>
          </div>

          {/* Espaçamento entre Páginas no Modo Scroll */}
          {(settings.mode === 'WEBTOON' || settings.mode === 'VERTICAL') && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
                Espaçamento entre Páginas (Scroll)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { gap: 0, label: '0px (Colado)' },
                  { gap: 8, label: '8px' },
                  { gap: 16, label: '16px' },
                  { gap: 24, label: '24px' },
                ].map((item) => (
                  <button
                    key={item.gap}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, pageGap: item.gap }))}
                    className={`py-1.5 px-2 text-xs font-medium rounded-lg border text-center transition-all cursor-pointer ${
                      settings.pageGap === item.gap
                        ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold border-transparent'
                        : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Direção de Leitura */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
              Direção de Leitura
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['RTL', 'LTR', 'VERTICAL'] as ReaderSettings['direction'][]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, direction: d }))}
                  className={`py-2 px-3 text-xs font-medium rounded-lg border text-center transition-all cursor-pointer ${
                    settings.direction === d 
                      ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 font-bold' 
                      : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {d === 'RTL' ? 'RTL (Mangá)' : d === 'LTR' ? 'LTR (Ocidental)' : 'Vertical'}
                </button>
              ))}
            </div>
          </div>

          {/* Cor de Fundo do Leitor (Reading Background) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500">
                Fundo de Leitura (Reading Background)
              </label>
              <span className="text-[10px] text-neutral-400">
                Conforto visual
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { 
                  id: 'sepia', 
                  label: 'Sépia', 
                  desc: 'Papel Suave', 
                  bg: 'bg-[#F4EBD9] text-[#2C2117] border-[#D8CEBA]',
                  ring: 'ring-amber-500'
                },
                { 
                  id: 'dark', 
                  label: 'Dark', 
                  desc: 'Grafite Escuro', 
                  bg: 'bg-[#121214] text-[#F4F4F5] border-neutral-800',
                  ring: 'ring-neutral-400'
                },
                { 
                  id: 'gray', 
                  label: 'Gray', 
                  desc: 'Cinza Suave', 
                  bg: 'bg-[#27272A] text-[#E4E4E7] border-neutral-700',
                  ring: 'ring-zinc-400'
                },
                { 
                  id: 'white', 
                  label: 'Pure White', 
                  desc: 'Branco Puro', 
                  bg: 'bg-[#FFFFFF] text-[#18181B] border-neutral-300',
                  ring: 'ring-neutral-900'
                },
                { 
                  id: 'amoled', 
                  label: 'AMOLED', 
                  desc: 'Preto OLED', 
                  bg: 'bg-black text-white border-neutral-800',
                  ring: 'ring-orange-500'
                },
              ].map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleSelectBackground(theme.id as any)}
                  className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${theme.bg} ${
                    readerBackground === theme.id 
                      ? `ring-2 ${theme.ring} ring-offset-2 ring-offset-white dark:ring-offset-neutral-900 font-bold shadow-xs` 
                      : 'opacity-85 hover:opacity-100 hover:scale-[1.02]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs leading-none">{theme.label}</span>
                    {readerBackground === theme.id && <Check size={12} className="text-orange-500 font-bold" />}
                  </div>
                  <div className="text-[10px] opacity-75 mt-1">{theme.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Sliders: Brilho e Contraste */}
          <div className="space-y-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <div>
              <div className="flex justify-between text-xs text-neutral-500 mb-1">
                <span>Brilho</span>
                <span className="font-mono font-medium">{settings.brightness}%</span>
              </div>
              <input
                type="range"
                min={40}
                max={160}
                value={settings.brightness}
                onChange={(e) => setSettings((s) => ({ ...s, brightness: Number(e.target.value) }))}
                className="w-full accent-orange-500 h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-neutral-500 mb-1">
                <span>Contraste</span>
                <span className="font-mono font-medium">{settings.contrast}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={150}
                value={settings.contrast}
                onChange={(e) => setSettings((s) => ({ ...s, contrast: Number(e.target.value) }))}
                className="w-full accent-orange-500 h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Filtros visuais */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <label className="flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={settings.nightFilter}
                onChange={(e) => setSettings((s) => ({ ...s, nightFilter: e.target.checked }))}
                className="rounded text-orange-500 focus:ring-0"
              />
              <span>Filtro Noturno Quente</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={settings.grayscale}
                onChange={(e) => setSettings((s) => ({ ...s, grayscale: e.target.checked }))}
                className="rounded text-orange-500 focus:ring-0"
              />
              <span>Preto e Branco</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={settings.invert}
                onChange={(e) => setSettings((s) => ({ ...s, invert: e.target.checked }))}
                className="rounded text-orange-500 focus:ring-0"
              />
              <span>Inverter Cores</span>
            </label>
          </div>

          {/* Grade de Miniaturas das Páginas */}
          <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => {
                setShowSettingsModal(false);
                setShowPageGridModal(true);
              }}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-neutral-100 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-orange-500/15 text-orange-600 dark:text-orange-400 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                  <LayoutGrid size={18} />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold font-serif">Visualizar Grade de Páginas</div>
                  <div className="text-[10px] text-neutral-500 dark:text-neutral-400">Miniaturas de todas as páginas para salto rápido</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
                <span>{totalPages} pág.</span>
                <ChevronRight size={14} />
              </div>
            </button>
          </div>
        </div>
      </SogaModal>

      {/* --- BOOKMARK MODAL --- */}
      <SogaModal
        isOpen={showBookmarkModal}
        onClose={() => setShowBookmarkModal(false)}
        title="Marcador de Página"
        subtitle={`Capítulo ${chapter.number}: ${chapter.title || 'Sem título'}`}
        maxWidth="md"
      >
        <div className="space-y-4">
          {/* Card da Página Atual */}
          <div className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 flex items-center gap-3">
            {pages[currentPage - 1]?.image_url && (
              <div className="w-14 h-20 rounded-md overflow-hidden bg-neutral-200 dark:bg-neutral-800 flex-shrink-0 border border-neutral-300 dark:border-neutral-700 shadow-xs">
                <img 
                  src={pages[currentPage - 1].image_url} 
                  alt={`Página ${currentPage}`} 
                  className="w-full h-full object-cover" 
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  Página {currentPage} de {totalPages}
                </span>
                {isCurrentPageBookmarked ? (
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Marcada
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                    Não marcada
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {isCurrentPageBookmarked 
                  ? 'Esta página já está salva em seu perfil. Você pode alterar a anotação ou remover o marcador.' 
                  : 'Adicione esta página aos seus marcadores para continuar a leitura de onde parou ou relembrar um momento importante.'}
              </p>
            </div>
          </div>

          {/* Campo de Anotação */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
              Anotação Pessoal (Opcional)
            </label>
            <input
              type="text"
              value={bookmarkNote}
              onChange={(e) => setBookmarkNote(e.target.value)}
              placeholder="Ex: Diálogo marcante, revelação da trama, técnica especial..."
              className="w-full text-xs sm:text-sm p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:ring-2 focus:ring-orange-500 focus:outline-none transition-all"
            />
          </div>

          {/* Ações da Página Atual */}
          <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800">
            {isCurrentPageBookmarked ? (
              <button
                type="button"
                onClick={handleRemoveCurrentBookmark}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <Trash2 size={14} />
                <span>Remover Marcador</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <SogaButton variant="ghost" size="sm" onClick={() => setShowBookmarkModal(false)}>
                Fechar
              </SogaButton>
              <SogaButton variant="primary" size="sm" onClick={handleSaveBookmark}>
                {isCurrentPageBookmarked ? 'Atualizar Marcador' : `Salvar Página ${currentPage}`}
              </SogaButton>
            </div>
          </div>

          {/* Outros Marcadores deste Capítulo */}
          {chapterBookmarks.length > 0 && (
            <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
                Todos os Marcadores deste Capítulo ({chapterBookmarks.length})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {chapterBookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className={`p-2.5 rounded-lg border flex items-center justify-between gap-3 text-xs transition-colors ${
                      bm.page_number === currentPage
                        ? 'border-orange-500/50 bg-orange-500/5 dark:bg-orange-500/10'
                        : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 hover:border-neutral-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-[11px]">
                        Pág. {bm.page_number}
                      </span>
                      {bm.note && (
                        <span className="text-neutral-600 dark:text-neutral-400 truncate text-[11px] italic">
                          "{bm.note}"
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {bm.page_number !== currentPage ? (
                        <button
                          type="button"
                          onClick={() => handleJumpToBookmarkedPage(bm.page_number)}
                          className="px-2 py-1 rounded text-[11px] font-medium bg-neutral-100 dark:bg-neutral-800 hover:bg-orange-500 hover:text-white transition-colors text-neutral-700 dark:text-neutral-300"
                        >
                          Ir para pág.
                        </button>
                      ) : (
                        <span className="text-[10px] font-semibold text-orange-500 px-1.5">
                          Página atual
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecificBookmark(bm.id)}
                        className="p-1 text-neutral-400 hover:text-rose-500 transition-colors"
                        title="Remover"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </SogaModal>

      {/* --- PAGE GRID THUMBNAILS MODAL (Navegação Rápida) --- */}
      <SogaModal
        isOpen={showPageGridModal}
        onClose={() => setShowPageGridModal(false)}
        title="Grade de Páginas do Capítulo"
        subtitle={`Capítulo ${chapter.number}: ${chapter.title || 'Sem título'} • ${totalPages} páginas`}
        maxWidth="2xl"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-neutral-500 pb-2 border-b border-neutral-200 dark:border-neutral-800">
            <span>Toque em qualquer miniatura para saltar instantaneamente para a página</span>
            <span className="font-mono font-bold text-orange-600 dark:text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded">
              Página {currentPage} de {totalPages}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-[62vh] overflow-y-auto p-1">
            {pages.map((p) => {
              const isCurrent = p.page_number === currentPage;
              const hasBookmark = chapterBookmarks.some((b) => b.page_number === p.page_number);

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    handleJumpToBookmarkedPage(p.page_number);
                    setShowPageGridModal(false);
                  }}
                  className={`group relative flex flex-col rounded-xl overflow-hidden border transition-all text-left cursor-pointer ${
                    isCurrent
                      ? 'border-orange-500 ring-2 ring-orange-500 ring-offset-2 ring-offset-white dark:ring-offset-neutral-900 shadow-md scale-[1.02]'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 bg-neutral-100 dark:bg-neutral-900'
                  }`}
                >
                  <div className="aspect-[3/4] w-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden relative">
                    <img
                      src={p.image_url}
                      alt={`Página ${p.page_number}`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    {isCurrent && (
                      <div className="absolute inset-0 bg-orange-500/15 border-2 border-orange-500 pointer-events-none" />
                    )}
                    {hasBookmark && (
                      <div className="absolute top-1.5 right-1.5 p-1 rounded-md bg-orange-500 text-white shadow-md" title="Página marcada">
                        <BookmarkIcon size={11} fill="currentColor" />
                      </div>
                    )}
                  </div>
                  <div className="p-2 flex items-center justify-between bg-white dark:bg-neutral-900 text-xs">
                    <span className={`font-mono font-bold text-[11px] ${isCurrent ? 'text-orange-600 dark:text-orange-400' : 'text-neutral-700 dark:text-neutral-300'}`}>
                      Pág. {p.page_number}
                    </span>
                    {isCurrent ? (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-orange-500">
                        Atual
                      </span>
                    ) : (
                      <span className="text-[10px] text-neutral-400 group-hover:text-neutral-700 dark:group-hover:text-neutral-200">
                        Saltar →
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </SogaModal>

      {/* Floating Toast de Marcadores */}
      {bookmarkToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-neutral-900/95 text-white text-xs font-medium border border-orange-500/40 shadow-2xl flex items-center gap-2 pointer-events-none transition-all">
          <BookmarkCheck size={15} className="text-orange-400" />
          <span>{bookmarkToast}</span>
        </div>
      )}

      {/* Floating Toast de Compartilhamento */}
      {shareSuccessToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-neutral-900/95 text-white text-xs font-medium border border-orange-500/50 shadow-2xl flex items-center gap-2 pointer-events-none animate-bounce">
          <Check size={16} className="text-orange-400 stroke-[2.5]" />
          <span>Link do capítulo copiado para a área de transferência!</span>
        </div>
      )}

      {/* --- OFFLINE MANAGER & STORAGE MODAL --- */}
      {showOfflineModal && (
        <OfflineManagerModal
          isOpen={true}
          onClose={() => setShowOfflineModal(false)}
          onReadChapter={(seriesId, chapterId) => {
            setShowOfflineModal(false);
            onSelectChapter(chapterId);
          }}
        />
      )}
    </div>
  );
};

