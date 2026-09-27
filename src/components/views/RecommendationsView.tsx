import React, { useState, useEffect } from 'react';
import { 
  Star, 
  Bookmark, 
  BookOpen, 
  ArrowRight, 
  RefreshCw, 
  Award, 
  Compass,
  Heart,
  TrendingUp,
  Tag
} from 'lucide-react';
import { RecommendationEngine } from '../../services/recommendationEngine';
import { RecommendationScore, UserTasteProfile, Series } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaButton } from '../ui/SogaButton';
import { SogaBadge, SogaEmptyState } from '../ui/SogaBadge';

interface RecommendationsViewProps {
  onSelectSeries: (seriesId: string) => void;
  onReadChapter: (seriesId: string, chapterId: string) => void;
}

export const RecommendationsView: React.FC<RecommendationsViewProps> = ({
  onSelectSeries,
  onReadChapter,
}) => {
  const [recommendations, setRecommendations] = useState<RecommendationScore[]>([]);
  const [profile, setProfile] = useState<UserTasteProfile>(RecommendationEngine.getUserTasteProfile());
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'GENRE' | 'RATING' | 'POPULAR'>('ALL');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [librarySeriesIds, setLibrarySeriesIds] = useState<string[]>(
    sogaStorage.getLibrary().map((item) => item.series_id)
  );

  const loadRecommendations = () => {
    const recs = RecommendationEngine.getRecommendations(12);
    setRecommendations(recs);
    setProfile(RecommendationEngine.getUserTasteProfile());
    setLibrarySeriesIds(sogaStorage.getLibrary().map((item) => item.series_id));
  };

  useEffect(() => {
    loadRecommendations();
    const unsub = sogaStorage.subscribe(loadRecommendations);
    return () => {
      unsub();
    };
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      loadRecommendations();
      setIsRefreshing(false);
    }, 400);
  };

  const handleToggleLibrary = (e: React.MouseEvent, series: Series) => {
    e.stopPropagation();
    sogaStorage.toggleLibrary(series.id);
    setLibrarySeriesIds(sogaStorage.getLibrary().map((item) => item.series_id));
  };

  const filteredRecs = recommendations.filter((rec) => {
    if (activeFilter === 'GENRE') {
      return rec.matchReasons.some((r) => r.toLowerCase().includes('gênero') || r.toLowerCase().includes('combina'));
    }
    if (activeFilter === 'RATING') {
      return (rec.series.rating_avg || rec.series.score || 0) >= 4.8;
    }
    if (activeFilter === 'POPULAR') {
      return (rec.series.readers_count || rec.series.views_total || 0) > 500;
    }
    return true;
  });

  return (
    <div className="space-y-8 font-sans max-w-7xl mx-auto px-4 sm:px-6 py-6 text-neutral-900 dark:text-neutral-100">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-gradient-to-br from-[#0B0E14] via-[#121620] to-[#0B0E14] text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF5500]/20 text-[#FF5500] border border-[#FF5500]/40 text-xs font-semibold">
            <Award size={13} />
            <span>Curadoria Editorial & Destaques da Comunidade</span>
          </div>

          <h1 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight">
            Destaques & Recomendações
          </h1>

          <p className="text-sm text-neutral-300 leading-relaxed">
            Seleção com base nas obras mais curtidas pela comunidade SÖGA, gêneros em destaque e histórico editorial dos nossos leitores.
          </p>

          <div className="pt-2 flex items-center gap-3">
            <button
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-white text-neutral-900 hover:bg-neutral-100 text-xs font-semibold transition-colors"
            >
              <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
              Recalcular Afinidades
            </button>
            <span className="text-xs text-neutral-400">
              {recommendations.length} obras selecionadas para seu perfil
            </span>
          </div>
        </div>

        {/* Subtle decorative background pattern */}
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none translate-x-12 translate-y-12">
          <Compass size={320} />
        </div>
      </div>

      {/* User Taste Profile Card */}
      <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <h3 className="font-serif font-semibold text-base text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Award size={18} className="text-amber-500" />
              Seu Mapa de Afinidade Literária
            </h3>
            <p className="text-xs text-neutral-500">
              Baseado em {profile.totalReadCount} capítulos concluídos e {profile.completedSeriesCount} obras exploradas.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-neutral-500">
            <span>Formatos favoritos:</span>
            {(profile.preferredFormats || []).map((fmt: string) => (
              <span key={fmt} className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-semibold text-neutral-700 dark:text-neutral-300">
                {fmt}
              </span>
            ))}
          </div>
        </div>

        {/* Genre Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {profile.topGenres.map((g) => {
            const pct = g.percentage !== undefined ? g.percentage : g.weight;
            return (
              <div
                key={g.genre}
                className="p-3 rounded-lg border border-neutral-100 dark:border-neutral-800/80 bg-neutral-50 dark:bg-neutral-950/40 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">{g.genre}</span>
                  <span className="font-mono text-[11px] text-neutral-500 font-bold">{pct}%</span>
                </div>
                <div className="w-full bg-neutral-200 dark:bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[10px] text-neutral-400">
                  {g.count} leituras registradas
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setActiveFilter('ALL')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeFilter === 'ALL'
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Todas as Recomendações
          </button>
          <button
            onClick={() => setActiveFilter('GENRE')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeFilter === 'GENRE'
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Foco em Meus Gêneros
          </button>
          <button
            onClick={() => setActiveFilter('RATING')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeFilter === 'RATING'
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Mais Bem Avaliadas (★ 4.8+)
          </button>
          <button
            onClick={() => setActiveFilter('POPULAR')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeFilter === 'POPULAR'
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Tendências da Comunidade
          </button>
        </div>

        <span className="text-xs text-neutral-400">
          Mostrando {filteredRecs.length} resultados
        </span>
      </div>

      {/* Recommendations Cards Grid */}
      {filteredRecs.length === 0 ? (
        <SogaEmptyState
          title="Nenhuma recomendação disponível"
          description="Assim que novas obras forem adicionadas ao acervo, sugestões editoriais de leitura aparecerão aqui."
          icon={<Award size={36} className="text-[#FF5500]" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRecs.map((item) => {
            const s = item.series;
            const isInLibrary = librarySeriesIds.includes(s.id);
            const firstChapterId = sogaStorage.getChaptersBySeries(s.id)[0]?.id || `chap-${s.id.replace('soga-', '')}-001`;

            return (
              <div
                key={s.id}
                onClick={() => onSelectSeries(s.id)}
                className="group rounded-xl border border-[#E4E4E7] dark:border-neutral-800 bg-white dark:bg-[#18181F] overflow-hidden hover:border-[#FF5500]/50 dark:hover:border-neutral-700 transition-all flex flex-col cursor-pointer shadow-xs glow-card"
              >
                {/* Card Header with Affinity Meter */}
                <div className="p-3 border-b border-neutral-100 dark:border-neutral-800/80 bg-[#FFF7F2] dark:bg-[#240C00]/30 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 font-mono font-bold text-[#FF5500]">
                      <Award size={13} />
                      <span>{item.score}% AFINIDADE</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-neutral-500 font-mono text-[11px]">
                    <Star size={12} className="fill-[#FF5500] text-[#FF5500]" />
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                      {(s.rating_avg || s.score || 5.0).toFixed(1)}
                    </span>
                    <span>({(s.readers_count || s.views_total || 0).toLocaleString()})</span>
                  </div>
                </div>

                {/* Main Info */}
                <div className="p-4 flex gap-4 flex-1">
                  {/* Cover Image */}
                  <div className="relative w-24 h-34 rounded-lg overflow-hidden shrink-0 shadow-xs">
                    <img
                      src={s.cover_url}
                      alt={s.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-white font-mono text-[9px] font-bold">
                      {s.type}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif font-semibold text-sm sm:text-base text-[#121217] dark:text-neutral-100 group-hover:text-[#FF5500] transition-colors line-clamp-1">
                        {s.title}
                      </h3>
                      <span className="text-[11px] text-neutral-400 block mt-0.5">
                        Por {s.author}
                      </span>

                      {/* Genres */}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {s.genres.slice(0, 3).map((g) => (
                          <span
                            key={g}
                            className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-[10px]"
                          >
                            {g}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-2 leading-relaxed">
                        {s.synopsis}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Match Reasons Tags */}
                <div className="px-4 py-2 bg-[#F8F9FA] dark:bg-neutral-950/40 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-wrap gap-1.5">
                  {item.matchReasons.map((reason, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-600 dark:text-neutral-300 px-2 py-0.5 rounded-full bg-white dark:bg-neutral-800 border border-[#E4E4E7] dark:border-neutral-700/60"
                    >
                      <Tag size={10} className="text-[#FF5500]" />
                      {reason}
                    </span>
                  ))}
                </div>

                {/* Action Toolbar */}
                <div className="p-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleToggleLibrary(e, s)}
                    className={`p-2 rounded-lg text-xs font-medium border transition-colors ${
                      isInLibrary
                        ? 'bg-[#FFF0EB] dark:bg-[#3D1400]/40 border-[#FF5500]/30 text-[#FF5500]'
                        : 'border-[#E4E4E7] dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                    title={isInLibrary ? 'Na sua biblioteca' : 'Adicionar à biblioteca'}
                  >
                    <Bookmark size={14} className={isInLibrary ? 'fill-[#FF5500] text-[#FF5500]' : ''} />
                  </button>

                  <div className="flex items-center gap-1.5 flex-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReadChapter(s.id, firstChapterId);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF5500] hover:bg-[#E64D00] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      <BookOpen size={13} />
                      <span>Iniciar Leitura</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
