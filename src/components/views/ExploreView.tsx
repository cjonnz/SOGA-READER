import React, { useState, useEffect } from 'react';
import { Search, Filter, SlidersHorizontal, BookOpen, History, X } from 'lucide-react';
import { Series, SeriesType } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaCover, SogaEmptyState } from '../ui/SogaBadge';
import { preloadPosters } from '../../services/imageCache';

const RECENT_SEARCHES_KEY = 'soga_recent_searches';

interface ExploreViewProps {
  onSelectSeries: (seriesId: string) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({ onSelectSeries }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedGenre, setSelectedGenre] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'POPULAR' | 'RATING' | 'RECENT' | 'ALPHA'>('POPULAR');

  useEffect(() => {
    const all = sogaStorage.getSeries();
    if (all.length > 0) {
      preloadPosters(all.map((s) => s.cover_url));
    }
  }, []);
  
  // Recent Searches state initialized from localStorage
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const saveSearchQuery = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 5); // Keep exactly last 5 queries
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch (err) {
        console.error('Error saving recent searches', err);
      }
      return updated;
    });
  };

  const removeRecentSearch = (e: React.MouseEvent, itemToRemove: string) => {
    e.stopPropagation();
    setRecentSearches((prev) => {
      const updated = prev.filter((item) => item !== itemToRemove);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch (err) {
        console.error('Error removing recent search', err);
      }
      return updated;
    });
  };

  const clearAllRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch (err) {
      console.error('Error clearing recent searches', err);
    }
  };

  // Debounced persistence when user types query
  useEffect(() => {
    if (!searchTerm.trim() || searchTerm.trim().length < 3) return;
    const timer = setTimeout(() => {
      saveSearchQuery(searchTerm);
    }, 1200);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const allSeries = sogaStorage.getSeries().filter((s) => s.publication_status === 'PUBLISHED');

  const types: { key: string; label: string }[] = [
    { key: 'ALL', label: 'Todos os Formatos' },
    { key: 'MANGA', label: 'Mangá' },
    { key: 'MANHWA', label: 'Manhwa' },
    { key: 'MANHUA', label: 'Manhua' },
    { key: 'WEBTOON', label: 'Webtoon' },
    { key: 'HQ', label: 'HQ' },
    { key: 'GRAPHIC_NOVEL', label: 'Graphic Novel' },
  ];

  // Dynamic genres with count computation
  const availableGenres = React.useMemo(() => {
    const genreMap = new Map<string, number>();
    allSeries.forEach((s) => {
      s.genres.forEach((g) => {
        genreMap.set(g, (genreMap.get(g) || 0) + 1);
      });
    });
    // Sort genres alphabetically
    const sorted = Array.from(genreMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    return [{ name: 'ALL', count: allSeries.length }, ...sorted.map(([name, count]) => ({ name, count }))];
  }, [allSeries]);

  // Filter & Search
  const filtered = allSeries
    .filter((s) => {
      if (selectedType !== 'ALL' && s.type !== selectedType) return false;
      if (selectedGenre !== 'ALL' && !s.genres.includes(selectedGenre)) return false;

      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase().trim();
        const titleMatch = s.title.toLowerCase().includes(query);
        const altMatch = s.alternative_titles?.some((alt) => alt.toLowerCase().includes(query));
        const authorMatch = s.author.toLowerCase().includes(query);
        const artistMatch = s.artist.toLowerCase().includes(query);
        const tagMatch = s.tags?.some((t) => t.toLowerCase().includes(query));
        return titleMatch || altMatch || authorMatch || artistMatch || tagMatch;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'POPULAR') return b.readers_count - a.readers_count;
      if (sortBy === 'RATING') return b.rating_avg - a.rating_avg;
      if (sortBy === 'ALPHA') return a.title.localeCompare(b.title);
      return new Date(b.publication_date).getTime() - new Date(a.publication_date).getTime();
    });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-neutral-900 dark:text-neutral-100">
          Descobrir Histórias
        </h1>
        <p className="font-sans text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
          Explore o catálogo editorial por formatos narrativos, gêneros e criadores.
        </p>
      </div>

      {/* Search & Sort Controls */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  saveSearchQuery(searchTerm);
                }
              }}
              placeholder="Pesquise por título, autor, artista ou palavras-chave..."
              className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 font-sans text-sm focus:outline-none focus:border-neutral-500"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-0.5"
                title="Limpar busca"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Ordenar obras por"
              className="px-3 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 text-xs sm:text-sm font-sans focus:outline-none"
            >
              <option value="POPULAR">Mais Lidos</option>
              <option value="RATING">Melhor Avaliados</option>
              <option value="RECENT">Mais Recentes</option>
              <option value="ALPHA">Ordem Alfabética (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Recent Searches Chips (persisting last 5 queries) */}
        {recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-sans">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mr-1">
              <History size={12} className="text-orange-500" />
              <span>Buscas Recentes:</span>
            </div>
            {recentSearches.map((term) => (
              <div
                key={term}
                onClick={() => {
                  setSearchTerm(term);
                  saveSearchQuery(term);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-all cursor-pointer group select-none border ${
                  searchTerm.toLowerCase() === term.toLowerCase()
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-xs'
                    : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700/90 text-neutral-800 dark:text-neutral-200 border-neutral-200/60 dark:border-neutral-700/60'
                }`}
              >
                <span>{term}</span>
                <button
                  type="button"
                  onClick={(e) => removeRecentSearch(e, term)}
                  className="opacity-50 hover:opacity-100 hover:text-red-500 p-0.5 rounded-full transition-opacity"
                  title={`Remover "${term}" do histórico`}
                >
                  <X size={10} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={clearAllRecentSearches}
              className="text-[11px] text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:underline ml-1"
            >
              Limpar tudo
            </button>
          </div>
        )}
      </div>

      {/* Format Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs font-sans">
        {types.map((t) => (
          <button
            key={t.key}
            onClick={() => setSelectedType(t.key)}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
              selectedType === t.key
                ? 'bg-[#FF5500] text-white font-semibold shadow-2xs'
                : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border border-[#E4E4E7] dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Categorias e Gêneros Selector */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 font-sans">
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-[#FF5500]" />
            <span className="font-semibold uppercase tracking-wider text-xs">Filtrar por Gênero:</span>
            {selectedGenre !== 'ALL' && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFF0EB] dark:bg-[#3D1400]/60 text-[#FF5500] font-bold text-xs">
                {selectedGenre}
              </span>
            )}
          </div>
          {selectedGenre !== 'ALL' && (
            <button
              onClick={() => setSelectedGenre('ALL')}
              className="text-xs text-neutral-600 dark:text-neutral-400 hover:text-[#FF5500] transition-colors flex items-center gap-1 cursor-pointer font-medium"
            >
              <span>Ver todos os gêneros</span>
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs font-sans no-scrollbar">
          {availableGenres.map((g) => {
            const isSelected = selectedGenre === g.name;
            const label = g.name === 'ALL' ? 'Todos os Gêneros' : g.name;

            return (
              <button
                key={g.name}
                onClick={() => setSelectedGenre(g.name)}
                className={`px-3 py-1.5 rounded-xl border transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer font-medium ${
                  isSelected
                    ? 'border-[#FF5500] bg-[#FF5500] text-white font-bold shadow-xs'
                    : 'border-[#E4E4E7] dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 dark:hover:border-neutral-600'
                }`}
              >
                <span>{label}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-mono font-semibold ${
                  isSelected 
                    ? 'bg-white/20 text-white' 
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                }`}>
                  {g.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Series Grid */}
      {filtered.length === 0 ? (
        <SogaEmptyState
          title="Nenhuma obra encontrada"
          description={
            allSeries.length === 0
              ? 'O catálogo editorial está sincronizado com o Supabase, mas nenhuma obra foi encontrada no banco de dados.'
              : 'Não encontramos resultados para os filtros selecionados. Tente ajustar os gêneros ou termos de busca.'
          }
          actionLabel={allSeries.length === 0 ? 'Atualizar Catálogo' : 'Limpar Todos os Filtros'}
          onAction={() => {
            if (allSeries.length === 0) {
              sogaStorage.syncWithSupabase();
            } else {
              setSearchTerm('');
              setSelectedType('ALL');
              setSelectedGenre('ALL');
            }
          }}
          icon={<BookOpen size={36} />}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 pt-2">
          {filtered.map((s) => (
            <div
              key={s.id}
              onClick={() => onSelectSeries(s.id)}
              className="group cursor-pointer space-y-2 select-none"
            >
              <SogaCover src={s.cover_url} alt={s.title} badge={s.type} />
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400 font-sans mb-1">
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300">{s.genres[0]}</span>
                  <span>{s.year}</span>
                </div>
                <h3 className="font-serif text-base font-bold text-neutral-900 dark:text-neutral-100 line-clamp-1 group-hover:text-[#FF5500] transition-colors">
                  {s.title}
                </h3>
                <p className="font-sans text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 truncate mt-0.5">
                  {s.author}
                </p>
                <div className="flex items-center justify-between text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1.5 font-sans pt-1.5 border-t border-neutral-200 dark:border-neutral-800">
                  <span className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    ★ {s.rating_avg.toFixed(1)}
                    {s.rating_count ? (
                      <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">({s.rating_count})</span>
                    ) : null}
                  </span>
                  <span className="font-medium">{s.chapters_count} cap.</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
