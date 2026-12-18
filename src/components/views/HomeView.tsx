import React, { useEffect, useState } from 'react';
import { BookOpen, Compass, Sparkles, ArrowRight, Star, Eye } from 'lucide-react';
import { Series } from '../../types';
import { sogaStorage } from '../../services/storage';
import { useAuth } from '../../hooks/useAuth';
import { HomeBadgesWidget } from '../badges/HomeBadgesWidget';
import { AdSlot } from '../ui/AdSlot';

interface HomeViewProps {
  onSelectSeries: (seriesId: string) => void;
  onOpenReader: (seriesId: string, chapterId: string, initialPage?: number) => void;
  onNavigateExplore: () => void;
  onNavigateRecommendations: () => void;
  onNavigateProfile: () => void;
  onOpenAuthModal: (notice?: string) => void;
  adSenseReady?: boolean;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectSeries,
  onOpenReader,
  onNavigateExplore,
  onNavigateRecommendations,
  onNavigateProfile,
  onOpenAuthModal,
  adSenseReady = false,
}) => {
  const { user, isVisitor, canManageCatalog } = useAuth();
  const [seriesList, setSeriesList] = useState<Series[]>(() => sogaStorage.getSeries());
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const sync = () => setSeriesList(sogaStorage.getSeries());
    const unsub = sogaStorage.subscribe(sync);
    setSyncing(true);
    void sogaStorage.syncCatalogFromFirestore(canManageCatalog).finally(() => setSyncing(false));
    return () => unsub();
  }, [canManageCatalog]);

  const publishedSeries = seriesList.filter((s) => s.published || canManageCatalog);
  const recentProgress = !isVisitor && user
    ? sogaStorage.getReadingProgress(undefined, user.uid).slice(0, 4)
    : [];

  return (
    <div className="space-y-10 pb-16">
      {/* Editorial YOMI Hero */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 p-6 sm:p-8">
          <div className="lg:col-span-6 space-y-5">
            <p className="font-mono text-xs tracking-[0.22em] text-[var(--color-primary)] uppercase">
              LEIA · DESCUBRA · EXPLORE
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-balance">
              Sua biblioteca digital de quadrinhos e mangás em pt-BR.
            </h1>
            <p className="text-sm sm:text-base text-[var(--color-text-muted)] leading-relaxed max-w-xl">
              Explore o catálogo livremente como visitante ou entre com sua conta Google verificada para abrir capítulos, salvar notas por página e sincronizar sua leitura em qualquer dispositivo.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onNavigateExplore}
                className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Compass size={16} />
                Explorar Catálogo
              </button>
              {isVisitor ? (
                <button
                  type="button"
                  onClick={() => onOpenAuthModal()}
                  className="px-5 py-2.5 rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary)] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Entrar com Google</span>
                  <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateRecommendations}
                  className="px-5 py-2.5 rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary)] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles size={15} className="text-[var(--color-primary)]" />
                  <span>Afinidade para Você</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 flex items-center justify-center bg-[#100B18] rounded-xl border border-[var(--color-border)] p-3">
            <img
              src="/assets/brand/hero/yomi-hero.svg"
              alt="YOMI — Leia, Descubra, Explore"
              className="w-full h-auto max-h-[290px] object-contain"
            />
          </div>
        </div>
      </section>

      {/* Continue Reading (verified readers with real progress) */}
      {recentProgress.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <BookOpen size={20} className="text-[var(--color-primary)]" />
              Continuar Lendo
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentProgress.map((prog) => {
              const s = publishedSeries.find((item) => item.id === prog.series_id);
              if (!s) return null;
              const chap = sogaStorage.getChapterById(prog.chapter_id);
              return (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => onOpenReader(s.id, prog.chapter_id, prog.page)}
                  className="text-left rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] p-3.5 flex gap-3 transition-colors cursor-pointer group"
                >
                  {s.cover_url ? (
                    <img
                      src={s.cover_url}
                      alt={s.title}
                      className="w-14 h-20 object-cover rounded-lg shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-20 rounded-lg bg-[#7526C7]/30 flex items-center justify-center font-display font-bold text-sm shrink-0">
                      {s.title.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h3 className="font-display text-sm font-bold truncate group-hover:text-[var(--color-primary)]">
                      {s.title}
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Cap. {chap?.number ?? 1} · Pág. {prog.page}
                    </p>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[var(--color-primary)]"
                        style={{ width: `${prog.percentage}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Published Catalog Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold">Catálogo Publicado</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              {syncing
                ? 'Sincronizando obras com o Firestore...'
                : `${publishedSeries.length} obra(s) disponível(is) na YOMI`}
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateExplore}
            className="text-xs font-semibold text-[var(--color-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Ver tudo <ArrowRight size={14} />
          </button>
        </div>

        {publishedSeries.length === 0 ? (
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center space-y-3">
            <BookOpen size={32} className="mx-auto text-[var(--color-text-muted)]" />
            <h3 className="font-display text-lg font-bold">Nenhuma obra publicada ainda</h3>
            <p className="text-xs sm:text-sm text-[var(--color-text-muted)] max-w-md mx-auto leading-relaxed">
              O catálogo da YOMI está aguardando os primeiros lançamentos editoriais. Quando o proprietário ou editores publicarem obras e capítulos em PDF no painel, elas aparecerão aqui em tempo real.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {publishedSeries.slice(0, 10).map((series) => {
              const isHolo = series.rating_avg >= 4.5;
              return (
                <article
                  key={series.id}
                  onClick={() => onSelectSeries(series.id)}
                  className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/70 overflow-hidden transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[3/4] bg-[#100B18] overflow-hidden">
                    {series.cover_url ? (
                      <img
                        src={series.cover_url}
                        alt={series.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#21132F] to-[#7526C7]/40 flex items-center justify-center p-4 text-center font-display font-bold text-lg">
                        {series.title}
                      </div>
                    )}
                    {isHolo && (
                      <div
                        aria-hidden="true"
                        className="animate-holo-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0"
                      />
                    )}
                  </div>

                  <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-sm font-bold line-clamp-1 group-hover:text-[var(--color-primary)] transition-colors">
                        {series.title}
                      </h3>
                      <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                        {series.author} · {series.genres[0] || 'Geral'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 text-[11px] font-mono text-[var(--color-text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Star size={11} className="text-amber-400 fill-amber-400" />
                        {series.rating_avg ? series.rating_avg.toFixed(1) : '—'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye size={11} />
                        {series.chapters_count || 0} cap.
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <HomeBadgesWidget
        onOpenProfile={onNavigateProfile}
        onOpenAuthModal={() => onOpenAuthModal()}
      />

      <AdSlot adSenseReady={adSenseReady} />
    </div>
  );
};
