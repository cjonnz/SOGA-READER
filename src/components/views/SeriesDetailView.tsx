import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Heart,
  Star,
  Download,
  Flag,
  MessageSquare,
  Send,
  Trash2,
  EyeOff,
  Check,
  BookmarkCheck,
} from 'lucide-react';
import { Chapter, CommentItem, Series } from '../../types';
import { sogaStorage } from '../../services/storage';
import { yomiFirestore } from '../../services/yomiFirestore';
import { useAuth } from '../../hooks/useAuth';
import { toast } from '../ui/toaster';

interface SeriesDetailViewProps {
  seriesId: string;
  onBack: () => void;
  onOpenReader: (seriesId: string, chapterId: string, initialPage?: number) => void;
  onOpenAuthModal: (notice?: string) => void;
}

export const SeriesDetailView: React.FC<SeriesDetailViewProps> = ({
  seriesId,
  onBack,
  onOpenReader,
  onOpenAuthModal,
}) => {
  const { user, profile, isVisitor, canManageCatalog, canModerate } = useAuth();

  const [series, setSeries] = useState<Series | undefined>(() => sogaStorage.getSeriesById(seriesId));
  const [chapters, setChapters] = useState<Chapter[]>(() => sogaStorage.getChaptersBySeries(seriesId));
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentText, setCommentText] = useState('');
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [downloadingChapterId, setDownloadingChapterId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(() => sogaStorage.getFavorites().includes(seriesId));
  const [libraryStatus, setLibraryStatus] = useState<string>(
    () => sogaStorage.getLibraryStatusMap()[seriesId] || '',
  );
  const [userRating, setUserRating] = useState<number>(0);

  const loadComments = useCallback(async () => {
    try {
      const list = await yomiFirestore.listComments(seriesId, null, canModerate);
      setComments(list);
    } catch {
      setComments([]);
    }
  }, [seriesId, canModerate]);

  useEffect(() => {
    const syncLocal = () => {
      setSeries(sogaStorage.getSeriesById(seriesId));
      setChapters(sogaStorage.getChaptersBySeries(seriesId));
      setIsFavorite(sogaStorage.getFavorites().includes(seriesId));
      setLibraryStatus(sogaStorage.getLibraryStatusMap()[seriesId] || '');
    };
    const unsub = sogaStorage.subscribe(syncLocal);
    void sogaStorage.syncCatalogFromFirestore(canManageCatalog);
    void sogaStorage.syncSeriesChapters(seriesId, canManageCatalog);
    void loadComments();
    return () => unsub();
  }, [seriesId, canManageCatalog, loadComments]);

  const requireReaderAuth = (reason: string): boolean => {
    if (isVisitor || !user || !profile) {
      onOpenAuthModal(reason);
      return false;
    }
    return true;
  };

  if (!series) {
    return (
      <div className="py-16 text-center space-y-4">
        <p className="text-sm text-[var(--color-text-muted)]">Obra não encontrada no catálogo.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
        >
          Voltar
        </button>
      </div>
    );
  }

  const handleRate = async (score: number) => {
    if (!requireReaderAuth('Entre com sua conta Google para avaliar esta obra.')) return;
    setUserRating(score);
    try {
      await yomiFirestore.rateSeries(series.id, score);
      toast.success(`Avaliação de ${score} estrela(s) salva!`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao registrar avaliação.');
    }
  };

  const handleToggleFavorite = () => {
    if (!requireReaderAuth('Entre com sua conta Google para favoritar obras.')) return;
    const next = sogaStorage.toggleFavorite(series.id);
    setIsFavorite(next);
    toast.success(next ? 'Adicionada aos favoritos!' : 'Removida dos favoritos.');
  };

  const handleLibraryStatusChange = (status: string) => {
    if (!requireReaderAuth('Entre com sua conta Google para organizar sua biblioteca.')) return;
    sogaStorage.setSeriesLibraryStatus(series.id, status || null);
    setLibraryStatus(status);
    toast.success(status ? 'Biblioteca atualizada!' : 'Removida da biblioteca.');
  };

  const handleDownloadOffline = async (chap: Chapter) => {
    if (!requireReaderAuth('Entre com sua conta Google para baixar capítulos offline.')) return;
    setDownloadingChapterId(chap.id);
    try {
      const pages = await yomiFirestore.getChapterPages(chap.id);
      if (pages.length === 0) {
        toast.warning('Este capítulo ainda não possui páginas renderizadas.');
        return;
      }
      await sogaStorage.downloadChapterOffline(series, chap, pages);
      toast.success(`Capítulo ${chap.number} salvo offline!`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao baixar capítulo offline.');
    } finally {
      setDownloadingChapterId(null);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireReaderAuth('Entre com sua conta Google para comentar nesta obra.')) return;
    if (!commentText.trim() || !profile) return;

    setSubmittingComment(true);
    try {
      await yomiFirestore.createComment({
        seriesId: series.id,
        chapterId: null,
        username: profile.username,
        userAvatar: profile.avatar_url,
        content: commentText.trim(),
        isSpoiler,
      });
      setCommentText('');
      setIsSpoiler(false);
      await loadComments();
      toast.success('Comentário publicado!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao enviar comentário.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleReportComment = async (commentId: string) => {
    if (!requireReaderAuth('Entre com sua conta Google para denunciar comentários.') || !profile) return;
    try {
      await yomiFirestore.createReport({
        reporterUsername: profile.username,
        targetType: 'COMMENT',
        targetId: commentId,
        seriesId: series.id,
        reason: 'Conteúdo impróprio sinalizado por leitor',
      });
      toast.success('Denúncia enviada para a moderação.');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Falha ao enviar denúncia.');
    }
  };

  const firstChapter = chapters[0];

  return (
    <div className="space-y-8 pb-20">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] hover:text-white cursor-pointer"
      >
        <ArrowLeft size={15} /> Voltar
      </button>

      {/* Series Header */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 flex flex-col md:flex-row gap-6">
        <div className="w-44 aspect-[3/4] rounded-xl overflow-hidden bg-[#100B18] border border-[var(--color-border)] shrink-0 mx-auto md:mx-0">
          {series.cover_url ? (
            <img src={series.cover_url} alt={series.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-4 text-center font-display font-bold">
              {series.title}
            </div>
          )}
        </div>

        <div className="flex-1 space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-mono text-[var(--color-primary)]">
              {series.status === 'FINALIZADO' ? 'FINALIZADO' : series.status === 'HIATO' ? 'HIATO' : 'EM LANÇAMENTO'} · {series.language}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{series.title}</h1>
            <p className="text-xs text-[var(--color-text-muted)]">
              Autor: <strong className="text-[var(--color-text)]">{series.author}</strong> · {series.genres.join(', ') || 'Sem gêneros'}
            </p>
          </div>

          <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
            {series.synopsis}
          </p>

          {/* Rating & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {firstChapter && (
              <button
                type="button"
                onClick={() => onOpenReader(series.id, firstChapter.id, 1)}
                className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <BookOpen size={15} />
                Ler Capítulo {firstChapter.number}
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleFavorite}
              className={`px-4 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isFavorite
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/15 text-[var(--color-primary)]'
                  : 'border-[var(--color-border)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
              }`}
            >
              <Heart size={14} className={isFavorite ? 'fill-current' : ''} />
              {isFavorite ? 'Favoritada' : 'Favoritar'}
            </button>

            <div className="inline-flex items-center gap-1.5">
              <BookmarkCheck size={14} className="text-[var(--color-text-muted)]" />
              <select
                aria-label="Status na biblioteca"
                value={libraryStatus}
                onChange={(e) => handleLibraryStatusChange(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]"
              >
                <option value="">Adicionar à Biblioteca...</option>
                <option value="LENDO">Lendo</option>
                <option value="PLANEJO_LER">Planejo Ler</option>
                <option value="CONCLUIDO">Concluído</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
            <div className="flex items-center gap-1">
              <span>Sua nota:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => void handleRate(star)}
                  className="p-0.5 cursor-pointer"
                  aria-label={`Avaliar com ${star} estrelas`}
                >
                  <Star
                    size={15}
                    className={
                      star <= (userRating || Math.round(series.rating_avg || 0))
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-white/25'
                    }
                  />
                </button>
              ))}
              <span className="font-mono ml-1">
                {series.rating_avg ? series.rating_avg.toFixed(1) : '0.0'} ({series.rating_count || 0})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Chapters List */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold">
          Capítulos ({chapters.length})
        </h2>

        {chapters.length === 0 ? (
          <div className="p-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-center text-xs text-[var(--color-text-muted)]">
            Nenhum capítulo publicado para esta obra ainda.
          </div>
        ) : (
          <div className="space-y-2">
            {chapters.map((chap) => {
              const isOffline = sogaStorage
                .getOfflineChapters()
                .some((o) => o.chapter_id === chap.id);
              return (
                <div
                  key={chap.id}
                  className="p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenReader(series.id, chap.id, 1)}
                    className="flex-1 text-left min-w-0 cursor-pointer group"
                  >
                    <div className="font-display text-sm font-bold truncate group-hover:text-[var(--color-primary)]">
                      Capítulo {chap.number} — {chap.title}
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      {chap.pages_count} páginas {!chap.published && '· Rascunho'}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={downloadingChapterId === chap.id}
                    onClick={() => void handleDownloadOffline(chap)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      isOffline
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-[var(--color-border)] hover:border-[var(--color-primary)] text-[var(--color-text-muted)] hover:text-white'
                    }`}
                  >
                    {isOffline ? <Check size={13} /> : <Download size={13} />}
                    <span>{downloadingChapterId === chap.id ? 'Baixando...' : isOffline ? 'Offline' : 'Baixar'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Real Firestore Comments */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold flex items-center gap-2">
          <MessageSquare size={18} className="text-[var(--color-primary)]" />
          Comentários da Comunidade ({comments.length})
        </h2>

        <form onSubmit={handlePostComment} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
          <textarea
            rows={3}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={
              isVisitor
                ? 'Entre com sua conta Google verificada para comentar nesta obra...'
                : 'Compartilhe sua impressão sobre esta obra...'
            }
            maxLength={1000}
            className="w-full text-xs p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] resize-none"
          />
          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--color-text-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={isSpoiler}
                onChange={(e) => setIsSpoiler(e.target.checked)}
                className="accent-[var(--color-primary)]"
              />
              Marcar como spoiler
            </label>
            <button
              type="submit"
              disabled={submittingComment}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Send size={13} />
              {submittingComment ? 'Enviando...' : 'Publicar'}
            </button>
          </div>
        </form>

        <div className="space-y-2.5">
          {comments.length === 0 ? (
            <p className="text-xs text-[var(--color-text-muted)] py-4">
              Nenhum comentário ainda. Seja o primeiro leitor a comentar!
            </p>
          ) : (
            comments.map((cmt) => (
              <div
                key={cmt.id}
                className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {cmt.user_avatar ? (
                      <img
                        src={cmt.user_avatar}
                        alt={cmt.username}
                        className="w-7 h-7 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#7526C7] to-[#F12D70] flex items-center justify-center text-[11px] font-bold text-white shrink-0">
                        {cmt.username[0]?.toUpperCase() || 'Y'}
                      </div>
                    )}
                    <span className="text-xs font-mono font-semibold truncate">@{cmt.username}</span>
                    <span className="text-[11px] text-[var(--color-text-muted)]">
                      {new Date(cmt.created_at).toLocaleDateString('pt-BR')}
                    </span>
                    {cmt.status !== 'VISIBLE' && (
                      <span className="text-[10px] font-mono text-amber-400">[{cmt.status}]</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleReportComment(cmt.id)}
                      className="text-xs text-[var(--color-text-muted)] hover:text-amber-400 cursor-pointer"
                      title="Denunciar"
                    >
                      <Flag size={13} />
                    </button>
                    {canModerate && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await yomiFirestore.moderateComment(
                              cmt.id,
                              cmt.status === 'HIDDEN' ? 'VISIBLE' : 'HIDDEN',
                            );
                            await loadComments();
                          }}
                          className="text-xs text-[var(--color-text-muted)] hover:text-amber-300 cursor-pointer"
                          title="Ocultar/Exibir"
                        >
                          <EyeOff size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await yomiFirestore.deleteComment(cmt.id);
                            await loadComments();
                          }}
                          className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[var(--color-text)] leading-relaxed">
                  {cmt.is_spoiler && (
                    <span className="text-amber-400 font-mono text-[11px] mr-2">[SPOILER]</span>
                  )}
                  {cmt.content}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
