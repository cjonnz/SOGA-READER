import React, { useEffect, useState } from 'react';
import { Sparkles, BookOpen, ArrowRight } from 'lucide-react';
import { Series } from '../../types';
import { sogaStorage } from '../../services/storage';
import { recommendationEngine } from '../../services/recommendationEngine';
import { useAuth } from '../../hooks/useAuth';

interface RecommendationsViewProps {
  onSelectSeries: (seriesId: string) => void;
  onOpenReader: (seriesId: string, chapterId: string, initialPage?: number) => void;
}

export const RecommendationsView: React.FC<RecommendationsViewProps> = ({
  onSelectSeries,
  onOpenReader,
}) => {
  const { user, canManageCatalog } = useAuth();
  const [seriesList, setSeriesList] = useState<Series[]>(() => sogaStorage.getSeries());

  useEffect(() => {
    const sync = () => setSeriesList(sogaStorage.getSeries());
    const unsub = sogaStorage.subscribe(sync);
    void sogaStorage.syncCatalogFromFirestore(canManageCatalog);
    return () => unsub();
  }, [canManageCatalog]);

  const recs = recommendationEngine.getPersonalizedRecommendations(seriesList, user?.uid, 12);

  const handleOpenSeriesOrFirstChapter = async (seriesId: string) => {
    const chapters = await sogaStorage.syncSeriesChapters(seriesId, canManageCatalog);
    if (chapters.length > 0) {
      onOpenReader(seriesId, chapters[0].id, 1);
    } else {
      onSelectSeries(seriesId);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <Sparkles size={22} className="text-[var(--color-primary)]" />
          Afinidade YOMI
        </h1>
        <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">
          Sugestões calculadas a partir dos gêneros e obras reais que você lê no catálogo
        </p>
      </div>

      {recs.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-center space-y-2">
          <BookOpen size={30} className="mx-auto text-[var(--color-text-muted)]" />
          <p className="text-sm font-semibold">Sem novas recomendações no momento</p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Novas obras publicadas no catálogo aparecerão aqui conforme sua afinidade de leitura.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recs.map(({ series, reasons }) => (
            <div
              key={series.id}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex gap-4"
            >
              {series.cover_url ? (
                <img
                  src={series.cover_url}
                  alt={series.title}
                  onClick={() => onSelectSeries(series.id)}
                  className="w-20 h-28 object-cover rounded-xl shrink-0 cursor-pointer"
                />
              ) : (
                <div
                  onClick={() => onSelectSeries(series.id)}
                  className="w-20 h-28 rounded-xl bg-[#7526C7]/25 flex items-center justify-center font-display font-bold text-sm shrink-0 cursor-pointer"
                >
                  {series.title.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <h3
                    onClick={() => onSelectSeries(series.id)}
                    className="font-display text-base font-bold truncate hover:text-[var(--color-primary)] cursor-pointer"
                  >
                    {series.title}
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {reasons[0]}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleOpenSeriesOrFirstChapter(series.id)}
                    className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    Abrir <ArrowRight size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSeries(series.id)}
                    className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] text-xs font-medium cursor-pointer"
                  >
                    Detalhes
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
