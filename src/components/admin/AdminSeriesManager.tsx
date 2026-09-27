import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Eye, 
  EyeOff, 
  Archive, 
  Edit3, 
  BookOpen, 
  Check, 
  Layers,
  ArrowUpDown
} from 'lucide-react';
import { 
  Series, 
  SeriesType, 
  SeriesStatus, 
  PublicationStatus, 
  AgeRating, 
  ReadingDirection, 
  ReaderMode 
} from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaButton } from '../ui/SogaButton';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaModal } from '../ui/SogaModal';

export const AdminSeriesManager: React.FC<{
  onSelectSeriesForChapters: (seriesId: string) => void;
}> = ({ onSelectSeriesForChapters }) => {
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingSeries, setEditingSeries] = useState<Series | null>(null);

  // Form states
  const [formData, setFormData] = useState<Partial<Series>>({
    title: '',
    alternative_titles: [],
    description: '',
    cover_url: '',
    type: 'MANHWA',
    genres: ['Ação', 'Fantasia'],
    tags: ['Original'],
    author: '',
    artist: '',
    status: 'ONGOING',
    publication_status: 'PUBLISHED',
    age_rating: '14+',
    reading_direction: 'VERTICAL',
    reader_mode: 'WEBTOON',
    year: 2024,
    publication_date: new Date().toISOString().split('T')[0],
  });

  const [altTitlesStr, setAltTitlesStr] = useState('');
  const [genresStr, setGenresStr] = useState('Ação, Fantasia');
  const [tagsStr, setTagsStr] = useState('Destaque, Lançamento');

  const allSeries = sogaStorage.getSeries();

  const filteredSeries = allSeries.filter((s) => {
    if (filterStatus !== 'ALL' && s.publication_status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        s.alternative_titles?.some((a) => a.toLowerCase().includes(q)) ||
        s.author.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openCreateModal = () => {
    setEditingSeries(null);
    setFormData({
      title: '',
      alternative_titles: [],
      description: '',
      cover_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=700&q=80',
      type: 'MANGA',
      genres: ['Ação', 'Aventura'],
      tags: ['SÖGA'],
      author: '',
      artist: '',
      status: 'ONGOING',
      publication_status: 'PUBLISHED',
      age_rating: '14+',
      reading_direction: 'RTL',
      reader_mode: 'PAGE',
      year: 2024,
      publication_date: new Date().toISOString().split('T')[0],
    });
    setAltTitlesStr('');
    setGenresStr('Ação, Aventura');
    setTagsStr('SÖGA');
    setIsModalOpen(true);
  };

  const openEditModal = (series: Series) => {
    setEditingSeries(series);
    setFormData(series);
    setAltTitlesStr(series.alternative_titles?.join(', ') || '');
    setGenresStr(series.genres?.join(', ') || '');
    setTagsStr(series.tags?.join(', ') || '');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title?.trim()) return;

    const newSeries: Series = {
      id: editingSeries ? editingSeries.id : `soga-${formData.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`,
      title: formData.title.trim(),
      alternative_titles: altTitlesStr.split(',').map((t) => t.trim()).filter(Boolean),
      description: formData.description || '',
      cover_url: formData.cover_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=700&q=80',
      type: formData.type as SeriesType,
      genres: genresStr.split(',').map((g) => g.trim()).filter(Boolean),
      tags: tagsStr.split(',').map((t) => t.trim()).filter(Boolean),
      author: formData.author || 'Autor SÖGA',
      artist: formData.artist || 'Artista SÖGA',
      status: formData.status as SeriesStatus,
      publication_status: formData.publication_status as PublicationStatus,
      age_rating: formData.age_rating as AgeRating,
      reading_direction: formData.reading_direction as ReadingDirection,
      reader_mode: formData.reader_mode as ReaderMode,
      year: Number(formData.year) || 2024,
      publication_date: formData.publication_date || new Date().toISOString().split('T')[0],
      created_at: editingSeries ? editingSeries.created_at : new Date().toISOString(),
      updated_at: new Date().toISOString(),
      rating_avg: editingSeries ? editingSeries.rating_avg : 5.0,
      rating_count: editingSeries ? editingSeries.rating_count : 1,
      readers_count: editingSeries ? editingSeries.readers_count : 0,
      active_readers_count: editingSeries ? editingSeries.active_readers_count : 0,
      want_to_read_count: editingSeries ? editingSeries.want_to_read_count : 0,
      completed_count: editingSeries ? editingSeries.completed_count : 0,
      views_total: editingSeries ? editingSeries.views_total : 0,
      chapters_count: editingSeries ? editingSeries.chapters_count : 0,
    };

    sogaStorage.saveSeries(newSeries);
    setIsModalOpen(false);
  };

  const toggleVisibility = (series: Series) => {
    const nextStatus = series.publication_status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED';
    sogaStorage.setSeriesPublicationStatus(series.id, nextStatus);
  };

  return (
    <div className="space-y-6 font-sans text-xs sm:text-sm">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            Gerenciamento de Obras
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Cadastre, edite metadados, controle publicação e gerencie o catálogo editorial.
          </p>
        </div>

        <SogaButton
          onClick={openCreateModal}
          variant="primary"
          size="sm"
          icon={<Plus size={15} />}
        >
          Nova Obra
        </SogaButton>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por título, autor, artista ou título alternativo..."
            className="w-full pl-9 pr-4 py-2 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { key: 'ALL', label: 'Todas' },
            { key: 'PUBLISHED', label: 'Publicadas' },
            { key: 'DRAFT', label: 'Rascunho' },
            { key: 'HIDDEN', label: 'Ocultas' },
            { key: 'ARCHIVED', label: 'Arquivadas' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilterStatus(f.key)}
              className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                filterStatus === f.key
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-semibold'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Series High-Density Table (Section 2) */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden bg-white dark:bg-neutral-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Capa & Título</th>
                <th className="py-3 px-3">Tipo</th>
                <th className="py-3 px-3">Autor / Artista</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Capítulos</th>
                <th className="py-3 px-3">Leitores</th>
                <th className="py-3 px-3">Avaliação</th>
                <th className="py-3 px-3">Publicação</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filteredSeries.map((s) => (
                <tr key={s.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={s.cover_url}
                        alt={s.title}
                        className="w-10 h-14 rounded object-cover shadow-2xs flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <strong className="font-serif text-sm text-neutral-900 dark:text-neutral-100 block truncate max-w-xs">
                          {s.title}
                        </strong>
                        <span className="text-[10px] text-neutral-400 font-sans block truncate">
                          {s.year} • {s.age_rating}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <SogaBadge variant="outline" size="xs">
                      {s.type}
                    </SogaBadge>
                  </td>

                  <td className="py-3 px-3 text-neutral-600 dark:text-neutral-400">
                    <span className="block font-medium text-neutral-800 dark:text-neutral-200">{s.author}</span>
                    <span className="text-[10px] text-neutral-400">{s.artist}</span>
                  </td>

                  <td className="py-3 px-3">
                    <span className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                      {s.status === 'ONGOING' ? 'Em Lançamento' : 'Concluído'}
                    </span>
                  </td>

                  <td className="py-3 px-3">
                    <button
                      onClick={() => onSelectSeriesForChapters(s.id)}
                      className="font-bold text-neutral-900 dark:text-neutral-100 hover:underline flex items-center gap-1"
                      title="Ver capítulos"
                    >
                      <span>{s.chapters_count}</span>
                      <Layers size={11} className="text-neutral-400" />
                    </button>
                  </td>

                  <td className="py-3 px-3 text-neutral-600 dark:text-neutral-400">
                    {s.readers_count.toLocaleString('pt-BR')}
                  </td>

                  <td className="py-3 px-3">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                      ★ {s.rating_avg.toFixed(1)}
                    </span>
                  </td>

                  <td className="py-3 px-3">
                    <SogaBadge
                      variant={
                        s.publication_status === 'PUBLISHED'
                          ? 'success'
                          : s.publication_status === 'HIDDEN'
                          ? 'warning'
                          : s.publication_status === 'DRAFT'
                          ? 'outline'
                          : 'subtle'
                      }
                      size="xs"
                    >
                      {s.publication_status}
                    </SogaBadge>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(s)}
                        className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                        title="Editar metadados"
                      >
                        <Edit3 size={14} />
                      </button>

                      <button
                        onClick={() => toggleVisibility(s)}
                        className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                        title={s.publication_status === 'PUBLISHED' ? 'Ocultar obra' : 'Publicar obra'}
                      >
                        {s.publication_status === 'PUBLISHED' ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>

                      <button
                        onClick={() => onSelectSeriesForChapters(s.id)}
                        className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                        title="Gerenciar capítulos"
                      >
                        <Layers size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Cadastro / Edição Completa de Obra (Section 3) */}
      <SogaModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSeries ? 'Editar Obra' : 'Cadastrar Nova Obra'}
        subtitle="Campos estruturados para publicação editorial na SÖGA"
        maxWidth="2xl"
      >
        <form onSubmit={handleSave} className="space-y-4 font-sans text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Título */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Título Oficial *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Sombra Solar"
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
                required
              />
            </div>

            {/* Títulos Alternativos */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Títulos Alternativos (separados por vírgula)
              </label>
              <input
                type="text"
                value={altTitlesStr}
                onChange={(e) => setAltTitlesStr(e.target.value)}
                placeholder="Ex: Solar Shadow, Taeyang"
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              />
            </div>
          </div>

          {/* Descrição */}
          <div>
            <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              Sinopse / Descrição
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              placeholder="Descreva a premissa narrativa da história..."
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Tipo */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Tipo Narrativo *
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as SeriesType })}
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              >
                <option value="MANGA">Manga</option>
                <option value="MANHWA">Manhwa</option>
                <option value="MANHUA">Manhua</option>
                <option value="WEBTOON">Webtoon</option>
                <option value="HQ">HQ</option>
                <option value="COMIC">Comic</option>
                <option value="GRAPHIC_NOVEL">Graphic Novel</option>
                <option value="OTHER">Outro</option>
              </select>
            </div>

            {/* Autor */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Autor (Roteiro)
              </label>
              <input
                type="text"
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                placeholder="Ex: Kenji Takahashi"
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              />
            </div>

            {/* Artista */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Artista (Ilustração)
              </label>
              <input
                type="text"
                value={formData.artist}
                onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
                placeholder="Ex: Studio Monochrome"
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Direção */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Direção de Leitura
              </label>
              <select
                value={formData.reading_direction}
                onChange={(e) => setFormData({ ...formData, reading_direction: e.target.value as ReadingDirection })}
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              >
                <option value="RTL">RTL (Direita para Esquerda / Manga)</option>
                <option value="LTR">LTR (Esquerda para Direita)</option>
                <option value="VERTICAL">Vertical (Webtoon Scroll)</option>
                <option value="AUTO">Automático</option>
              </select>
            </div>

            {/* Modo de Leitura */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Modo Padrão do Leitor
              </label>
              <select
                value={formData.reader_mode}
                onChange={(e) => setFormData({ ...formData, reader_mode: e.target.value as ReaderMode })}
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              >
                <option value="PAGE">Página Única</option>
                <option value="DOUBLE_PAGE">Página Dupla</option>
                <option value="VERTICAL">Vertical Contínuo</option>
                <option value="WEBTOON">Webtoon</option>
                <option value="AUTO">Automático</option>
              </select>
            </div>

            {/* Classificação Etária */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Classificação Etária
              </label>
              <select
                value={formData.age_rating}
                onChange={(e) => setFormData({ ...formData, age_rating: e.target.value as AgeRating })}
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              >
                <option value="LIVRE">Livre</option>
                <option value="12+">12+</option>
                <option value="14+">14+</option>
                <option value="16+">16+</option>
                <option value="18+">18+</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Gêneros */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Gêneros (separados por vírgula)
              </label>
              <input
                type="text"
                value={genresStr}
                onChange={(e) => setGenresStr(e.target.value)}
                placeholder="Ex: Ação, Aventura, Fantasia"
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Tags (separadas por vírgula)
              </label>
              <input
                type="text"
                value={tagsStr}
                onChange={(e) => setTagsStr(e.target.value)}
                placeholder="Ex: Caçadores, Sobrenatural"
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              />
            </div>
          </div>

          {/* Capa URL */}
          <div>
            <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              URL da Imagem de Capa
            </label>
            <input
              type="url"
              value={formData.cover_url}
              onChange={(e) => setFormData({ ...formData, cover_url: e.target.value })}
              placeholder="https://..."
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
            />
          </div>

          {/* Status & Publicação */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Status da Obra
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as SeriesStatus })}
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              >
                <option value="ONGOING">Em Lançamento (Ongoing)</option>
                <option value="COMPLETED">Concluído</option>
                <option value="HIATUS">Em Hiato</option>
                <option value="CANCELLED">Cancelado</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Status de Publicação
              </label>
              <select
                value={formData.publication_status}
                onChange={(e) => setFormData({ ...formData, publication_status: e.target.value as PublicationStatus })}
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
              >
                <option value="PUBLISHED">Publicada Imediatamente</option>
                <option value="DRAFT">Rascunho Interno</option>
                <option value="HIDDEN">Oculta dos Leitores</option>
                <option value="ARCHIVED">Arquivada</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <SogaButton variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </SogaButton>
            <SogaButton variant="primary" size="sm" type="submit">
              {editingSeries ? 'Salvar Alterações' : 'Criar Obra'}
            </SogaButton>
          </div>
        </form>
      </SogaModal>
    </div>
  );
};
