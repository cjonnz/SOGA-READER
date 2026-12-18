import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import {
  Chapter,
  ProcessingUploadJob,
  Series,
  SeriesStatus,
} from '../../types';
import { yomiFirestore } from '../../services/yomiFirestore';
import { sogaStorage } from '../../services/storage';
import { processAndUploadChapterPdf } from '../../services/pdfProcessor';
import { DeleteButton } from '../ui/DeleteButton';
import { toast } from '../ui/toaster';
import { AdminSectionHeader, EmptyState, StatusLabel } from './AdminShared';

const PAGE_SIZE = 10;

export const CatalogPanel: React.FC<{
  seriesList: Series[];
  canDelete: boolean;
  onReload: () => Promise<void>;
}> = ({ seriesList, canDelete, onReload }) => {
  const [editingSeriesId, setEditingSeriesId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [genresInput, setGenresInput] = useState('');
  const [status, setStatus] = useState<SeriesStatus>('EM_LANCAMENTO');
  const [language, setLanguage] = useState('pt-BR');
  const [coverUrl, setCoverUrl] = useState('');
  const [published, setPublished] = useState(true);
  const [savingSeries, setSavingSeries] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SeriesStatus>('ALL');
  const [pubFilter, setPubFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [sortBy, setSortBy] = useState<'UPDATED' | 'TITLE' | 'CHAPTERS'>('UPDATED');
  const [page, setPage] = useState(1);

  const [selectedSeriesChapters, setSelectedSeriesChapters] = useState<{
    seriesId: string;
    chapters: Chapter[];
  } | null>(null);

  const resetForm = () => {
    setEditingSeriesId(null);
    setTitle('');
    setAuthor('');
    setSynopsis('');
    setGenresInput('');
    setStatus('EM_LANCAMENTO');
    setLanguage('pt-BR');
    setCoverUrl('');
    setPublished(true);
  };

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return seriesList
      .filter((s) => {
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
        if (pubFilter === 'PUBLISHED' && !s.published) return false;
        if (pubFilter === 'DRAFT' && s.published) return false;
        if (
          q &&
          !s.title.toLowerCase().includes(q) &&
          !s.author.toLowerCase().includes(q) &&
          !s.id.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'TITLE') return a.title.localeCompare(b.title);
        if (sortBy === 'CHAPTERS') return (b.chapters_count || 0) - (a.chapters_count || 0);
        return b.updated_at.localeCompare(a.updated_at);
      });
  }, [seriesList, searchTerm, statusFilter, pubFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const tempSeriesId = editingSeriesId || `ser_${Date.now()}`;
    if (!editingSeriesId) setEditingSeriesId(tempSeriesId);
    setUploadingCover(true);
    try {
      const url = await yomiFirestore.uploadSeriesCover(tempSeriesId, file);
      setCoverUrl(url);
      toast.success('Capa enviada para o Firebase Storage!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao enviar capa.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSeries(true);
    const id = editingSeriesId || `ser_${Date.now()}`;
    const existing = seriesList.find((s) => s.id === id);
    try {
      const saved = await yomiFirestore.upsertSeries({
        id,
        title: title.trim(),
        author: author.trim(),
        synopsis: synopsis.trim(),
        genres: genresInput
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean)
          .slice(0, 10),
        status,
        language: language.trim() || 'pt-BR',
        cover_url: coverUrl.trim(),
        published,
        rating_avg: existing?.rating_avg || 0,
        rating_count: existing?.rating_count || 0,
        views_count: existing?.views_count || 0,
        chapters_count: existing?.chapters_count || 0,
        created_at: existing?.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      sogaStorage.upsertSeriesLocal(saved);
      await yomiFirestore.appendAuditLog({
        action: existing ? 'SERIES_UPDATE' : 'SERIES_CREATE',
        targetType: 'SERIES',
        targetId: saved.id,
        result: 'SUCCESS',
        details: `${saved.title} (${saved.published ? 'Publicada' : 'Rascunho'})`,
      });
      toast.success('Obra salva no Firestore!');
      resetForm();
      await onReload();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar obra.');
    } finally {
      setSavingSeries(false);
    }
  };

  const handleTogglePublish = async (s: Series) => {
    try {
      const next = { ...s, published: !s.published, updated_at: new Date().toISOString() };
      await yomiFirestore.upsertSeries(next);
      sogaStorage.upsertSeriesLocal(next);
      await yomiFirestore.appendAuditLog({
        action: next.published ? 'SERIES_PUBLISH' : 'SERIES_UNPUBLISH',
        targetType: 'SERIES',
        targetId: s.id,
        result: 'SUCCESS',
        details: `${s.title} marcada como ${next.published ? 'Publicada' : 'Rascunho'}`,
      });
      toast.success(next.published ? 'Obra publicada!' : 'Obra movida para rascunho.');
      await onReload();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao alterar publicação.');
    }
  };

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Catálogo"
        subtitle="Gerencie obras, capítulos, capas, status editorial e visibilidade pública."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveSeries}
          className="xl:col-span-4 rounded-xl border border-[#382641] bg-[#21132F] p-5 space-y-3.5 h-fit"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#F5F0F2] flex items-center gap-2">
              <Plus size={16} className="text-[#F12D70]" />
              {editingSeriesId ? 'Editar obra' : 'Nova obra'}
            </h3>
            {editingSeriesId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-[#A99EAD] hover:text-[#F5F0F2] cursor-pointer"
              >
                Limpar
              </button>
            )}
          </div>

          <input
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título da obra"
            className="w-full text-xs px-3 py-2.5 rounded-lg border border-[#382641] bg-[#100B18] text-[#F5F0F2]"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              maxLength={100}
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Autor / Estúdio"
              className="w-full text-xs px-3 py-2.5 rounded-lg border border-[#382641] bg-[#100B18] text-[#F5F0F2]"
            />
            <input
              type="text"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="Idioma (pt-BR)"
              className="w-full text-xs px-3 py-2.5 rounded-lg border border-[#382641] bg-[#100B18] text-[#F5F0F2]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SeriesStatus)}
              className="text-xs px-3 py-2.5 rounded-lg border border-[#382641] bg-[#100B18] text-[#F5F0F2]"
            >
              <option value="EM_LANCAMENTO">Em Lançamento</option>
              <option value="FINALIZADO">Finalizado</option>
              <option value="HIATO">Hiato</option>
            </select>
            <input
              type="text"
              value={genresInput}
              onChange={(e) => setGenresInput(e.target.value)}
              placeholder="Gêneros (Ação, Drama)"
              className="w-full text-xs px-3 py-2.5 rounded-lg border border-[#382641] bg-[#100B18] text-[#F5F0F2]"
            />
          </div>

          <textarea
            rows={3}
            required
            maxLength={2000}
            value={synopsis}
            onChange={(e) => setSynopsis(e.target.value)}
            placeholder="Sinopse editorial..."
            className="w-full text-xs p-3 rounded-lg border border-[#382641] bg-[#100B18] text-[#F5F0F2] resize-none"
          />

          <div className="space-y-2">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#382641] bg-[#100B18] text-xs text-[#F5F0F2] cursor-pointer hover:border-[#F12D70]">
              {uploadingCover ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} className="text-[#F12D70]" />
              )}
              <span>{uploadingCover ? 'Enviando capa...' : 'Enviar capa (Storage)'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </label>
            {coverUrl && (
              <img
                src={coverUrl}
                alt="Prévia da capa"
                className="w-20 h-28 object-cover rounded-lg border border-[#382641]"
              />
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-[#F5F0F2] cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="accent-[#F12D70]"
            />
            <span>Publicada no catálogo público</span>
          </label>

          <button
            type="submit"
            disabled={savingSeries || uploadingCover}
            className="w-full py-2.5 rounded-lg bg-[#F12D70] hover:bg-[#d82462] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {savingSeries ? 'Salvando...' : editingSeriesId ? 'Atualizar obra' : 'Salvar obra'}
          </button>
        </form>

        <div className="xl:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[190px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A99EAD]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por título, autor ou ID..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#382641] bg-[#21132F] text-xs text-[#F5F0F2]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | SeriesStatus);
                setPage(1);
              }}
              className="text-xs px-3 py-2 rounded-lg border border-[#382641] bg-[#21132F] text-[#F5F0F2]"
            >
              <option value="ALL">Todos os status</option>
              <option value="EM_LANCAMENTO">Em lançamento</option>
              <option value="FINALIZADO">Finalizado</option>
              <option value="HIATO">Hiato</option>
            </select>
            <select
              value={pubFilter}
              onChange={(e) => {
                setPubFilter(e.target.value as 'ALL' | 'PUBLISHED' | 'DRAFT');
                setPage(1);
              }}
              className="text-xs px-3 py-2 rounded-lg border border-[#382641] bg-[#21132F] text-[#F5F0F2]"
            >
              <option value="ALL">Todas visibilidades</option>
              <option value="PUBLISHED">Publicadas</option>
              <option value="DRAFT">Rascunhos</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'UPDATED' | 'TITLE' | 'CHAPTERS')}
              className="text-xs px-3 py-2 rounded-lg border border-[#382641] bg-[#21132F] text-[#F5F0F2]"
            >
              <option value="UPDATED">Mais recentes</option>
              <option value="TITLE">Título (A–Z)</option>
              <option value="CHAPTERS">Mais capítulos</option>
            </select>
          </div>

          {paged.length === 0 ? (
            <EmptyState
              title="Nenhuma obra encontrada"
              description="Ajuste os filtros ou cadastre uma nova obra no formulário ao lado."
              icon={<BookOpen size={18} />}
            />
          ) : (
            <div className="space-y-3">
              {paged.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-xl border border-[#382641] bg-[#21132F] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {s.cover_url ? (
                        <img
                          src={s.cover_url}
                          alt={s.title}
                          className="w-11 h-16 rounded-md object-cover border border-[#382641] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-16 rounded-md border border-[#382641] bg-[#100B18] shrink-0 flex items-center justify-center text-[#A99EAD]">
                          <BookOpen size={14} />
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-display text-base font-semibold text-[#F5F0F2] truncate">
                            {s.title}
                          </h4>
                          <StatusLabel
                            label={s.published ? 'Publicada' : 'Rascunho'}
                            variant={s.published ? 'ok' : 'warn'}
                          />
                        </div>
                        <p className="text-xs text-[#A99EAD]">
                          {s.author} · {s.status.replace('_', ' ')} · {s.chapters_count || 0} cap.
                        </p>
                        <p className="font-mono text-[10px] text-[#A99EAD]/80">{s.id}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          if (selectedSeriesChapters?.seriesId === s.id) {
                            setSelectedSeriesChapters(null);
                            return;
                          }
                          const chaps = await yomiFirestore.listChaptersBySeries(s.id, true);
                          setSelectedSeriesChapters({ seriesId: s.id, chapters: chaps });
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-[#382641] text-xs text-[#F5F0F2] hover:border-[#7526C7] cursor-pointer"
                      >
                        Capítulos
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(s)}
                        className="p-1.5 rounded-lg border border-[#382641] text-[#A99EAD] hover:text-[#F5F0F2] cursor-pointer"
                        title={s.published ? 'Mover para rascunho' : 'Publicar'}
                      >
                        {s.published ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSeriesId(s.id);
                          setTitle(s.title);
                          setAuthor(s.author);
                          setSynopsis(s.synopsis);
                          setGenresInput(s.genres.join(', '));
                          setStatus(s.status);
                          setLanguage(s.language);
                          setCoverUrl(s.cover_url);
                          setPublished(s.published);
                        }}
                        className="p-1.5 rounded-lg border border-[#382641] text-[#A99EAD] hover:text-[#F5F0F2] cursor-pointer"
                        title="Editar"
                      >
                        <Edit3 size={14} />
                      </button>
                      {canDelete && (
                        <DeleteButton
                          label="Excluir"
                          onConfirm={async () => {
                            try {
                              await yomiFirestore.deleteSeries(s.id);
                              sogaStorage.removeSeriesLocal(s.id);
                              await onReload();
                              toast.success('Obra removida.');
                            } catch (err: unknown) {
                              toast.error(
                                err instanceof Error ? err.message : 'Não foi possível excluir a obra.',
                              );
                            }
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {selectedSeriesChapters?.seriesId === s.id && (
                    <div className="pt-3 border-t border-[#382641] space-y-2">
                      {selectedSeriesChapters.chapters.length === 0 ? (
                        <p className="text-xs text-[#A99EAD]">Nenhum capítulo enviado ainda.</p>
                      ) : (
                        selectedSeriesChapters.chapters.map((c) => (
                          <div
                            key={c.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#100B18] border border-[#382641] px-3 py-2 rounded-lg"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold text-[#F5F0F2]">
                                Cap. {c.number} — {c.title}
                              </span>
                              <span className="font-mono text-[11px] text-[#A99EAD]">
                                {c.pages_count} pág.
                              </span>
                              <StatusLabel
                                label={c.published ? 'Publicado' : 'Rascunho'}
                                variant={c.published ? 'ok' : 'warn'}
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!c.published && c.pages_count <= 0) {
                                    toast.error('Não é possível publicar capítulo sem páginas.');
                                    return;
                                  }
                                  await yomiFirestore.upsertChapter({
                                    ...c,
                                    published: !c.published,
                                  });
                                  const refreshed = await yomiFirestore.listChaptersBySeries(s.id, true);
                                  setSelectedSeriesChapters({ seriesId: s.id, chapters: refreshed });
                                }}
                                className="px-2 py-1 rounded border border-[#382641] text-[11px] text-[#F5F0F2] cursor-pointer"
                              >
                                {c.published ? 'Ocultar' : 'Publicar'}
                              </button>
                              {canDelete && (
                                <DeleteButton
                                  label="Excluir"
                                  onConfirm={async () => {
                                    await yomiFirestore.deleteChapter(c.id);
                                    await yomiFirestore.appendAuditLog({
                                      action: 'CHAPTER_DELETE',
                                      targetType: 'CHAPTER',
                                      targetId: c.id,
                                      result: 'SUCCESS',
                                      details: `Capítulo ${c.number} de ${s.title} removido do Firestore`,
                                    });
                                    const refreshed = await yomiFirestore.listChaptersBySeries(s.id, true);
                                    setSelectedSeriesChapters({ seriesId: s.id, chapters: refreshed });
                                  }}
                                />
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[#A99EAD] pt-2">
              <span>
                Página {currentPage} de {totalPages} ({filtered.length} obras)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded-lg border border-[#382641] disabled:opacity-40 cursor-pointer"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 rounded-lg border border-[#382641] disabled:opacity-40 cursor-pointer"
                >
                  Próxima
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const UploadsPanel: React.FC<{
  seriesList: Series[];
  uploadHistory: ProcessingUploadJob[];
  onReload: () => Promise<void>;
}> = ({ seriesList, uploadHistory, onReload }) => {
  const [uploadSeriesId, setUploadSeriesId] = useState(seriesList[0]?.id || '');
  const [uploadChapterNum, setUploadChapterNum] = useState('1');
  const [uploadChapterTitle, setUploadChapterTitle] = useState('');
  const [uploadPublished, setUploadPublished] = useState(false);
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [activeJob, setActiveJob] = useState<ProcessingUploadJob | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stageFilter, setStageFilter] = useState<'ALL' | ProcessingUploadJob['stage']>('ALL');
  const abortControllerRef = useRef<AbortController | null>(null);

  const filteredJobs = useMemo(
    () =>
      stageFilter === 'ALL'
        ? uploadHistory
        : uploadHistory.filter((j) => j.stage === stageFilter),
    [uploadHistory, stageFilter],
  );

  const handleStartUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSeries = seriesList.find((s) => s.id === (uploadSeriesId || seriesList[0]?.id));
    if (!targetSeries || !selectedPdfFile) {
      toast.warning('Selecione uma obra e um arquivo PDF.');
      return;
    }
    const num = Number(uploadChapterNum);
    if (Number.isNaN(num) || num < 0) {
      toast.warning('Número de capítulo inválido.');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsProcessing(true);

    try {
      const result = await processAndUploadChapterPdf({
        file: selectedPdfFile,
        series: targetSeries,
        chapterNumber: num,
        chapterTitle: uploadChapterTitle,
        published: uploadPublished,
        signal: controller.signal,
        onProgress: (job) => setActiveJob(job),
      });
      sogaStorage.upsertChapterLocal(result.chapter);
      toast.success(
        `Capítulo ${result.chapter.number} processado com ${result.pages.length} páginas!`,
      );
      setSelectedPdfFile(null);
      setUploadChapterTitle('');
      await onReload();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Falha no processamento do PDF.');
      await onReload();
    } finally {
      abortControllerRef.current = null;
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Capítulos e uploads"
        subtitle="Pipeline real PDF.js → Firebase Storage com validação integral antes da publicação (bloqueia capítulos parciais)."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleStartUpload}
          className="xl:col-span-5 rounded-xl border border-[#382641] bg-[#21132F] p-5 space-y-4 h-fit"
        >
          <h3 className="font-display text-lg font-semibold text-[#F5F0F2]">
            Enviar novo capítulo (PDF)
          </h3>

          <select
            required
            value={uploadSeriesId || seriesList[0]?.id || ''}
            onChange={(e) => setUploadSeriesId(e.target.value)}
            className="w-full text-xs px-3 py-2.5 rounded-lg border border-[#382641] bg-[#100B18] text-[#F5F0F2]"
          >
            <option value="">Selecione a obra...</option>
            {seriesList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.5"
              min="0"
              required
              value={uploadChapterNum}
              onChange={(e) => setUploadChapterNum(e.target.value)}
              placeholder="Nº do capítulo"
              className="text-xs px-3 py-2.5 rounded-lg border border-[#382641] bg-[#100B18] text-[#F5F0F2]"
            />
            <input
              type="text"
              value={uploadChapterTitle}
              onChange={(e) => setUploadChapterTitle(e.target.value)}
              placeholder="Título opcional"
              className="text-xs px-3 py-2.5 rounded-lg border border-[#382641] bg-[#100B18] text-[#F5F0F2]"
            />
          </div>

          <label className="block p-5 rounded-xl border border-dashed border-[#382641] hover:border-[#F12D70] bg-[#100B18] text-center text-xs cursor-pointer transition-colors">
            <Upload size={22} className="mx-auto mb-2 text-[#F12D70]" />
            <span className="text-[#F5F0F2] font-medium block">
              {selectedPdfFile ? selectedPdfFile.name : 'Selecionar arquivo PDF (até 150 MB / 300 pág.)'}
            </span>
            {selectedPdfFile && (
              <span className="text-[11px] font-mono text-[#A99EAD] mt-1 block">
                {(selectedPdfFile.size / (1024 * 1024)).toFixed(2)} MB
              </span>
            )}
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setSelectedPdfFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <label className="flex items-center gap-2 text-xs text-[#F5F0F2] cursor-pointer">
            <input
              type="checkbox"
              checked={uploadPublished}
              onChange={(e) => setUploadPublished(e.target.checked)}
              className="accent-[#F12D70]"
            />
            <span>Publicar automaticamente apenas se 100% das páginas forem enviadas</span>
          </label>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isProcessing || seriesList.length === 0}
              className="flex-1 py-2.5 rounded-lg bg-[#F12D70] hover:bg-[#d82462] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {isProcessing ? 'Processando PDF...' : 'Extrair páginas e enviar'}
            </button>
            {isProcessing && (
              <button
                type="button"
                onClick={() => abortControllerRef.current?.abort()}
                className="px-4 py-2.5 rounded-lg border border-rose-500/40 text-rose-300 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>

          {activeJob && (
            <div className="p-3.5 rounded-lg bg-[#100B18] border border-[#382641] space-y-2 text-xs">
              <div className="flex items-center justify-between font-mono">
                <span className="text-[#F12D70]">{activeJob.stage}</span>
                <span className="text-[#F5F0F2]">
                  {activeJob.processed_pages}/{activeJob.total_pages} pág.
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#F12D70] transition-all"
                  style={{
                    width: `${
                      activeJob.total_pages > 0
                        ? Math.round((activeJob.processed_pages / activeJob.total_pages) * 100)
                        : 15
                    }%`,
                  }}
                />
              </div>
              {activeJob.error_message && (
                <p className="text-rose-400">{activeJob.error_message}</p>
              )}
            </div>
          )}
        </form>

        <div className="xl:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-[#F5F0F2]">
              Histórico de uploads ({filteredJobs.length})
            </h3>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'ALL' | ProcessingUploadJob['stage'])}
              className="text-xs px-3 py-1.5 rounded-lg border border-[#382641] bg-[#21132F] text-[#F5F0F2]"
            >
              <option value="ALL">Todos os estágios</option>
              <option value="COMPLETED">Concluídos</option>
              <option value="FAILED">Falhas</option>
              <option value="CANCELLED">Cancelados</option>
              <option value="UPLOADING">Em envio</option>
            </select>
          </div>

          {filteredJobs.length === 0 ? (
            <EmptyState
              title="Nenhum upload registrado"
              description="Os jobs de extração PDF.js aparecerão aqui com progresso e diagnóstico de falhas."
              icon={<Upload size={18} />}
            />
          ) : (
            <div className="space-y-2.5">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="p-4 rounded-xl border border-[#382641] bg-[#21132F] space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#F5F0F2] truncate">
                        {job.series_title || job.series_id} · Cap. {job.chapter_number}
                      </div>
                      <div className="text-[#A99EAD] truncate">{job.file_name}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusLabel
                        label={`${job.stage} (${job.processed_pages}/${job.total_pages})`}
                        variant={
                          job.stage === 'COMPLETED'
                            ? 'ok'
                            : job.stage === 'FAILED'
                              ? 'error'
                              : job.stage === 'CANCELLED'
                                ? 'warn'
                                : 'accent'
                        }
                      />
                      {(job.stage === 'FAILED' || job.stage === 'CANCELLED') && (
                        <button
                          type="button"
                          onClick={() => {
                            setUploadSeriesId(job.series_id);
                            setUploadChapterNum(String(job.chapter_number));
                            toast.info('Obra e capítulo preenchidos. Selecione o PDF para reenviar.');
                          }}
                          className="px-2 py-1 rounded border border-[#382641] hover:border-[#F12D70] text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw size={11} />
                          Reenviar
                        </button>
                      )}
                    </div>
                  </div>
                  {job.error_message && (
                    <p className="text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-md px-2.5 py-1.5 text-[11px]">
                      {job.error_message}
                    </p>
                  )}
                  <div className="font-mono text-[10px] text-[#A99EAD]">
                    {new Date(job.updated_at || job.created_at).toLocaleString('pt-BR')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
