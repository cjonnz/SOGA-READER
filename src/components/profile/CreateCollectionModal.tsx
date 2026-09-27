import React, { useState } from 'react';
import { X, Plus, Check, Library, Globe, Lock, Users } from 'lucide-react';
import { CollectionCoverType, CollectionSortMode, VisibilityLevel, Series } from '../../types';
import { sogaStorage } from '../../services/storage';

interface CreateCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  allSeries: Series[];
  onCreated: () => void;
}

export const CreateCollectionModal: React.FC<CreateCollectionModalProps> = ({
  isOpen,
  onClose,
  userId,
  allSeries,
  onCreated,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<VisibilityLevel>('PUBLIC');
  const [sortMode, setSortMode] = useState<CollectionSortMode>('MANUAL');
  const [selectedSeriesIds, setSelectedSeriesIds] = useState<string[]>([]);
  const [coverType, setCoverType] = useState<CollectionCoverType>('FIRST_SERIES');
  const [customCoverUrl, setCustomCoverUrl] = useState('');

  if (!isOpen) return null;

  const toggleSeries = (id: string) => {
    setSelectedSeriesIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    sogaStorage.createCollection(userId, {
      name: name.trim(),
      description: description.trim(),
      cover_type: coverType,
      cover_series_id: selectedSeriesIds[0] || undefined,
      cover_image_path: customCoverUrl.trim() || undefined,
      visibility,
      sort_mode: sortMode,
      initialSeriesIds: selectedSeriesIds,
    });

    onCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs font-sans">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100">
              Criar Nova Coleção
            </h2>
            <p className="text-xs text-neutral-500">
              Organize obras em listas personalizadas para sua biblioteca ou comunidade
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          {/* Collection Name */}
          <div>
            <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
              Nome da Coleção
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Obras com Protagonista Estrategista, Para Maratonar..."
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
              Descrição Curatorial
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explique o tema ou critério de seleção desta lista..."
              className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400 resize-none"
            />
          </div>

          {/* Visibility & Sort Mode */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Visibilidade
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as VisibilityLevel)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200"
              >
                <option value="PUBLIC">Pública (Todos podem ver)</option>
                <option value="FOLLOWERS">Apenas Seguidores</option>
                <option value="PRIVATE">Privada (Só você)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Ordenação Inicial
              </label>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as CollectionSortMode)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200"
              >
                <option value="MANUAL">Ordem Manual</option>
                <option value="RECENT">Mais Recentes Primeiro</option>
                <option value="OLDEST">Mais Antigos</option>
                <option value="ALPHA">Ordem Alfabética</option>
              </select>
            </div>
          </div>

          {/* Add Series to Collection */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-neutral-700 dark:text-neutral-300">
                Adicionar Obras do Acervo ({selectedSeriesIds.length} selecionadas)
              </label>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1.5 p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/20">
              {allSeries.map((s) => {
                const isSelected = selectedSeriesIds.includes(s.id);
                return (
                  <div
                    key={s.id}
                    onClick={() => toggleSeries(s.id)}
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-neutral-200/70 dark:bg-neutral-700/60 font-medium'
                        : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <img
                      src={s.cover_url}
                      alt={s.title}
                      className="w-8 h-11 rounded object-cover shadow-2xs"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="truncate block font-semibold text-neutral-900 dark:text-neutral-100">
                        {s.title}
                      </span>
                      <span className="text-[10px] text-neutral-500 truncate block">
                        {s.type} • {s.genres.slice(0, 2).join(', ')}
                      </span>
                    </div>
                    <div
                      className={`w-5 h-5 rounded flex items-center justify-center border ${
                        isSelected
                          ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-transparent'
                          : 'border-neutral-300 dark:border-neutral-600'
                      }`}
                    >
                      {isSelected && <Check size={12} />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-5 py-2 font-semibold rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              Salvar Coleção
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
