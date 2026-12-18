import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Compass, ArrowRight, Star, Eye } from 'lucide-react';
import { Series } from '../../types';
import { sogaStorage } from '../../services/storage';
import { useAuth } from '../../hooks/useAuth';
import { HomeBadgesWidget } from '../badges/HomeBadgesWidget';
import { AdSlot } from '../ui/AdSlot';

interface HomeViewProps {
  onSelectSeries: (seriesId: string) => void;
  onOpenReader: (seriesId: string, chapterId: string, initialPage?: number) => void;
  onNavigateExplore: () => void;
  onNavigateLibrary: () => void;
  onNavigateRecommendations: () => void;
  onNavigateProfile: () => void;
  onOpenAuthModal: (notice?: string) => void;
  adSenseReady?: boolean;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectSeries,
  onOpenReader,
  onNavigateExplore,
  onNavigateLibrary,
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

  const publishedSeries = useMemo(
    () => seriesList.filter((s) => s.published || canManageCatalog),
    [seriesList, canManageCatalog],
  );

  const recentProgress = !isVisitor && user
    ? sogaStorage.getReadingProgress(undefined, user.uid).slice(0, 4)
    : [];

  const latestUpdates = useMemo(
    () =>
      [...publishedSeries]
        .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''))
        .slice(0, 5),
    [publishedSeries],
  );

  const realGenres = useMemo(() => {
    const counts = new Map<string, number>();
    publishedSeries.forEach((s) =>
      s.genres?.forEach((g) => counts.set(g, (counts.get(g) || 0) + 1)),
    );
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [publishedSeries]);

  return (
    <div className="space-y-12 pb-16">
      {/* Official YOMI Institutional Hero Banner */}
      <section className="relative rounded-2xl border border-[var(--color-border)] overflow-hidden bg-[#100B18] min-h-[540px] sm:min-h-[500px] lg:h-[500px] flex items-end md:items-center">
        <picture className="absolute inset-0 w-full h-full">
          <source
            media="(max-width: 767px)"
            srcSet="/assets/brand/hero/yomi-hero-mobile.webp"
          />
          <img
            src="/assets/brand/hero/yomi-hero-desktop.webp"
            alt="Paisagem japonesa noturna com lua vermelha, torii, Monte Fuji, flores de cerejeira e livro aberto"
            className="w-full h-full object-cover object-center md:object-right"
          />
        </picture>

        {/* Measured contrast scrim strictly behind the text area */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#100B18]/95 via-[#100B18]/65 to-[#100B18]/20 md:bg-gradient-to-r md:from-[#100B18]/95 md:via-[#100B18]/72 md:to-transparent"
        />

        <div className="relative z-10 w-full md:w-[52%] lg:w-[46%] px-6 py-9 sm:px-10 sm:py-12 space-y-5">
          <div className="space-y-2.5">
            <h1 className="font-display text-5xl sm:text-6xl lg:text-[68px] font-semibold uppercase tracking-[0.08em] leading-[0.95] text-[#F5F0F2]">
              YOMI
            </h1>
            <div className="h-[2px] w-32 bg-gradient-to-r from-[#F12D70] via-[#F12D70] to-transparent" />
            <p className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.18em] text-[#C6B8CA]">
              LEIA <span className="text-[#F12D70] px-1">·</span> DESCUBRA{' '}
              <span className="text-[#F12D70] px-1">·</span> EXPLORE
            </p>
          </div>

          <p className="text-sm sm:text-base text-[#F5F0F2]/85 leading-relaxed max-w-md">
            Uma biblioteca para descobrir histórias, acompanhar capítulos e explorar novos universos.
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onNavigateExplore}
              className="px-6 py-3 rounded-xl bg-[#F12D70] hover:bg-[#D81B5E] text-white text-xs font-semibold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass size={15} />
              <span>Explorar Catálogo</span>
            </button>
            <button
              type="button"
              onClick={onNavigateLibrary}
              className="px-6 py-3 rounded-xl border border-[#F5F0F2]/25 hover:border-[#F12D70] bg-[#100B18]/60 text-[#F5F0F2] text-xs font-semibold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Minha Biblioteca</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* 3. Continue Reading (verified readers with real progress only) */}
      {recentProgress.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-wide flex items-center gap-2.5">
              <BookOpen size={20} className="text-[#F12D70]" />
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
                  className="text-left rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[#F12D70] p-3.5 flex gap-3 transition-colors cursor-pointer group"
                >
                  {s.cover_url ? (
                    <img
                      src={s.cover_url}
                      alt={s.title}
                      className="w-14 h-20 object-cover rounded-lg shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-20 rounded-lg bg-[#7526C7]/30 flex items-center justify-center font-display font-semibold text-sm shrink-0">
                      {s.title.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h3 className="text-sm font-semibold truncate group-hover:text-[#F12D70] transition-colors">
                      {s.title}
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
                      Cap. {chap?.number ?? 1} · Pág. {prog.page}
                    </p>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#F12D70]"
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

      {/* 4. Featured / Published Catalog Grid (real Firestore data only) */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4 border-b border-[var(--color-border)] pb-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-wide">
              Obras em Destaque
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] tabular-nums mt-0.5">
              {syncing
                ? 'Sincronizando obras com o catálogo...'
                : `${publishedSeries.length} obra(s) disponível(is) na YOMI`}
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateExplore}
            className="text-xs font-semibold text-[#F12D70] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            Ver tudo <ArrowRight size={14} />
          </button>
        </div>

        {publishedSeries.length === 0 ? (
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center space-y-3">
            <BookOpen size={30} className="mx-auto text-[var(--color-text-muted)]" />
            <h3 className="text-base font-semibold">Nenhuma obra publicada ainda</h3>
            <p className="text-xs sm:text-sm text-[var(--color-text-muted)] max-w-md mx-auto leading-relaxed">
              O catálogo da YOMI está aguardando os primeiros lançamentos editoriais. Quando o proprietário ou editores publicarem obras no painel, elas aparecerão aqui.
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
                  className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[#F12D70]/70 overflow-hidden transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[3/4] bg-[#100B18] overflow-hidden">
                    {series.cover_url ? (
                      <img
                        src={series.cover_url}
                        alt={series.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#21132F] to-[#7526C7]/35 flex items-center justify-center p-4 text-center font-display font-semibold text-lg">
                        {series.title}
                      </div>
                    )}
                    {isHolo && (
                      <div
                        aria-hidden="true"
                        className="animate-holo-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0"
                      />
                    )}
                  </div>

                  <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-semibold line-clamp-1 group-hover:text-[#F12D70] transition-colors">
                        {series.title}
                      </h3>
                      <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                        {series.author} · {series.genres[0] || 'Geral'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 text-[11px] tabular-nums text-[var(--color-text-muted)]">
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

      {/* 5. Latest Updates (only when real catalog has items) */}
      {latestUpdates.length > 0 && (
        <section className="space-y-4">
          <div className="border-b border-[var(--color-border)] pb-3">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-wide">
              Últimas Atualizações
            </h2>
          </div>
          <div className="divide-y divide-[var(--color-border)] border border-[var(--color-border)] rounded-2xl bg-[var(--color-surface)] overflow-hidden">
            {latestUpdates.map((series) => (
              <button
                key={series.id}
                type="button"
                onClick={() => onSelectSeries(series.id)}
                className="w-full px-4 py-3.5 flex items-center gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer group"
              >
                {series.cover_url ? (
                  <img
                    src={series.cover_url}
                    alt={series.title}
                    className="w-11 h-14 object-cover rounded-lg shrink-0"
                  />
                ) : (
                  <div className="w-11 h-14 rounded-lg bg-[#7526C7]/25 flex items-center justify-center font-display font-semibold text-sm shrink-0">
                    {series.title.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold truncate group-hover:text-[#F12D70] transition-colors">
                    {series.title}
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)] truncate tabular-nums">
                    {series.author} · {series.chapters_count || 0} cap. ·{' '}
                    {series.status === 'FINALIZADO'
                      ? 'Concluído'
                      : series.status === 'HIATO'
                        ? 'Hiato'
                        : 'Em andamento'}
                  </p>
                </div>
                <ArrowRight
                  size={15}
                  className="text-[var(--color-text-muted)] group-hover:text-[#F12D70] shrink-0 transition-colors"
                />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 6. Explore by Genre (only real genres in catalog) */}
      {realGenres.length > 0 && (
        <section className="space-y-4">
          <div className="border-b border-[var(--color-border)] pb-3">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-wide">
              Explorar por Gênero
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {realGenres.map(([genre, count]) => (
              <button
                key={genre}
                type="button"
                onClick={onNavigateExplore}
                className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[#F12D70] text-xs font-medium text-[#F5F0F2] transition-colors cursor-pointer"
              >
                {genre}
                <span className="ml-2 text-[var(--color-text-muted)] tabular-nums">
                  {count}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <HomeBadgesWidget
        onOpenProfile={onNavigateProfile}
        onOpenAuthModal={() => onOpenAuthModal()}
      />

      <AdSlot adSenseReady={adSenseReady} />
    </div>
  );
};
