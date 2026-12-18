import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List as ListIcon,
  Star,
  BookOpen,
  X,
} from 'lucide-react';
import { Series, SeriesStatus } from '../../types';
import { sogaStorage } from '../../services/storage';
import { useAuth } from '../../hooks/useAuth';
import { AdSlot } from '../ui/AdSlot';

interface ExploreViewProps {
  onSelectSeries: (seriesId: string) => void;
  adSenseReady?: boolean;
}

const RECENT_SEARCHES_KEY = 'yomi_recent_searches';

function getSeriesYear(series: Series): number | null {
  const source = series.created_at || series.updated_at;
  if (!source) return null;
  const parsed = new Date(source);
  const year = parsed.getFullYear();
  return Number.isFinite(year) && year >= 1900 && year <= 2100 ? year : null;
}

function getStatusLabel(status: SeriesStatus): string {
  if (status === 'FINALIZADO') return 'Concluído';
  if (status === 'HIATO') return 'Hiato';
  return 'Em andamento';
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'EM_LANCAMENTO', label: 'Em andamento' },
  { value: 'FINALIZADO', label: 'Concluído' },
  { value: 'HIATO', label: 'Hiato' },
];

export const ExploreView: React.FC<ExploreViewProps> = ({
  onSelectSeries,
  adSenseReady = false,
}) => {
  const { canManageCatalog } = useAuth();
  const [seriesList, setSeriesList] = useState<Series[]>(() => sogaStorage.getSeries());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedAuthor, setSelectedAuthor] = useState<string>('ALL');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'RECENT' | 'RATING' | 'VIEWS' | 'TITLE'>('RECENT');
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const sync = () => setSeriesList(sogaStorage.getSeries());
    const unsub = sogaStorage.subscribe(sync);
    void sogaStorage.syncCatalogFromFirestore(canManageCatalog);
    return () => unsub();
  }, [canManageCatalog]);

  const publishedList = useMemo(
    () => seriesList.filter((s) => s.published || canManageCatalog),
    [seriesList, canManageCatalog],
  );

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    publishedList.forEach((s) => s.genres?.forEach((g) => set.add(g)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [publishedList]);

  const availableAuthors = useMemo(() => {
    const set = new Set<string>();
    publishedList.forEach((s) => {
      if (s.author) set.add(s.author);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [publishedList]);

  const availableLanguages = useMemo(() => {
    const set = new Set<string>();
    publishedList.forEach((s) => {
      if (s.language) set.add(s.language);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [publishedList]);

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    publishedList.forEach((s) => {
      const year = getSeriesYear(s);
      if (year !== null) set.add(year);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [publishedList]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: publishedList.length,
      EM_LANCAMENTO: 0,
      FINALIZADO: 0,
      HIATO: 0,
    };
    publishedList.forEach((s) => {
      counts[s.status] = (counts[s.status] || 0) + 1;
    });
    return counts;
  }, [publishedList]);

  const handleSaveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((t) => t !== clean)].slice(0, 6);
    setRecentSearches(next);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedList
      .filter((s) => {
        if (q) {
          const match =
            s.title.toLowerCase().includes(q) ||
            s.author.toLowerCase().includes(q) ||
            s.synopsis.toLowerCase().includes(q) ||
            s.genres.some((g) => g.toLowerCase().includes(q));
          if (!match) return false;
        }
        if (selectedGenre !== 'ALL' && !s.genres.includes(selectedGenre)) return false;
        if (selectedStatus !== 'ALL' && s.status !== (selectedStatus as SeriesStatus)) return false;
        if (selectedYear !== 'ALL') {
          const year = getSeriesYear(s);
          if (year === null || String(year) !== selectedYear) return false;
        }
        if (selectedAuthor !== 'ALL' && s.author !== selectedAuthor) return false;
        if (selectedLanguage !== 'ALL' && s.language !== selectedLanguage) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'RATING') return (b.rating_avg || 0) - (a.rating_avg || 0);
        if (sortBy === 'VIEWS') return (b.views_count || 0) - (a.views_count || 0);
        if (sortBy === 'TITLE') return a.title.localeCompare(b.title);
        return b.updated_at.localeCompare(a.updated_at);
      });
  }, [
    publishedList,
    searchQuery,
    selectedGenre,
    selectedStatus,
    selectedYear,
    selectedAuthor,
    selectedLanguage,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedGenre('ALL');
    setSelectedStatus('ALL');
    setSelectedYear('ALL');
    setSelectedAuthor('ALL');
    setSelectedLanguage('ALL');
    setSortBy('RECENT');
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    selectedGenre !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    selectedYear !== 'ALL' ||
    selectedAuthor !== 'ALL' ||
    selectedLanguage !== 'ALL';

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold uppercase tracking-[0.08em] text-[#F5F0F2]">
            EXPLORAR
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">
            Filtre por gênero, status de publicação, ano, autor e idioma
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] w-fit">
          <button
            type="button"
            onClick={() => setViewMode('GRID')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'GRID'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-muted)] hover:text-white'
            }`}
          >
            <LayoutGrid size={14} /> Grade
          </button>
          <button
            type="button"
            onClick={() => setViewMode('LIST')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'LIST'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-muted)] hover:text-white'
            }`}
          >
            <ListIcon size={14} /> Lista
          </button>
        </div>
      </div>

      {/* Search & Advanced Filters */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-3 text-[var(--color-text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveRecentSearch(searchQuery);
            }}
            placeholder="Buscar por título, autor, gênero ou sinopse..."
            className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
          />
        </div>

        {recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
            <span>Buscas recentes:</span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setSearchQuery(term)}
                className="px-2.5 py-1 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] hover:border-[var(--color-primary)] text-[var(--color-text)] cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        )}

        {/* Publication Status Segmented Control */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-0.5">
          <span className="text-xs font-medium text-[var(--color-text-muted)] shrink-0">
            Status de publicação:
          </span>
          <div
            role="group"
            aria-label="Filtrar por status de publicação"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] w-fit"
          >
            {STATUS_OPTIONS.map((opt) => {
              const active = selectedStatus === opt.value;
              const count = statusCounts[opt.value] || 0;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedStatus(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--color-primary)] text-white font-semibold'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                  }`}
                >
                  {opt.label}
                  <span
                    className={`ml-1.5 font-mono text-[10px] tabular-nums ${
                      active ? 'text-white/85' : 'text-[var(--color-text-muted)]/80'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            aria-label="Filtrar por gênero"
            value={selectedGenre}
            onChange={(e) => setSelectedGenre(e.target.value)}
            className="text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
          >
            <option value="ALL">Todos os Gêneros</option>
            {availableGenres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por ano"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] tabular-nums"
          >
            <option value="ALL">Todos os Anos</option>
            {availableYears.map((year) => (
              <option key={year} value={String(year)}>
                {year}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por autor"
            value={selectedAuthor}
            onChange={(e) => setSelectedAuthor(e.target.value)}
            className="text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
          >
            <option value="ALL">Todos os Autores</option>
            {availableAuthors.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por idioma"
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
          >
            <option value="ALL">Todos os Idiomas</option>
            {availableLanguages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <select
            aria-label="Ordenar por"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]"
          >
            <option value="RECENT">Mais Recentes</option>
            <option value="RATING">Melhor Avaliados</option>
            <option value="VIEWS">Mais Lidos</option>
            <option value="TITLE">Ordem Alfabética</option>
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <SlidersHorizontal size={13} />
            {filtered.length} resultado(s) encontrado(s)
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[var(--color-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <X size={13} /> Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center space-y-2">
          <BookOpen size={30} className="mx-auto text-[var(--color-text-muted)]" />
          <h3 className="font-display text-base font-bold">Nenhuma obra encontrada</h3>
          <p className="text-xs text-[var(--color-text-muted)]">
            {publishedList.length === 0
              ? 'O catálogo publicado ainda não possui títulos cadastrados.'
              : 'Ajuste os filtros ou a busca para visualizar mais resultados.'}
          </p>
        </div>
      ) : viewMode === 'GRID' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {filtered.map((s) => (
            <article
              key={s.id}
              onClick={() => onSelectSeries(s.id)}
              className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/70 overflow-hidden transition-all cursor-pointer flex flex-col"
            >
              <div className="aspect-[3/4] bg-[#100B18] overflow-hidden">
                {s.cover_url ? (
                  <img
                    src={s.cover_url}
                    alt={s.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-3 text-center font-display font-bold text-sm">
                    {s.title}
                  </div>
                )}
              </div>
              <div className="p-3 space-y-1">
                <h3 className="font-display text-sm font-bold truncate group-hover:text-[var(--color-primary)]">
                  {s.title}
                </h3>
                <p className="text-[11px] text-[var(--color-text-muted)] truncate tabular-nums">
                  {s.author} · {getStatusLabel(s.status)}
                  {getSeriesYear(s) !== null ? ` · ${getSeriesYear(s)}` : ''}
                </p>
                <div className="flex items-center justify-between pt-1 text-[11px] font-mono tabular-nums text-[var(--color-text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Star size={11} className="text-amber-400 fill-amber-400" />
                    {s.rating_avg ? s.rating_avg.toFixed(1) : '—'}
                  </span>
                  <span>{s.chapters_count || 0} cap.</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <article
              key={s.id}
              onClick={() => onSelectSeries(s.id)}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/70 p-4 flex gap-4 cursor-pointer transition-colors group"
            >
              {s.cover_url ? (
                <img
                  src={s.cover_url}
                  alt={s.title}
                  className="w-16 h-24 object-cover rounded-lg shrink-0"
                />
              ) : (
                <div className="w-16 h-24 rounded-lg bg-[#7526C7]/25 flex items-center justify-center font-display font-bold text-sm shrink-0">
                  {s.title.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold truncate group-hover:text-[var(--color-primary)]">
                    {s.title}
                  </h3>
                  <span className="text-xs font-mono text-amber-400 shrink-0">
                    ★ {s.rating_avg ? s.rating_avg.toFixed(1) : '—'}
                  </span>
                </div>
                <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
                  {s.author} · {getStatusLabel(s.status)}
                  {getSeriesYear(s) !== null ? ` · ${getSeriesYear(s)}` : ''} · {s.language} ·{' '}
                  {s.genres.join(', ') || 'Sem gênero'}
                </p>
                <p className="text-xs text-[var(--color-text-muted)] line-clamp-2 leading-relaxed">
                  {s.synopsis}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <AdSlot adSenseReady={adSenseReady} />
    </div>
  );
};
