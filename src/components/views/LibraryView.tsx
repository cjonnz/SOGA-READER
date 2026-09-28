import React, { useState } from 'react';
import { BookmarkCheck, Heart, Clock, CheckCircle, BookMarked } from 'lucide-react';
import { LibraryStatus, Series } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaCover, SogaEmptyState } from '../ui/SogaBadge';

interface LibraryViewProps {
  onSelectSeries: (seriesId: string) => void;
  onNavigateExplore: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  onSelectSeries,
  onNavigateExplore,
}) => {
  const [activeTab, setActiveTab] = useState<'ALL' | LibraryStatus | 'FAVORITES'>('ALL');

  const libraryItems = sogaStorage.getLibrary();
  const allSeries = sogaStorage.getSeries();

  const enriched = libraryItems
    .map((item) => ({
      ...item,
      series: allSeries.find((s) => s.id === item.series_id),
    }))
    .filter((item) => item.series !== undefined) as {
      id: string;
      user_id: string;
      series_id: string;
      status: LibraryStatus;
      is_favorite: boolean;
      added_at: string;
      updated_at: string;
      series: Series;
    }[];

  const filtered = enriched.filter((item) => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'FAVORITES') return item.is_favorite;
    return item.status === activeTab;
  });

  const tabs: { key: 'ALL' | LibraryStatus | 'FAVORITES'; label: string; count: number }[] = [
    { key: 'ALL', label: 'Todos', count: enriched.length },
    { key: 'READING', label: 'Lendo', count: enriched.filter((i) => i.status === 'READING').length },
    { key: 'WANT_TO_READ', label: 'Quero ler', count: enriched.filter((i) => i.status === 'WANT_TO_READ').length },
    { key: 'COMPLETED', label: 'Concluídos', count: enriched.filter((i) => i.status === 'COMPLETED').length },
    { key: 'FAVORITES', label: 'Favoritos', count: enriched.filter((i) => i.is_favorite).length },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-neutral-900 dark:text-neutral-100">
          Minha Biblioteca
        </h1>
        <p className="font-sans text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
          Suas histórias salvas, progresso individual e acervo pessoal sincronizado.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs font-sans">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              activeTab === tab.key
                ? 'bg-[#FF5500] text-white font-semibold shadow-xs'
                : 'bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-[#E4E4E7] dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-mono ${
                activeTab === tab.key
                  ? 'bg-white/20 text-white'
                  : 'bg-neutral-100 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-semibold'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Items Grid */}
      {filtered.length === 0 ? (
        <SogaEmptyState
          title="Sua biblioteca ainda está vazia"
          description="Encontre uma história no catálogo e adicione à sua estante pessoal para acompanhar capítulos novos."
          actionLabel="Explorar Histórias"
          onAction={onNavigateExplore}
          icon={<BookMarked size={38} />}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6 pt-2">
          {filtered.map(({ series, status, is_favorite }) => (
            <div
              key={series.id}
              onClick={() => onSelectSeries(series.id)}
              className="group cursor-pointer space-y-2 select-none relative"
            >
              <SogaCover src={series.cover_url} alt={series.title} badge={series.type} />
              
              {is_favorite && (
                <div className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-rose-400 backdrop-blur-xs">
                  <Heart size={14} fill="currentColor" />
                </div>
              )}

              <div>
                <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 uppercase font-sans block">
                  {status === 'READING' ? 'Lendo' : status === 'COMPLETED' ? 'Concluído' : 'Quero Ler'}
                </span>
                <h3 className="font-serif text-base font-bold text-neutral-900 dark:text-neutral-100 line-clamp-1 group-hover:text-[#FF5500] transition-colors mt-0.5">
                  {series.title}
                </h3>
                <div className="flex items-center justify-between text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1 font-sans">
                  <span className="font-medium text-amber-600 dark:text-amber-400">★ {series.rating_avg.toFixed(1)}</span>
                  <span>{series.chapters_count} cap.</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
