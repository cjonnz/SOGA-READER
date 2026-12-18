import React, { useEffect, useState } from 'react';
import { BookMarked, Heart } from 'lucide-react';
import { Series } from '../../types';
import { sogaStorage } from '../../services/storage';
import { useAuth } from '../../hooks/useAuth';

interface LibraryViewProps {
  onSelectSeries: (seriesId: string) => void;
  onOpenAuthModal: (notice?: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  onSelectSeries,
  onOpenAuthModal,
}) => {
  const { isVisitor, canManageCatalog } = useAuth();
  const [seriesList, setSeriesList] = useState<Series[]>(() => sogaStorage.getSeries());
  const [favorites, setFavorites] = useState<string[]>(() => sogaStorage.getFavorites());
  const [statusMap, setStatusMap] = useState<Record<string, string>>(() =>
    sogaStorage.getLibraryStatusMap(),
  );
  const [activeTab, setActiveTab] = useState<'ALL' | 'FAVORITES' | 'LENDO' | 'CONCLUIDO'>('ALL');

  useEffect(() => {
    const sync = () => {
      setSeriesList(sogaStorage.getSeries());
      setFavorites(sogaStorage.getFavorites());
      setStatusMap(sogaStorage.getLibraryStatusMap());
    };
    const unsub = sogaStorage.subscribe(sync);
    void sogaStorage.syncCatalogFromFirestore(canManageCatalog);
    return () => unsub();
  }, [canManageCatalog]);

  if (isVisitor) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <BookMarked size={36} className="mx-auto text-[var(--color-primary)]" />
        <h2 className="font-display text-2xl font-bold">Biblioteca Pessoal YOMI</h2>
        <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">
          Entre com sua conta Google verificada para salvar suas obras favoritas e organizar seu progresso de leitura.
        </p>
        <button
          type="button"
          onClick={() => onOpenAuthModal('Entre com sua conta Google para acessar sua biblioteca.')}
          className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold cursor-pointer"
        >
          Entrar com Google
        </button>
      </div>
    );
  }

  const savedSeries = seriesList.filter((s) => favorites.includes(s.id) || Boolean(statusMap[s.id]));
  const filtered = savedSeries.filter((s) => {
    if (activeTab === 'FAVORITES') return favorites.includes(s.id);
    if (activeTab === 'LENDO') return statusMap[s.id] === 'LENDO';
    if (activeTab === 'CONCLUIDO') return statusMap[s.id] === 'CONCLUIDO';
    return true;
  });

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Minha Biblioteca</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Obras favoritadas e marcadas por você na YOMI
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] w-fit text-xs">
          {[
            { id: 'ALL', label: 'Todas' },
            { id: 'FAVORITES', label: 'Favoritas' },
            { id: 'LENDO', label: 'Lendo' },
            { id: 'CONCLUIDO', label: 'Concluídas' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-muted)] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-center text-xs text-[var(--color-text-muted)]">
          Nenhuma obra salva nesta aba ainda.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {filtered.map((s) => (
            <article
              key={s.id}
              onClick={() => onSelectSeries(s.id)}
              className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] overflow-hidden cursor-pointer"
            >
              <div className="relative aspect-[3/4] bg-[#100B18]">
                {s.cover_url ? (
                  <img src={s.cover_url} alt={s.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-3 text-center font-display font-bold text-sm">
                    {s.title}
                  </div>
                )}
                {favorites.includes(s.id) && (
                  <Heart
                    size={16}
                    className="absolute top-2.5 right-2.5 text-[var(--color-primary)] fill-[var(--color-primary)]"
                  />
                )}
              </div>
              <div className="p-3">
                <h3 className="font-display text-sm font-bold truncate group-hover:text-[var(--color-primary)]">
                  {s.title}
                </h3>
                <p className="text-[11px] text-[var(--color-text-muted)]">
                  {statusMap[s.id] || 'Favorita'}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
