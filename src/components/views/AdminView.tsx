import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Upload,
  ShieldAlert,
  Users,
  UserCog,
  Settings,
  Plus,
  Loader2,
  Check,
  XCircle,
  Edit3,
  Crown,
} from 'lucide-react';
import {
  AccountStatus,
  AppSettings,
  AuditLogItem,
  Chapter,
  ProcessingUploadJob,
  ReportItem,
  Series,
  SeriesStatus,
  StaffInvite,
  StaffRole,
  StaffRoleRecord,
  SuggestionItem,
  UserAccount,
} from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { yomiFirestore, isOwnerEmail } from '../../services/yomiFirestore';
import { sogaStorage } from '../../services/storage';
import { processAndUploadChapterPdf } from '../../services/pdfProcessor';
import { DeleteButton } from '../ui/DeleteButton';
import { toast } from '../ui/toaster';

type AdminTab = 'CATALOG' | 'UPLOAD' | 'MODERATION' | 'USERS' | 'STAFF' | 'SETTINGS';

export const AdminView: React.FC = () => {
  const {
    user,
    role,
    isStaff,
    canManageCatalog,
    canModerate,
    canManageUsers,
    canManageStaff,
  } = useAuth();

  const availableTabs: { id: AdminTab; label: string; icon: React.ReactNode; visible: boolean }[] = [
    { id: 'CATALOG', label: 'Catálogo & Obras', icon: <BookOpen size={15} />, visible: canManageCatalog },
    { id: 'UPLOAD', label: 'Upload de PDF', icon: <Upload size={15} />, visible: canManageCatalog },
    { id: 'MODERATION', label: 'Moderação', icon: <ShieldAlert size={15} />, visible: canModerate },
    { id: 'USERS', label: 'Usuários', icon: <Users size={15} />, visible: canManageUsers },
    { id: 'STAFF', label: 'Equipe & Papéis', icon: <UserCog size={15} />, visible: canManageStaff },
    { id: 'SETTINGS', label: 'Configurações & Auditoria', icon: <Settings size={15} />, visible: canManageUsers },
  ];

  const firstAllowedTab = availableTabs.find((t) => t.visible)?.id || 'CATALOG';
  const [activeTab, setActiveTab] = useState<AdminTab>(firstAllowedTab);

  // Catalog State
  const [seriesList, setSeriesList] = useState<Series[]>([]);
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
  const [selectedSeriesChapters, setSelectedSeriesChapters] = useState<{
    seriesId: string;
    chapters: Chapter[];
  } | null>(null);

  // PDF Upload State
  const [uploadSeriesId, setUploadSeriesId] = useState('');
  const [uploadChapterNum, setUploadChapterNum] = useState('1');
  const [uploadChapterTitle, setUploadChapterTitle] = useState('');
  const [uploadPublished, setUploadPublished] = useState(true);
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [activeJob, setActiveJob] = useState<ProcessingUploadJob | null>(null);
  const [uploadHistory, setUploadHistory] = useState<ProcessingUploadJob[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Moderation & Suggestions State
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [adminResponses, setAdminResponses] = useState<Record<string, string>>({});

  // Users & Staff State
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [staffRoles, setStaffRoles] = useState<StaffRoleRecord[]>([]);
  const [staffInvites, setStaffInvites] = useState<StaffInvite[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<StaffRole, 'OWNER'>>('EDITOR');

  // Settings & Audit State
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  const loadAllAdminData = useCallback(async () => {
    if (!isStaff) return;
    try {
      if (canManageCatalog) {
        const [s, jobs] = await Promise.all([
          yomiFirestore.listSeries(true),
          yomiFirestore.listProcessingUploads(),
        ]);
        setSeriesList(s);
        setUploadHistory(jobs);
        if (!uploadSeriesId && s.length > 0) setUploadSeriesId(s[0].id);
      }
      if (canModerate) {
        const [reps, sugs] = await Promise.all([
          yomiFirestore.listReports(),
          yomiFirestore.listSuggestions(),
        ]);
        setReports(reps);
        setSuggestions(sugs);
      }
      if (canManageUsers) {
        const [accs, logs, settings] = await Promise.all([
          yomiFirestore.listAllAccountsForAdmin(),
          yomiFirestore.listAuditLogs(),
          yomiFirestore.getAppSettings(),
        ]);
        setAccounts(accs);
        setAuditLogs(logs);
        setAppSettings(settings);
      }
      if (canManageStaff) {
        const [roles, invites] = await Promise.all([
          yomiFirestore.listStaffRoles(),
          yomiFirestore.listStaffInvites(),
        ]);
        setStaffRoles(roles);
        setStaffInvites(invites);
      }
    } catch (err) {
      console.error('[AdminView] Erro ao carregar painel:', err);
    }
  }, [isStaff, canManageCatalog, canModerate, canManageUsers, canManageStaff, uploadSeriesId]);

  useEffect(() => {
    void loadAllAdminData();
  }, [loadAllAdminData]);

  if (!isStaff) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-3">
        <ShieldAlert size={36} className="mx-auto text-rose-400" />
        <h2 className="font-display text-xl font-bold">Acesso Restrito à Equipe Editorial</h2>
        <p className="text-xs text-[var(--color-text-muted)]">
          Sua conta atual ({role}) não possui permissão administrativa para acessar este painel.
        </p>
      </div>
    );
  }

  const resetSeriesForm = () => {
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
        details: `${saved.title} (${saved.published ? 'Publicada' : 'Rascunho'})`,
      });
      toast.success('Obra salva no Firestore!');
      resetSeriesForm();
      await loadAllAdminData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar obra.');
    } finally {
      setSavingSeries(false);
    }
  };

  const handleStartPdfUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSeries = seriesList.find((s) => s.id === uploadSeriesId);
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
      toast.success(`Capítulo ${result.chapter.number} publicado com ${result.pages.length} páginas!`);
      setSelectedPdfFile(null);
      setUploadChapterTitle('');
      await loadAllAdminData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Falha no processamento do PDF.');
      await loadAllAdminData();
    } finally {
      abortControllerRef.current = null;
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Painel Editorial YOMI</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Sessão autenticada: {user?.email} · Papel atual: <strong className="text-[var(--color-primary)]">{role}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {availableTabs
            .filter((t) => t.visible)
            .map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
        </div>
      </div>

      {/* 1. CATALOG & WORKS */}
      {activeTab === 'CATALOG' && canManageCatalog && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSeries}
            className="lg:col-span-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <Plus size={16} className="text-[var(--color-primary)]" />
                {editingSeriesId ? 'Editar Obra' : 'Nova Obra no Catálogo'}
              </h2>
              {editingSeriesId && (
                <button
                  type="button"
                  onClick={resetSeriesForm}
                  className="text-xs text-[var(--color-text-muted)] hover:text-white cursor-pointer"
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
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                maxLength={100}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Autor / Estúdio"
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
              />
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="Idioma (ex: pt-BR)"
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SeriesStatus)}
                className="text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
              >
                <option value="EM_LANCAMENTO">Em Lançamento</option>
                <option value="FINALIZADO">Finalizado</option>
                <option value="HIATO">Hiato</option>
              </select>
              <input
                type="text"
                value={genresInput}
                onChange={(e) => setGenresInput(e.target.value)}
                placeholder="Gêneros (Ação, Fantasia)"
                className="text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
              />
            </div>

            <textarea
              rows={3}
              required
              maxLength={2000}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              placeholder="Sinopse editorial..."
              className="w-full text-xs p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] resize-none"
            />

            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-xs cursor-pointer">
                {uploadingCover ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} className="text-[var(--color-primary)]" />}
                <span>{uploadingCover ? 'Enviando capa...' : 'Enviar Capa (Firebase Storage)'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
              </label>
              {coverUrl && (
                <img src={coverUrl} alt="Prévia da capa" className="w-20 h-28 object-cover rounded-lg border border-[var(--color-border)]" />
              )}
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="accent-[var(--color-primary)]"
              />
              <span>Publicada no catálogo público</span>
            </label>

            <button
              type="submit"
              disabled={savingSeries || uploadingCover}
              className="w-full py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {savingSeries ? 'Salvando...' : editingSeriesId ? 'Atualizar Obra' : 'Salvar Obra'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-base font-bold">Obras no Firestore ({seriesList.length})</h2>
            {seriesList.length === 0 ? (
              <div className="p-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-center text-xs text-[var(--color-text-muted)]">
                Nenhuma obra cadastrada no Firestore ainda.
              </div>
            ) : (
              seriesList.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold truncate">{s.title}</h3>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {s.author} · {s.chapters_count || 0} cap. · {s.published ? 'Publicada' : 'Rascunho'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const chaps = await yomiFirestore.listChaptersBySeries(s.id, true);
                          setSelectedSeriesChapters({ seriesId: s.id, chapters: chaps });
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] text-xs cursor-pointer"
                      >
                        Capítulos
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
                        className="p-1.5 rounded-lg border border-[var(--color-border)] text-xs cursor-pointer"
                        title="Editar"
                      >
                        <Edit3 size={13} />
                      </button>
                      {canManageUsers && (
                        <DeleteButton
                          label="Excluir"
                          onConfirm={async () => {
                            await yomiFirestore.deleteSeries(s.id);
                            sogaStorage.removeSeriesLocal(s.id);
                            await loadAllAdminData();
                            toast.success('Obra removida.');
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {selectedSeriesChapters?.seriesId === s.id && (
                    <div className="pt-3 border-t border-[var(--color-border)] space-y-2">
                      {selectedSeriesChapters.chapters.length === 0 ? (
                        <p className="text-xs text-[var(--color-text-muted)]">Nenhum capítulo enviado ainda.</p>
                      ) : (
                        selectedSeriesChapters.chapters.map((c) => (
                          <div key={c.id} className="flex items-center justify-between text-xs bg-[var(--color-background)] px-3 py-2 rounded-lg">
                            <span>Cap. {c.number} — {c.title} ({c.pages_count} pág.)</span>
                            {canManageUsers && (
                              <DeleteButton
                                label="Excluir"
                                onConfirm={async () => {
                                  await yomiFirestore.deleteChapter(c.id);
                                  const refreshed = await yomiFirestore.listChaptersBySeries(s.id, true);
                                  setSelectedSeriesChapters({ seriesId: s.id, chapters: refreshed });
                                }}
                              />
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 2. REAL PDF UPLOAD */}
      {activeTab === 'UPLOAD' && canManageCatalog && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleStartPdfUpload}
            className="lg:col-span-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4 h-fit"
          >
            <h2 className="font-display text-base font-bold">Upload Real de Capítulo (PDF.js → Storage)</h2>
            <select
              required
              value={uploadSeriesId}
              onChange={(e) => setUploadSeriesId(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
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
                placeholder="Nº do Capítulo"
                className="text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
              />
              <input
                type="text"
                value={uploadChapterTitle}
                onChange={(e) => setUploadChapterTitle(e.target.value)}
                placeholder="Título do capítulo"
                className="text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
              />
            </div>

            <label className="block p-4 rounded-xl border border-dashed border-[var(--color-border)] hover:border-[var(--color-primary)] bg-[var(--color-background)] text-center text-xs cursor-pointer">
              <Upload size={20} className="mx-auto mb-1.5 text-[var(--color-primary)]" />
              <span>{selectedPdfFile ? selectedPdfFile.name : 'Selecionar arquivo PDF do dispositivo (até 150 MB)'}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setSelectedPdfFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={uploadPublished}
                onChange={(e) => setUploadPublished(e.target.checked)}
                className="accent-[var(--color-primary)]"
              />
              <span>Publicar capítulo imediatamente após processar</span>
            </label>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={Boolean(abortControllerRef.current)}
                className="flex-1 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Extrair Páginas & Enviar
              </button>
              {abortControllerRef.current && (
                <button
                  type="button"
                  onClick={() => abortControllerRef.current?.abort()}
                  className="px-4 py-2.5 rounded-xl border border-rose-500/40 text-rose-300 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
              )}
            </div>

            {activeJob && (
              <div className="p-3.5 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] space-y-2 text-xs">
                <div className="flex items-center justify-between font-mono">
                  <span>{activeJob.stage}</span>
                  <span>
                    {activeJob.processed_pages}/{activeJob.total_pages} pág.
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-primary)] transition-all"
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

          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-base font-bold">Histórico de Uploads ({uploadHistory.length})</h2>
            {uploadHistory.length === 0 ? (
              <div className="p-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-center text-xs text-[var(--color-text-muted)]">
                Nenhum processamento de PDF registrado no Firestore ainda.
              </div>
            ) : (
              uploadHistory.map((job) => (
                <div key={job.id} className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{job.series_title} · Cap. {job.chapter_number}</div>
                    <div className="text-[var(--color-text-muted)] truncate">{job.file_name}</div>
                  </div>
                  <span className="font-mono text-[var(--color-primary)] shrink-0">
                    {job.stage} ({job.processed_pages}/{job.total_pages})
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 3. MODERATION & SUGGESTIONS */}
      {activeTab === 'MODERATION' && canModerate && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="font-display text-base font-bold">Denúncias ({reports.length})</h2>
            {reports.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">Nenhuma denúncia registrada.</p>
            ) : (
              reports.map((rep) => (
                <div key={rep.id} className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] space-y-2 text-xs">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span>{rep.target_type} · @{rep.reporter_username}</span>
                    <span className="text-[var(--color-primary)]">{rep.status}</span>
                  </div>
                  <p>{rep.reason}</p>
                  {rep.status === 'OPEN' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await yomiFirestore.resolveReport(rep.id, 'RESOLVED');
                          await loadAllAdminData();
                        }}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check size={12} /> Resolver
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await yomiFirestore.resolveReport(rep.id, 'DISMISSED');
                          await loadAllAdminData();
                        }}
                        className="px-3 py-1 rounded-lg border border-[var(--color-border)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle size={12} /> Descartar
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-base font-bold">Sugestões da Comunidade ({suggestions.length})</h2>
            {suggestions.map((sug) => (
              <div key={sug.id} className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] space-y-2 text-xs">
                <div className="flex justify-between font-mono text-[11px]">
                  <span>@{sug.username} · {sug.votes_count} votos</span>
                  <span className="text-[var(--color-primary)]">{sug.status}</span>
                </div>
                <div className="font-bold">{sug.title}</div>
                <input
                  type="text"
                  value={adminResponses[sug.id] ?? sug.admin_response ?? ''}
                  onChange={(e) =>
                    setAdminResponses((prev) => ({ ...prev, [sug.id]: e.target.value }))
                  }
                  placeholder="Resposta oficial..."
                  className="w-full px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)]"
                />
                <div className="flex gap-2 flex-wrap">
                  {(['EM_ANALISE', 'APROVADA', 'IMPLEMENTADA', 'RECUSADA'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={async () => {
                        await yomiFirestore.updateSuggestionAdmin(
                          sug.id,
                          st,
                          adminResponses[sug.id] ?? sug.admin_response,
                        );
                        await loadAllAdminData();
                        toast.success(`Sugestão marcada como ${st}.`);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-[var(--color-border)] hover:border-[var(--color-primary)] cursor-pointer"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. USERS */}
      {activeTab === 'USERS' && canManageUsers && (
        <div className="space-y-3">
          <h2 className="font-display text-base font-bold">Contas Verificadas ({accounts.length})</h2>
          <div className="overflow-x-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                <tr>
                  <th className="p-3">Leitor</th>
                  <th className="p-3">Contato</th>
                  <th className="p-3">Papel</th>
                  <th className="p-3">Atividade</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {accounts.map((acc) => {
                  const lockedOwner = isOwnerEmail(acc.email);
                  return (
                    <tr key={acc.uid}>
                      <td className="p-3">
                        <div className="font-semibold">{acc.full_name}</div>
                        <div className="font-mono text-[11px] text-[var(--color-text-muted)]">@{acc.username}</div>
                      </td>
                      <td className="p-3">
                        <div>{acc.email}</div>
                        <div className="text-[11px] text-[var(--color-text-muted)]">{acc.phone}</div>
                      </td>
                      <td className="p-3 font-mono">{acc.role}</td>
                      <td className="p-3 font-mono">
                        {acc.chapters_read_count || 0} cap. · {acc.reading_time_minutes || 0}m
                      </td>
                      <td className="p-3">
                        {lockedOwner ? (
                          <span className="inline-flex items-center gap-1 text-amber-300 font-mono">
                            <Crown size={12} /> OWNER
                          </span>
                        ) : (
                          <select
                            value={acc.status}
                            onChange={async (e) => {
                              await yomiFirestore.setUserAccountStatus(
                                acc.uid,
                                e.target.value as AccountStatus,
                              );
                              await loadAllAdminData();
                              toast.success('Status da conta atualizado.');
                            }}
                            className="px-2 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)]"
                          >
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="SUSPENDED">SUSPENDED</option>
                            <option value="BANNED">BANNED</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. STAFF & ROLES (OWNER ONLY) */}
      {activeTab === 'STAFF' && canManageStaff && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4">
            <h2 className="font-display text-base font-bold">Convidar Membro por E-mail Google</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await yomiFirestore.inviteStaff(inviteEmail, inviteRole);
                  setInviteEmail('');
                  await loadAllAdminData();
                  toast.success('Convite registrado no Firestore!');
                } catch (err: unknown) {
                  toast.error(err instanceof Error ? err.message : 'Erro ao convidar.');
                }
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="editor@gmail.com"
                className="flex-1 text-xs px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as Exclude<StaffRole, 'OWNER'>)}
                className="text-xs px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]"
              >
                <option value="EDITOR">EDITOR</option>
                <option value="MODERATOR">MODERATOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-semibold cursor-pointer"
              >
                Convidar
              </button>
            </form>

            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-semibold text-[var(--color-text-muted)]">Convites Pendentes ({staffInvites.length})</h3>
              {staffInvites.map((inv) => (
                <div key={inv.email} className="p-3 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] flex items-center justify-between text-xs">
                  <span>{inv.email} ({inv.role})</span>
                  <DeleteButton
                    label="Revogar"
                    onConfirm={async () => {
                      await yomiFirestore.revokeStaffInvite(inv.email);
                      await loadAllAdminData();
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3">
            <h2 className="font-display text-base font-bold">Equipe Ativa ({staffRoles.length})</h2>
            {staffRoles.map((sr) => (
              <div key={sr.uid} className="p-3 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold">{sr.email}</div>
                  <div className="font-mono text-[11px] text-[var(--color-text-muted)]">{sr.role}</div>
                </div>
                {isOwnerEmail(sr.email) ? (
                  <span className="text-amber-300 font-mono text-[11px]">PROPRIETÁRIO IMUTÁVEL</span>
                ) : (
                  <select
                    value={sr.role}
                    onChange={async (e) => {
                      await yomiFirestore.updateStaffRole(
                        sr.uid,
                        sr.email,
                        e.target.value as StaffRole | 'READER',
                      );
                      await loadAllAdminData();
                      toast.success('Papel atualizado.');
                    }}
                    className="px-2 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]"
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="MODERATOR">MODERATOR</option>
                    <option value="EDITOR">EDITOR</option>
                    <option value="READER">Revogar (READER)</option>
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. SETTINGS & AUDIT */}
      {activeTab === 'SETTINGS' && canManageUsers && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {appSettings && (
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3 text-xs">
              <h2 className="font-display text-base font-bold">Flags da Plataforma</h2>
              {[
                { key: 'adSenseReady' as const, label: 'Habilitar espaços AdSense fora do leitor' },
                { key: 'offline_downloads_enabled' as const, label: 'Permitir downloads offline (IndexedDB)' },
                { key: 'comments_enabled' as const, label: 'Comentários habilitados na comunidade' },
                { key: 'allow_new_registrations' as const, label: 'Permitir novos cadastros de leitores' },
                { key: 'maintenance_mode' as const, label: 'Modo de manutenção' },
              ].map((flag) => (
                <label key={flag.key} className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] cursor-pointer">
                  <span>{flag.label}</span>
                  <input
                    type="checkbox"
                    checked={appSettings[flag.key]}
                    onChange={async (e) => {
                      const updated = await yomiFirestore.saveAppSettings({
                        [flag.key]: e.target.checked,
                      });
                      setAppSettings(updated);
                      toast.success('Configuração salva!');
                    }}
                    className="accent-[var(--color-primary)]"
                  />
                </label>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3">
            <h2 className="font-display text-base font-bold">Log de Auditoria ({auditLogs.length})</h2>
            <div className="max-h-96 overflow-y-auto space-y-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] text-xs space-y-1">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-[var(--color-primary)]">{log.action}</span>
                    <span className="text-[var(--color-text-muted)]">
                      {new Date(log.created_at).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <p>{log.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
