import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Clock, 
  TrendingUp, 
  Compass, 
  ArrowRight, 
  BookOpen, 
  RefreshCw, 
  ChevronRight, 
  ChevronLeft,
  Star,
  Eye,
  Layers,
  Pause,
  Award,
  Bookmark
} from 'lucide-react';
import { Series, Chapter, ReadingProgress } from '../../types';
import { sogaStorage } from '../../services/storage';
import { RecommendationEngine } from '../../services/recommendationEngine';
import { SogaSymbol } from '../ui/SogaLogo';
import { CachedImage } from '../ui/CachedImage';
import { preloadPosters } from '../../services/imageCache';
import { HomeBadgesWidget } from '../badges/HomeBadgesWidget';

interface HomeViewProps {
  onSelectSeries: (seriesId: string) => void;
  onOpenReader: (seriesId: string, chapterId: string, initialPage?: number) => void;
  onNavigateExplore: () => void;
  onNavigateRecommendations?: () => void;
  onOpenAuthModal?: () => void;
  onNavigateProfile?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectSeries,
  onOpenReader,
  onNavigateExplore,
  onNavigateRecommendations,
  onOpenAuthModal,
  onNavigateProfile,
}) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [slideProgress, setSlideProgress] = useState(0);
  const [releaseFilter, setReleaseFilter] = useState<'ALL' | 'MANGA' | 'MANHWA' | 'MANHUA' | 'GRAPHIC_NOVEL'>('ALL');
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);

  const suggestionsScrollRef = useRef<HTMLDivElement>(null);

  const currentUser = sogaStorage.getCurrentUser();

  const allSeries = sogaStorage.getSeries().filter((s) => s.publication_status === 'PUBLISHED');
  const allChapters = sogaStorage.getChapters();
  const progresses = sogaStorage.getReadingProgress();
  const dynamicRecommendations = RecommendationEngine.getRecommendations(12);

  // Preload and warm IndexedDB image cache for all series posters
  useEffect(() => {
    if (allSeries.length > 0) {
      preloadPosters(allSeries.map((s) => s.cover_url));
    }
  }, [allSeries.length]);

  const handleManualSync = async () => {
    setIsSyncing(true);
    await sogaStorage.syncWithSupabase();
    setTimeout(() => {
      setIsSyncing(false);
    }, 600);
  };

  // Featured items for Hero Carousel (top 4-5 series)
  const featuredList = allSeries.slice(0, 5);

  // Auto-play timer for Hero Carousel with smooth progress tracking
  useEffect(() => {
    if (featuredList.length <= 1 || isCarouselPaused) return;

    setSlideProgress(0);
    const intervalTime = 5500;
    const stepTime = 50;
    const progressStep = (stepTime / intervalTime) * 100;

    const progressTimer = setInterval(() => {
      setSlideProgress((prev) => {
        if (prev >= 100) {
          setActiveSlide((curr) => (curr + 1) % featuredList.length);
          return 0;
        }
        return prev + progressStep;
      });
    }, stepTime);

    return () => clearInterval(progressTimer);
  }, [featuredList.length, isCarouselPaused, activeSlide]);

  // "Continue sua história" items
  const continueItems = progresses
    .map((prog) => {
      const series = allSeries.find((s) => s.id === prog.series_id);
      const chapter = allChapters.find((c) => c.id === prog.chapter_id);
      return { prog, series, chapter };
    })
    .filter((item) => item.series && item.chapter && !item.prog.completed)
    .slice(0, 3);

  // Trending / Em alta
  const trendingSeries = [...allSeries]
    .sort((a, b) => b.readers_count - a.readers_count)
    .slice(0, 8);

  // Obras com lançamentos recentes e agrupamento de capítulos estilo Manga Livre
  const seriesWithRecentChapters = allSeries
    .map((s) => {
      const seriesChapters = allChapters
        .filter((c) => c.series_id === s.id && c.status === 'PUBLISHED')
        .sort((a, b) => b.number - a.number);
      const latestChapter = seriesChapters[0];
      return {
        series: s,
        chapters: seriesChapters.slice(0, 3),
        latestUpdate: latestChapter?.published_at || latestChapter?.created_at || s.updated_at,
      };
    })
    .filter((item) => item.chapters.length > 0)
    .sort((a, b) => new Date(b.latestUpdate).getTime() - new Date(a.latestUpdate).getTime());

  // Filtragem de lançamentos
  const filteredReleases = seriesWithRecentChapters.filter((item) => {
    if (releaseFilter !== 'ALL' && item.series.type !== releaseFilter) {
      return false;
    }
    if (selectedGenre && !item.series.genres.includes(selectedGenre)) {
      return false;
    }
    return true;
  });

  // Gêneros populares para navegação rápida
  const allGenres = Array.from(new Set(allSeries.flatMap((s) => s.genres))).slice(0, 8);

  const scrollSuggestions = (direction: 'left' | 'right') => {
    if (suggestionsScrollRef.current) {
      const offset = direction === 'left' ? -380 : 380;
      suggestionsScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const getOriginInfo = (type: string) => {
    switch (type) {
      case 'MANGA':
        return { label: 'Mangá', flag: '🇯🇵' };
      case 'MANHWA':
        return { label: 'Manhwa', flag: '🇰🇷' };
      case 'MANHUA':
        return { label: 'Manhua', flag: '🇨🇳' };
      case 'WEBTOON':
        return { label: 'Webtoon', flag: '🌐' };
      case 'GRAPHIC_NOVEL':
      default:
        return { label: 'Quadrinho / HQ', flag: '🇧🇷' };
    }
  };

  const formatRelativeTime = (dateStr: string) => {
    try {
      const diff = Date.now() - new Date(dateStr).getTime();
      const hours = Math.floor(diff / (1000 * 60 * 60));
      if (hours < 1) return 'Hoje há pouco';
      if (hours < 24) return `Há ${hours}h`;
      const days = Math.floor(hours / 24);
      if (days === 1) return 'Ontem';
      if (days < 7) return `Há ${days} dias`;
      return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    } catch {
      return 'Recente';
    }
  };

  const currentFeatured = featuredList[activeSlide] || featuredList[0];

  return (
    <div className="space-y-12 pb-16">
      {/* ========================================================
          1. CARROSSEL DE LANÇAMENTOS E DESTAQUES FOCADO EM POSTERS
             Com transições automáticas, pôster cinematográfico e visual Manga Livre
          ======================================================== */}
      {featuredList.length > 0 && currentFeatured && (
        <section 
          className="relative rounded-3xl overflow-hidden border border-[#E2E8F0] dark:border-white/10 shadow-2xl group bg-[#0D0F15] text-white"
          onMouseEnter={() => setIsCarouselPaused(true)}
          onMouseLeave={() => setIsCarouselPaused(false)}
        >
          {/* Ambient Backdrop Blurred Lighting */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <img
              src={currentFeatured.banner_url || currentFeatured.cover_url}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover filter blur-3xl opacity-20 scale-110 transition-all duration-1000"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F15] via-[#0D0F15]/90 to-[#0D0F15]/50" />
            <div className="absolute inset-0 bg-radial from-transparent via-[#0D0F15]/80 to-[#0D0F15]" />
          </div>

          {/* Main Slide Presentation (Cover Poster + Information) */}
          <div className="relative z-10 p-6 sm:p-8 lg:p-10 min-h-[460px] sm:min-h-[490px] flex flex-col justify-between">
            {/* Top Bar with Section Header and Next/Prev Controls */}
            <div className="flex items-center justify-between gap-4 pb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5500] animate-pulse" />
                <span className="text-[11px] font-bold tracking-[0.25em] text-[#FF5500] uppercase font-sans">
                  LANÇAMENTOS & DESTAQUES SÖGA
                </span>
              </div>

              {/* Slide Navigation Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setActiveSlide((curr) => (curr - 1 + featuredList.length) % featuredList.length);
                    setSlideProgress(0);
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#FF5500] text-white flex items-center justify-center backdrop-blur-md border border-white/10 transition-all cursor-pointer shadow-xs"
                  aria-label="Destaque anterior"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => {
                    setActiveSlide((curr) => (curr + 1) % featuredList.length);
                    setSlideProgress(0);
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#FF5500] text-white flex items-center justify-center backdrop-blur-md border border-white/10 transition-all cursor-pointer shadow-xs"
                  aria-label="Próximo destaque"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Poster Centric Presentation Layout */}
            <div className="flex flex-col md:flex-row items-center md:items-end gap-6 sm:gap-8 lg:gap-10 my-auto py-2">
              {/* Highlighted Cover Poster with 3D Depth & Glow */}
              <div 
                onClick={() => onSelectSeries(currentFeatured.id)}
                className="relative group/poster cursor-pointer shrink-0"
              >
                {/* Ambient glow behind poster */}
                <div className="absolute -inset-2 bg-[#FF5500]/30 rounded-2xl blur-xl group-hover/poster:bg-[#FF5500]/50 transition-all duration-500 opacity-75" />
                
                {/* The Vertical Cover Poster */}
                <div className="relative w-44 sm:w-52 lg:w-60 aspect-[3/4] rounded-2xl overflow-hidden border-2 border-white/20 shadow-[0_15px_35px_rgba(0,0,0,0.8)] group-hover/poster:scale-102 group-hover/poster:border-[#FF5500] transition-all duration-300">
                  <CachedImage
                    src={currentFeatured.cover_url}
                    alt={currentFeatured.title}
                    className="w-full h-full object-cover transform group-hover/poster:scale-105 transition-transform duration-500"
                  />
                  {/* Top Origin Tag */}
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/80 backdrop-blur-md border border-white/20 text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 shadow-md">
                    <span>{getOriginInfo(currentFeatured.type).flag}</span>
                    <span>{getOriginInfo(currentFeatured.type).label}</span>
                  </div>

                  {/* Rating Tag */}
                  <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/80 backdrop-blur-md border border-amber-400/40 text-amber-400 text-xs sm:text-sm font-bold flex items-center gap-1 shadow-md">
                    <Star size={14} fill="currentColor" />
                    <span>{currentFeatured.rating_avg.toFixed(1)}</span>
                  </div>

                  {/* Bottom Ribbon */}
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-between text-xs">
                    <span className="font-bold text-white text-xs uppercase tracking-wider bg-[#FF5500] px-2 py-0.5 rounded-md shadow-xs">
                      Destaque
                    </span>
                    <span className="text-neutral-200 text-xs font-mono font-medium">
                      {currentFeatured.status === 'ONGOING' ? 'Em Lançamento' : 'Completo'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Title & Metadata Details */}
              <div className="flex-1 min-w-0 space-y-4 text-center md:text-left">
                {/* Badges strip */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 text-xs sm:text-sm">
                  <span className="px-3 py-1 rounded-lg bg-[#FF5500]/20 text-[#FF5500] border border-[#FF5500]/40 font-bold uppercase tracking-wider text-xs">
                    ★ Escolha Editorial SÖGA
                  </span>
                  <span className="text-neutral-300 font-medium inline-flex items-center gap-1.5 text-xs sm:text-sm">
                    <Eye size={15} className="text-neutral-400" />
                    <span>{currentFeatured.views_total.toLocaleString('pt-BR')} leituras</span>
                  </span>
                  <span className="text-neutral-500">·</span>
                  <span className="text-neutral-300 font-medium text-xs">
                    {currentFeatured.author}
                  </span>
                </div>

                {/* Title */}
                <h1 
                  onClick={() => onSelectSeries(currentFeatured.id)}
                  className="font-serif text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight cursor-pointer hover:text-[#FF5500] transition-colors"
                >
                  {currentFeatured.title}
                </h1>

                {/* Genres */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-xs">
                  {currentFeatured.genres.map((g) => (
                    <span 
                      key={g} 
                      className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-neutral-300 hover:text-white hover:border-[#FF5500]/40 transition-colors"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                {/* Synopsis */}
                <p className="font-sans text-xs sm:text-sm text-neutral-300 line-clamp-2 sm:line-clamp-3 leading-relaxed max-w-2xl font-normal mx-auto md:mx-0">
                  {currentFeatured.description}
                </p>

                {/* Call to action buttons */}
                {(() => {
                  const chapters = allChapters
                    .filter((c) => c.series_id === currentFeatured.id)
                    .sort((a, b) => a.number - b.number);
                  const firstChapter = chapters[0];
                  const latestChapter = chapters[chapters.length - 1];

                  return (
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
                      {firstChapter && (
                        <button
                          onClick={() => onOpenReader(currentFeatured.id, firstChapter.id)}
                          className="px-6 py-3 rounded-xl bg-[#FF5500] hover:bg-[#FF6A1A] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-[0_0_20px_rgba(255,85,0,0.5)] transition-all hover:scale-102 cursor-pointer"
                        >
                          <Play size={16} fill="currentColor" />
                          <span>Ler Capítulo 1</span>
                        </button>
                      )}

                      {latestChapter && latestChapter.id !== firstChapter?.id && (
                        <button
                          onClick={() => onOpenReader(currentFeatured.id, latestChapter.id)}
                          className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs sm:text-sm flex items-center gap-2 backdrop-blur-md border border-white/10 transition-colors cursor-pointer"
                        >
                          <Clock size={15} className="text-amber-400" />
                          <span>Capítulo {latestChapter.number} (Recente)</span>
                        </button>
                      )}

                      <button
                        onClick={() => onSelectSeries(currentFeatured.id)}
                        className="px-4 py-3 rounded-xl bg-black/50 hover:bg-black/80 text-neutral-300 hover:text-white font-medium text-xs sm:text-sm flex items-center gap-1.5 backdrop-blur-md transition-colors cursor-pointer border border-white/15"
                      >
                        <BookOpen size={15} />
                        <span>Ver Obra</span>
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Bottom Posters Strip & Auto-Play Progress Bar */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Thumbnail Mini-Posters for direct slide jumping */}
              <div className="flex items-center gap-2.5 overflow-x-auto max-w-full pb-1 scrollbar-none">
                {featuredList.map((item, idx) => {
                  const isSelected = idx === activeSlide;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveSlide(idx);
                        setSlideProgress(0);
                      }}
                      className={`relative flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer shrink-0 ${
                        isSelected
                          ? 'bg-[#FF5500]/20 border-[#FF5500] text-white shadow-xs'
                          : 'bg-white/5 border-white/10 text-neutral-400 hover:text-white hover:border-white/20'
                      }`}
                    >
                      <CachedImage
                        src={item.cover_url}
                        alt=""
                        className="w-5 h-7 rounded object-cover shadow-2xs"
                      />
                      <span className="text-xs font-semibold max-w-[110px] sm:max-w-[130px] truncate">
                        {item.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Progress timer indicator */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-24 sm:w-32 h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#FF5500] transition-all duration-75"
                    style={{ width: `${slideProgress}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono text-neutral-400 flex items-center gap-1">
                  {isCarouselPaused ? (
                    <span className="text-amber-400 flex items-center gap-1">
                      <Pause size={11} /> Pausado
                    </span>
                  ) : (
                    <span>{activeSlide + 1} / {featuredList.length}</span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Widget de Conquistas & Marcas do Leitor (Specification 7.1) */}
      <HomeBadgesWidget 
        onOpenAuthModal={onOpenAuthModal}
        onNavigateProfile={onNavigateProfile}
      />

      {/* ========================================================
          2. BARRA DE GÊNEROS & CATEGORIAS RÁPIDAS (Estilo Manga Livre)
          ======================================================== */}
      {allGenres.length > 0 && (
        <section className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedGenre(null)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selectedGenre === null
                ? 'bg-[#FF5500] text-white shadow-xs font-bold'
                : 'bg-white dark:bg-[#121620] text-neutral-600 dark:text-neutral-300 border border-[#E2E8F0] dark:border-white/10 hover:border-[#FF5500]/50'
            }`}
          >
            Todos os Gêneros
          </button>
          {allGenres.map((genre) => {
            const isSelected = selectedGenre === genre;
            return (
              <button
                key={genre}
                onClick={() => setSelectedGenre(isSelected ? null : genre)}
                className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#FF5500] text-white font-bold shadow-xs'
                    : 'bg-white dark:bg-[#121620] text-neutral-600 dark:text-neutral-300 border border-[#E2E8F0] dark:border-white/10 hover:border-[#FF5500]/50 hover:text-[#FF5500]'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </section>
      )}

      {/* ========================================================
          3. CONTINUE SUA HISTÓRIA (Histórico Ativo de Leitura)
          ======================================================== */}
      {continueItems.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FF5500]/10 text-[#FF5500] flex items-center justify-center">
                <Clock size={18} />
              </div>
              <div>
                <h2 className="font-serif text-xl font-bold text-[#0F172A] dark:text-white">
                  Continue de onde você parou
                </h2>
                <p className="font-sans text-xs text-neutral-500 dark:text-neutral-400">
                  Histórico salvo localmente e sincronizado com seu perfil
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {continueItems.map(({ prog, series, chapter }) => {
              if (!series || !chapter) return null;
              return (
                <div
                  key={prog.id}
                  className="group relative flex gap-3.5 p-4 rounded-2xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#161B26] hover:border-[#FF5500]/50 transition-all cursor-pointer shadow-xs hover:shadow-md"
                  onClick={() => onOpenReader(series.id, chapter.id, prog.page)}
                >
                  <div className="w-20 h-28 flex-shrink-0 rounded-xl overflow-hidden shadow-xs">
                    <CachedImage
                      src={series.cover_url}
                      alt={series.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  <div className="flex flex-col justify-between flex-1 min-w-0">
                    <div>
                      <span className="text-xs font-bold text-[#FF5500] uppercase tracking-wider">
                        {series.type}
                      </span>
                      <h3 className="font-serif text-base font-bold text-[#0F172A] dark:text-white truncate group-hover:text-[#FF5500] transition-colors mt-0.5">
                        {series.title}
                      </h3>
                      <p className="font-sans text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 mt-1 font-medium">
                        Capítulo {chapter.number} · Pág. {prog.page}
                      </p>
                    </div>

                    <div className="space-y-1.5 mt-2">
                      <div className="w-full bg-neutral-100 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#FF5500] h-full rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(5, prog.percentage)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 font-sans">
                        <span>{prog.percentage}% lido</span>
                        <span className="font-bold text-[#FF5500] group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-0.5">
                          Continuar →
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ========================================================
          4. O QUE TEM DE NOVO / LANÇAMENTOS RECENTES (Estilo Manga Livre)
             Com botões diretos de capítulos clicáveis!
          ======================================================== */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FF5500]/10 text-[#FF5500] flex items-center justify-center">
              <BookOpen size={18} />
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
                <span>O que tem de novo</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#FF5500]/15 text-[#FF5500] uppercase tracking-wider">
                  Lançamentos
                </span>
              </h2>
              <p className="font-sans text-xs text-neutral-500 dark:text-neutral-400">
                Capítulos recém-publicados. Toque diretamente no capítulo para abrir o leitor.
              </p>
            </div>
          </div>

          {/* Filter Tabs by Format */}
          <div className="flex items-center gap-1.5 p-1 bg-neutral-100 dark:bg-white/5 rounded-xl border border-[#E2E8F0] dark:border-white/5 overflow-x-auto">
            {(
              [
                { id: 'ALL', label: 'Todos' },
                { id: 'MANGA', label: 'Mangás 🇯🇵' },
                { id: 'MANHWA', label: 'Manhwas 🇰🇷' },
                { id: 'MANHUA', label: 'Manhuas 🇨🇳' },
                { id: 'GRAPHIC_NOVEL', label: 'HQs 🇧🇷' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setReleaseFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  releaseFilter === tab.id
                    ? 'bg-white dark:bg-[#18202D] text-[#FF5500] shadow-2xs font-bold'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Releases Grid with Direct Chapter Links (Manga Livre Pattern) */}
        {filteredReleases.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-[#E2E8F0] dark:border-white/10 text-neutral-500 text-xs">
            Nenhum lançamento recente encontrado para este filtro.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredReleases.map(({ series, chapters, latestUpdate }) => {
              const origin = getOriginInfo(series.type);
              return (
                <div
                  key={series.id}
                  className="p-3.5 rounded-2xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#161B26] hover:border-[#FF5500]/50 transition-all flex gap-3.5 shadow-xs hover:shadow-md group"
                >
                  {/* Poster Thumbnail */}
                  <div
                    onClick={() => onSelectSeries(series.id)}
                    className="w-20 h-28 flex-shrink-0 rounded-xl overflow-hidden relative cursor-pointer shadow-xs"
                  >
                    <CachedImage
                      src={series.cover_url}
                      alt={series.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-xs text-xs font-bold text-white uppercase shadow-xs">
                      {origin.flag}
                    </div>
                  </div>

                  {/* Body & Direct Chapter Action Buttons */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-0.5">
                        <span className="font-semibold text-[#FF5500] uppercase text-xs tracking-wider">
                          {origin.label}
                        </span>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400 font-mono font-medium">
                          {formatRelativeTime(latestUpdate)}
                        </span>
                      </div>

                      <h3
                        onClick={() => onSelectSeries(series.id)}
                        className="font-serif text-base font-bold text-[#0F172A] dark:text-white truncate group-hover:text-[#FF5500] transition-colors cursor-pointer"
                        title={series.title}
                      >
                        {series.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 truncate mt-0.5">
                        {series.genres.slice(0, 3).join(' · ')}
                      </p>
                    </div>

                    {/* Quick Chapter Access Buttons (Manga Livre style!) */}
                    <div className="space-y-1.5 mt-2.5">
                      {chapters.map((chap, cIdx) => (
                        <button
                          key={chap.id}
                          onClick={() => onOpenReader(series.id, chap.id)}
                          className={`w-full px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${
                            cIdx === 0
                              ? 'bg-[#FF5500]/10 hover:bg-[#FF5500] text-[#FF5500] hover:text-white border border-[#FF5500]/25'
                              : 'bg-neutral-100 dark:bg-white/5 hover:bg-neutral-200 dark:hover:bg-white/10 text-neutral-800 dark:text-neutral-200'
                          }`}
                          title={`Ler Capítulo ${chap.number}: ${chap.title || ''}`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <span className="font-bold">Cap. {chap.number}</span>
                            {cIdx === 0 && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-[#FF5500] text-white rounded font-bold uppercase">
                                Novo
                              </span>
                            )}
                          </span>
                          <span className="text-xs opacity-80 font-mono font-medium">
                            {formatRelativeTime(chap.published_at || chap.created_at)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ========================================================
          5. DESTAQUES & SUGESTÕES EM ALTA (TOP PODIUM)
          ======================================================== */}
      {trendingSeries.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FF5500]/10 text-[#FF5500] flex items-center justify-center">
                <TrendingUp size={18} />
              </div>
              <div>
                <h2 className="font-serif text-xl font-bold text-[#0F172A] dark:text-white">
                  Destaques & Sugestões da Semana
                </h2>
                <p className="font-sans text-xs text-neutral-500 dark:text-neutral-400">
                  As histórias mais lidas e aclamadas pelos leitores da plataforma
                </p>
              </div>
            </div>

            {/* Carousel navigation buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => scrollSuggestions('left')}
                className="w-8 h-8 rounded-full border border-[#E2E8F0] dark:border-white/10 hover:border-[#FF5500] flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-[#FF5500] transition-colors cursor-pointer"
                aria-label="Rolar para esquerda"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => scrollSuggestions('right')}
                className="w-8 h-8 rounded-full border border-[#E2E8F0] dark:border-white/10 hover:border-[#FF5500] flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-[#FF5500] transition-colors cursor-pointer"
                aria-label="Rolar para direita"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Horizontal scrollable cards track */}
          <div
            ref={suggestionsScrollRef}
            className="flex gap-4 sm:gap-5 overflow-x-auto pb-4 pt-1 scroll-smooth snap-x scrollbar-none"
          >
            {trendingSeries.map((s, index) => {
              const origin = getOriginInfo(s.type);
              const seriesChapters = allChapters.filter((c) => c.series_id === s.id);
              const latestChap = seriesChapters[seriesChapters.length - 1];

              return (
                <div
                  key={s.id}
                  onClick={() => onSelectSeries(s.id)}
                  className="min-w-[170px] sm:min-w-[195px] max-w-[195px] snap-start group cursor-pointer space-y-2.5 select-none"
                >
                  {/* Poster with Rank Badge */}
                  <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-white/10 shadow-xs group-hover:shadow-lg transition-all glow-card">
                    <CachedImage
                      src={s.cover_url}
                      alt={s.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />

                    {/* Gradient scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                    {/* Rank Badge */}
                    <div
                      className={`absolute top-2.5 left-2.5 w-7 h-7 rounded-lg text-white font-mono text-xs font-bold flex items-center justify-center shadow-md backdrop-blur-xs ${
                        index === 0
                          ? 'bg-amber-500 border border-amber-300 text-black'
                          : index === 1
                          ? 'bg-slate-400 border border-slate-200 text-black'
                          : index === 2
                          ? 'bg-amber-700 border border-amber-600'
                          : 'bg-black/70 border border-white/20'
                      }`}
                    >
                      #{index + 1}
                    </div>

                    {/* Bottom Metadata inside poster */}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 space-y-1">
                      <div className="flex items-center justify-between text-xs text-white font-medium">
                        <span className="flex items-center gap-1 text-amber-400 font-bold">
                          <Star size={13} fill="currentColor" /> {s.rating_avg.toFixed(1)}
                        </span>
                        <span className="text-xs text-neutral-200 font-medium">{origin.flag} {origin.label}</span>
                      </div>
                      {latestChap && (
                        <p className="text-xs font-bold text-[#FF5500] truncate">
                          Cap. {latestChap.number} disponível
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Title and stats */}
                  <div>
                    <h3 className="font-serif text-base font-bold text-[#0F172A] dark:text-white line-clamp-1 group-hover:text-[#FF5500] transition-colors">
                      {s.title}
                    </h3>
                    <p className="font-sans text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 truncate mt-0.5">
                      {s.author}
                    </p>
                    <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mt-1.5 font-mono">
                      <span>{s.readers_count.toLocaleString('pt-BR')} leitores</span>
                      <span className="text-[#FF5500] font-semibold group-hover:underline">Ler →</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ========================================================
          6. GRADE DE RECOMENDAÇÕES COM EFEITO DE 'GLOW' AO PASSAR O MOUSE
             Hierarquia visual clara e inspirada nas melhores plataformas de mangás
          ======================================================== */}
      {dynamicRecommendations.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FF5500]/10 text-[#FF5500] flex items-center justify-center">
                <Award size={18} />
              </div>
              <div>
                <h2 className="font-serif text-xl font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
                  <span>Recomendações e Destaques da Galera</span>
                </h2>
                <p className="font-sans text-xs text-neutral-500 dark:text-neutral-400">
                  Seleção especial curada com as melhores obras, avaliações altas e enredos envolventes
                </p>
              </div>
            </div>

            <button
              onClick={onNavigateExplore}
              className="text-xs font-bold text-[#FF5500] hover:underline flex items-center gap-1 font-sans cursor-pointer"
            >
              Explorar Catálogo <ArrowRight size={14} />
            </button>
          </div>

          {/* Grid of Posters with Glow Effect */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
            {dynamicRecommendations.slice(0, 12).map((rec) => {
              const s = rec.series;
              const origin = getOriginInfo(s.type);
              const chapters = allChapters
                .filter((c) => c.series_id === s.id)
                .sort((a, b) => b.number - a.number);
              const latestChapter = chapters[0];
              const firstChapter = chapters[chapters.length - 1];

              return (
                <div
                  key={s.id}
                  onClick={() => onSelectSeries(s.id)}
                  className="group relative flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-[#161B26] border border-[#E2E8F0] dark:border-white/10 cursor-pointer glow-card shadow-xs select-none"
                >
                  {/* Poster Image Container */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900">
                    <CachedImage
                      src={s.cover_url}
                      alt={s.title}
                      className="w-full h-full object-cover group-hover:scale-106 transition-transform duration-500 ease-out"
                    />

                    {/* Gradient overlay for readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F15] via-transparent to-black/40 opacity-80 group-hover:opacity-90 transition-opacity" />

                    {/* Top Badges: Origin and Rating */}
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                      <span className="px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-xs text-xs font-bold text-white uppercase flex items-center gap-1 shadow-xs">
                        <span>{origin.flag}</span>
                        <span>{origin.label}</span>
                      </span>

                      <span className="px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-xs text-amber-400 text-xs font-bold flex items-center gap-0.5 shadow-xs">
                        <Star size={12} fill="currentColor" />
                        <span>{s.rating_avg.toFixed(1)}</span>
                      </span>
                    </div>

                    {/* Bottom Chapter Tag on Poster */}
                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                      {latestChapter ? (
                        <span className="px-2 py-0.5 rounded-md bg-[#FF5500] text-white text-xs font-bold shadow-xs">
                          Cap. {latestChapter.number}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-white/20 text-white text-xs font-medium">
                          Em breve
                        </span>
                      )}

                      <span className="text-xs text-neutral-200 font-mono font-medium">
                        {s.type === 'MANGA' ? 'RTL' : 'Vertical'}
                      </span>
                    </div>
                  </div>

                  {/* Body Content below Poster */}
                  <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <h3 
                        className="font-serif text-base font-bold text-[#0F172A] dark:text-white line-clamp-1 group-hover:text-[#FF5500] transition-colors"
                        title={s.title}
                      >
                        {s.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 truncate mt-0.5">
                        {s.genres.slice(0, 2).join(' · ')}
                      </p>
                    </div>

                    {/* Fast Read Action */}
                    <div className="pt-2 border-t border-neutral-100 dark:border-white/5 flex items-center justify-between text-xs">
                      <span className="text-neutral-500 dark:text-neutral-400 font-mono text-xs">
                        {s.readers_count.toLocaleString('pt-BR')} leitores
                      </span>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (firstChapter) {
                            onOpenReader(s.id, firstChapter.id);
                          } else {
                            onSelectSeries(s.id);
                          }
                        }}
                        className="text-[#FF5500] font-bold text-xs hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        Ler →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sync Footer Button */}
      <div className="flex items-center justify-center pt-6">
        <button
          onClick={handleManualSync}
          disabled={isSyncing}
          className="px-5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#161B26] text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/5 hover:border-[#FF5500]/50 flex items-center gap-2 transition-all cursor-pointer shadow-xs"
        >
          <RefreshCw size={14} className={isSyncing ? 'animate-spin text-[#FF5500]' : 'text-neutral-400'} />
          <span>{isSyncing ? 'Sincronizando com Supabase...' : 'Atualizar Catálogo do Supabase'}</span>
        </button>
      </div>
    </div>
  );
};
