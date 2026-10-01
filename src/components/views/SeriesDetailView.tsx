import React, { useState } from 'react';
import { 
  ArrowLeft, 
  Play, 
  Heart, 
  BookmarkPlus, 
  BookmarkCheck, 
  Share2, 
  Star, 
  Users, 
  BookOpen, 
  CheckCircle2, 
  MessageSquare, 
  Info,
  Calendar,
  Layers,
  Clock,
  Check
} from 'lucide-react';
import { Series, Chapter, LibraryStatus } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaButton } from '../ui/SogaButton';
import { SogaBadge } from '../ui/SogaBadge';
import { CachedImage } from '../ui/CachedImage';
import { calculateEstimatedReadingTime, calculateSeriesTotalReadingTime } from '../../utils/readingTime';

interface SeriesDetailViewProps {
  seriesId: string;
  onBack: () => void;
  onOpenReader: (seriesId: string, chapterId: string, initialPage?: number) => void;
}

export const SeriesDetailView: React.FC<SeriesDetailViewProps> = ({
  seriesId,
  onBack,
  onOpenReader,
}) => {
  const series = sogaStorage.getSeriesById(seriesId);
  const chapters = sogaStorage.getChapters(seriesId).sort((a, b) => a.number - b.number);
  const library = sogaStorage.getLibrary();
  const currentLibItem = library.find((i) => i.series_id === seriesId);
  const progressList = sogaStorage.getReadingProgress(seriesId);

  // User Rating State
  const [userRating, setUserRating] = useState<number | null>(() => sogaStorage.getUserRating(seriesId));
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [ratingToast, setRatingToast] = useState<string | null>(null);
  const [seriesStats, setSeriesStats] = useState({
    rating_avg: series?.rating_avg ?? 4.5,
    rating_count: series?.rating_count ?? 1,
  });

  const handleRate = (stars: number) => {
    const res = sogaStorage.rateSeries(seriesId, stars);
    setUserRating(stars);
    setSeriesStats(res);
    setRatingToast(`Sua avaliação de ${stars} estrela${stars > 1 ? 's' : ''} foi salva! Média da obra atualizada para ★ ${res.rating_avg.toFixed(1)} (${res.rating_count} votos).`);
    setTimeout(() => setRatingToast(null), 4000);
  };

  const [commentInput, setCommentInput] = useState<string>('');
  const [isSpoiler, setIsSpoiler] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'CHAPTERS' | 'COMMENTS' | 'DETAILS'>('CHAPTERS');

  if (!series) {
    return (
      <div className="text-center py-20">
        <p className="font-serif text-lg text-neutral-600 dark:text-neutral-400">Obra não encontrada.</p>
        <SogaButton onClick={onBack} variant="outline" size="sm" className="mt-4">
          Voltar
        </SogaButton>
      </div>
    );
  }

  // Find where user stopped or first chapter
  const latestProgress = progressList[0];
  const resumeChapter = latestProgress 
    ? chapters.find((c) => c.id === latestProgress.chapter_id) || chapters[0]
    : chapters[0];

  const [shareToast, setShareToast] = useState(false);

  const handleShareSeries = async () => {
    if (!series) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#/obra/${series.id}`;
    const shareData = {
      title: `${series.title} | SÖGA Comics`,
      text: `Leia ${series.title} online gratuitamente no SÖGA Comics!`,
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareToast(true);
      setTimeout(() => setShareToast(false), 3000);
    } catch {}
  };

  const handleToggleLibrary = (status: LibraryStatus = 'READING') => {
    if (currentLibItem) {
      sogaStorage.removeFromLibrary(seriesId);
    } else {
      sogaStorage.setLibraryItem(seriesId, status, false);
    }
  };

  const handleToggleFavorite = () => {
    if (currentLibItem) {
      sogaStorage.setLibraryItem(seriesId, currentLibItem.status, !currentLibItem.is_favorite);
    } else {
      sogaStorage.setLibraryItem(seriesId, 'READING', true);
    }
  };

  const comments = sogaStorage.getComments(seriesId);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    sogaStorage.addComment({
      series_id: seriesId,
      text: commentInput.trim(),
      is_spoiler: isSpoiler,
    });
    setCommentInput('');
    setIsSpoiler(false);
  };

  if (!series) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-white dark:bg-[#18181F] rounded-2xl border border-[#E4E4E7] dark:border-neutral-800 my-8 shadow-xs">
        <h2 className="font-serif text-xl font-bold text-[#121217] dark:text-neutral-100 mb-2">Nenhuma obra encontrada</h2>
        <p className="font-sans text-xs text-neutral-500 mb-5">Esta obra não foi encontrada no catálogo editorial ou foi removida.</p>
        <button 
          onClick={onBack} 
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#FF5500] hover:bg-[#E64D00] text-white shadow-xs transition-colors cursor-pointer"
        >
          Voltar ao Catálogo
        </button>
      </div>
    );
  }

  // Total estimated reading time
  const totalPages = chapters.reduce((acc, c) => acc + (c.page_count || 0), 0);
  const seriesTotalReadingTime = calculateSeriesTotalReadingTime(totalPages, series.type);

  return (
    <div className="space-y-8 pb-20">
      {/* Top Navigation Back */}
      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-sans transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Voltar ao catálogo</span>
        </button>
      </div>

      {/* Editorial Header Card */}
      <div className="flex flex-col md:flex-row gap-6 lg:gap-10 items-start">
        {/* Main Cover Protagonist */}
        <div className="w-48 sm:w-56 lg:w-64 flex-shrink-0 mx-auto md:mx-0 shadow-lg rounded-md overflow-hidden">
          <CachedImage
            src={series.cover_url}
            alt={series.title}
            className="w-full aspect-[2/3] object-cover"
          />
        </div>

        {/* Metadata & Actions */}
        <div className="flex-1 space-y-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 mb-2 font-sans">
              <SogaBadge variant="default" size="sm">
                {series.type}
              </SogaBadge>
              <SogaBadge variant="outline" size="sm">
                {series.status === 'ONGOING' ? 'Em Lançamento' : 'Concluído'}
              </SogaBadge>
              <SogaBadge variant="subtle" size="sm">
                {series.age_rating}
              </SogaBadge>
              <span className="text-xs text-neutral-400 font-sans ml-1">
                {series.year}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-neutral-100">
              {series.title}
            </h1>

            {series.alternative_titles && series.alternative_titles.length > 0 && (
              <p className="font-sans text-xs text-neutral-500 italic">
                {series.alternative_titles.join(' • ')}
              </p>
            )}
          </div>

          {/* Creators */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-sans text-neutral-600 dark:text-neutral-400 pt-1">
            <div>
              <span className="text-neutral-400">Roteiro:</span> <strong className="text-neutral-800 dark:text-neutral-200">{series.author}</strong>
            </div>
            <div>
              <span className="text-neutral-400">Arte:</span> <strong className="text-neutral-800 dark:text-neutral-200">{series.artist}</strong>
            </div>
            <div>
              <span className="text-neutral-400">Direção:</span> <span className="uppercase">{series.reading_direction}</span>
            </div>
          </div>

          {/* Community Stats Aggregate + Reading Time Estimate */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-3 px-4 rounded-lg bg-neutral-100/60 dark:bg-neutral-900/60 border border-neutral-200/80 dark:border-neutral-800/80 text-xs font-sans">
            <div>
              <span className="text-neutral-400 block text-[10px] uppercase">Lendo Agora</span>
              <strong className="text-neutral-900 dark:text-neutral-100 text-sm">
                {series.active_readers_count.toLocaleString('pt-BR')}
              </strong>
            </div>
            <div>
              <span className="text-neutral-400 block text-[10px] uppercase">Leitores Totais</span>
              <strong className="text-neutral-900 dark:text-neutral-100 text-sm">
                {series.readers_count.toLocaleString('pt-BR')}
              </strong>
            </div>
            <div>
              <span className="text-neutral-400 block text-[10px] uppercase">Querem Ler</span>
              <strong className="text-neutral-900 dark:text-neutral-100 text-sm">
                {series.want_to_read_count.toLocaleString('pt-BR')}
              </strong>
            </div>
            <div>
              <span className="text-neutral-400 block text-[10px] uppercase">Avaliação</span>
              <div className="flex items-center gap-1">
                <Star size={13} className="text-amber-500 fill-amber-500" />
                <strong className="text-neutral-900 dark:text-neutral-100 text-sm">
                  {seriesStats.rating_avg.toFixed(1)}
                </strong>
                <span className="text-[10px] text-neutral-400">({seriesStats.rating_count})</span>
              </div>
            </div>
            <div>
              <span className="text-neutral-400 block text-[10px] uppercase">Tempo Total Est.</span>
              <div className="flex items-center gap-1">
                <Clock size={13} className="text-orange-500" />
                <strong className="text-neutral-900 dark:text-neutral-100 text-sm font-semibold">
                  ~{seriesTotalReadingTime.formatted}
                </strong>
              </div>
            </div>
          </div>

          {/* Description */}
          <p className="font-sans text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed max-w-3xl">
            {series.description}
          </p>

          {/* Genres / Tags */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {series.genres.map((g) => (
              <span
                key={g}
                className="text-[11px] px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 font-sans"
              >
                {g}
              </span>
            ))}
            {series.tags?.map((t) => (
              <span
                key={t}
                className="text-[11px] px-2 py-0.5 rounded text-neutral-500 dark:text-neutral-400 font-sans border border-neutral-200 dark:border-neutral-800"
              >
                #{t}
              </span>
            ))}
          </div>

          {/* Call to Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-3">
            {resumeChapter && (
              <SogaButton
                onClick={() => onOpenReader(series.id, resumeChapter.id)}
                variant="primary"
                size="md"
                icon={<Play size={16} fill="currentColor" />}
              >
                {latestProgress ? `Continuar Cap. ${resumeChapter.number}` : `Começar a Ler (Cap. ${resumeChapter.number})`}
              </SogaButton>
            )}

            <SogaButton
              onClick={() => handleToggleLibrary('READING')}
              variant={currentLibItem ? 'secondary' : 'outline'}
              size="md"
              icon={currentLibItem ? <BookmarkCheck size={16} className="text-emerald-600" /> : <BookmarkPlus size={16} />}
            >
              {currentLibItem ? 'Na Biblioteca' : 'Salvar na Biblioteca'}
            </SogaButton>

            <button
              onClick={handleToggleFavorite}
              className={`p-2.5 rounded-md border transition-colors cursor-pointer ${
                currentLibItem?.is_favorite
                  ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
              title="Favoritar obra"
            >
              <Heart size={18} fill={currentLibItem?.is_favorite ? 'currentColor' : 'none'} />
            </button>

            <button
              onClick={handleShareSeries}
              className="p-2.5 rounded-md border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              title="Compartilhar obra (WhatsApp, Twitter, Link)"
            >
              <Share2 size={18} />
            </button>
          </div>

          {/* --- COMPONENTE INTERATIVO DE AVALIAÇÃO (1 A 5 ESTRELAS) --- */}
          <div className="pt-2">
            <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/90 dark:bg-neutral-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 font-serif">
                    Avaliar esta Obra
                  </span>
                  {userRating !== null ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold border border-amber-500/20">
                      Sua nota: ★ {userRating}/5
                    </span>
                  ) : (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-200/70 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 font-medium">
                      Não avaliada
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-sans">
                  {userRating !== null
                    ? 'Você já avaliou esta obra. Toque em uma estrela para alterar sua nota.'
                    : 'Classifique esta obra de 1 a 5 estrelas para calibrar o catálogo da comunidade.'}
                </p>
              </div>

              {/* 5 Estrelas Interativas com Hover e Tooltip */}
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <div 
                  className="flex items-center gap-1"
                  onMouseLeave={() => setHoverRating(null)}
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const activeStar = hoverRating !== null ? hoverRating : (userRating || 0);
                    const isFilled = star <= activeStar;
                    const labels = ['', 'Ruim', 'Razoável', 'Bom', 'Muito Bom', 'Obra-prima'];

                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleRate(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        className="p-1 rounded-md transition-all hover:scale-125 cursor-pointer focus:outline-none focus:ring-1 focus:ring-amber-500"
                        title={`${star} estrela${star > 1 ? 's' : ''} — ${labels[star]}`}
                      >
                        <Star
                          size={22}
                          className={`transition-colors duration-150 ${
                            isFilled
                              ? 'text-amber-500 fill-amber-500 drop-shadow-xs'
                              : 'text-neutral-300 dark:text-neutral-700 hover:text-amber-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 min-w-[70px] text-center font-sans">
                  {hoverRating !== null
                    ? ['', '1★ Ruim', '2★ Razoável', '3★ Bom', '4★ Muito Bom', '5★ Obra-prima'][hoverRating]
                    : userRating !== null
                    ? `★ ${userRating}/5`
                    : 'Toque para votar'}
                </span>
              </div>
            </div>

            {/* Toast de Confirmação */}
            {ratingToast && (
              <div className="mt-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 px-3 py-2 rounded-lg flex items-center gap-2 animate-in fade-in transition-all">
                <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <span>{ratingToast}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs: Capítulos, Comentários, Detalhes */}
      <div className="border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex gap-6 font-sans text-sm">
          <button
            onClick={() => setActiveTab('CHAPTERS')}
            className={`pb-3 font-medium transition-colors relative ${
              activeTab === 'CHAPTERS'
                ? 'text-neutral-900 dark:text-neutral-100 font-semibold border-b-2 border-neutral-900 dark:border-white'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            Capítulos ({chapters.length})
          </button>
          <button
            onClick={() => setActiveTab('COMMENTS')}
            className={`pb-3 font-medium transition-colors relative ${
              activeTab === 'COMMENTS'
                ? 'text-neutral-900 dark:text-neutral-100 font-semibold border-b-2 border-neutral-900 dark:border-white'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            Comunidade & Comentários ({comments.length})
          </button>
          <button
            onClick={() => setActiveTab('DETAILS')}
            className={`pb-3 font-medium transition-colors relative ${
              activeTab === 'DETAILS'
                ? 'text-neutral-900 dark:text-neutral-100 font-semibold border-b-2 border-neutral-900 dark:border-white'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            Ficha Técnica & Direitos
          </button>
        </div>
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'CHAPTERS' && (
        <div className="space-y-2">
          {chapters.length === 0 ? (
            <p className="text-sm text-neutral-400 py-8 text-center font-sans">
              Nenhum capítulo publicado ainda nesta obra.
            </p>
          ) : (
            chapters.map((chap) => {
              const chapProgress = progressList.find((p) => p.chapter_id === chap.id);
              const isRead = chapProgress?.completed;
              const chapReadingTime = calculateEstimatedReadingTime(chap.page_count, series.type);

              return (
                <div
                  key={chap.id}
                  onClick={() => onOpenReader(series.id, chap.id)}
                  className="flex items-center justify-between p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-bold ${
                        isRead
                          ? 'bg-neutral-100 text-neutral-400 dark:bg-neutral-800'
                          : 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                      }`}
                    >
                      {chap.number}
                    </div>
                    <div>
                      <h4 className="font-serif text-sm font-semibold text-neutral-900 dark:text-neutral-100 group-hover:text-neutral-600 dark:group-hover:text-neutral-300">
                        {chap.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 font-sans text-[11px] text-neutral-400 mt-0.5">
                        <span>{chap.page_count} páginas</span>
                        <span className="text-neutral-300 dark:text-neutral-700">•</span>
                        <span className="inline-flex items-center gap-1 font-medium text-orange-600 dark:text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded text-[10px]">
                          <Clock size={11} className="text-orange-500" />
                          {chapReadingTime.formatted}
                        </span>
                        <span className="text-neutral-300 dark:text-neutral-700">•</span>
                        <span>{new Date(chap.published_at || chap.created_at).toLocaleDateString('pt-BR')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-sans text-neutral-500">
                    {chapProgress && !isRead && (
                      <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        {chapProgress.percentage}% lido
                      </span>
                    )}
                    {isRead && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 size={13} /> Lido
                      </span>
                    )}
                    <span className="text-neutral-800 dark:text-neutral-200 font-medium group-hover:underline">
                      Ler →
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'COMMENTS' && (
        <div className="space-y-6 max-w-2xl">
          {/* Post Comment Form */}
          <form onSubmit={handleAddComment} className="p-4 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
            <h4 className="font-serif text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Deixe sua reflexão sobre a obra
            </h4>
            <textarea
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Compartilhe seus pensamentos e teorias com a comunidade..."
              rows={3}
              className="w-full text-xs sm:text-sm p-3 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSpoiler}
                  onChange={(e) => setIsSpoiler(e.target.checked)}
                  className="rounded text-neutral-900"
                />
                <span>Contém Spoiler da história</span>
              </label>
              <SogaButton type="submit" size="sm" disabled={!commentInput.trim()}>
                Enviar Comentário
              </SogaButton>
            </div>
          </form>

          {/* Comments List */}
          <div className="space-y-3">
            {comments.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center font-sans">
                Ainda não há comentários gerais sobre esta obra.
              </p>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 space-y-2 text-xs font-sans"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src={c.user_avatar}
                        alt={c.user_name}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                        {c.user_name}
                      </span>
                      {c.is_official && (
                        <span className="text-[9px] px-1.5 py-0.2 bg-neutral-900 text-white rounded font-bold uppercase">
                          OFICIAL
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-neutral-400">
                      {new Date(c.created_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>

                  {c.is_spoiler ? (
                    <div className="p-2.5 rounded bg-neutral-100 dark:bg-neutral-800/70 text-neutral-500">
                      <span className="font-bold text-amber-600 dark:text-amber-400 mr-2">
                        ⚠ SPOILER REVELADO:
                      </span>
                      {c.text}
                    </div>
                  ) : (
                    <p className="text-neutral-800 dark:text-neutral-200 leading-relaxed">
                      {c.text}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'DETAILS' && (
        <div className="space-y-4 max-w-xl text-xs font-sans text-neutral-700 dark:text-neutral-300">
          <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 space-y-3">
            <h4 className="font-serif text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Informações de Direitos e Publicação
            </h4>
            <div className="space-y-2">
              <div>
                <span className="text-neutral-400 block text-[11px]">Licença Editorial:</span>
                <p className="font-medium text-neutral-800 dark:text-neutral-200">
                  {series.source_license || 'SÖGA Publishing Network'}
                </p>
              </div>
              <div>
                <span className="text-neutral-400 block text-[11px]">Diretrizes de Leitura:</span>
                <p>
                  Obra adaptada para leitura em modo {series.reader_mode} com orientação {series.reading_direction}.
                </p>
              </div>
              {series.editorial_notes && (
                <div>
                  <span className="text-neutral-400 block text-xs">Nota Editorial:</span>
                  <p className="italic text-neutral-600 dark:text-neutral-400">{series.editorial_notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast de Compartilhamento da Obra */}
      {shareToast && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-neutral-900/95 text-white text-xs font-medium border border-orange-500/50 shadow-2xl flex items-center gap-2 pointer-events-none animate-bounce">
          <Check size={16} className="text-orange-400 stroke-[2.5]" />
          <span>Link da obra copiado para a área de transferência!</span>
        </div>
      )}
    </div>
  );
};
