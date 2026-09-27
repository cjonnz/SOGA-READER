import React, { useState, useEffect, useCallback } from 'react';
import { 
  MessageSquare, 
  Send, 
  Heart, 
  AlertTriangle, 
  Check, 
  User,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import { Comment } from '../../types';
import { sogaStorage } from '../../services/storage';
import { supabase } from '../../lib/supabase';

interface ChapterCommentsSectionProps {
  seriesId: string;
  chapterId: string;
  chapterNumber: number;
  chapterTitle?: string;
  readerTheme?: 'sepia' | 'dark' | 'gray' | 'white' | 'amoled';
}

export const ChapterCommentsSection: React.FC<ChapterCommentsSectionProps> = ({
  seriesId,
  chapterId,
  chapterNumber,
  chapterTitle,
  readerTheme = 'dark',
}) => {
  const currentUser = sogaStorage.getCurrentUser();
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [commentText, setCommentText] = useState<string>('');
  const [isSpoiler, setIsSpoiler] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Carregar comentários reais do Supabase (com fallback e união do storage local)
  const fetchComments = useCallback(async () => {
    setIsLoading(true);
    const localComments = sogaStorage.getComments(seriesId, chapterId);

    try {
      // Tenta buscar da tabela oficial 'comentarios' do Supabase
      const { data, error } = await supabase
        .from('comentarios')
        .select('*')
        .or(`chapter_id.eq.${chapterId},capitulo_id.eq.${chapterId}`)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        // Normaliza os registros vindos do Supabase para a interface Comment
        const mappedRemote: Comment[] = data.map((item: any) => ({
          id: String(item.id || item.comentario_id || `remote-${Date.now()}`),
          user_id: item.user_id || item.usuario_id || 'anonymous',
          user_name: item.user_name || item.autor || item.nome_leitor || 'Leitor SÖGA',
          user_avatar: item.user_avatar || item.avatar_url || currentUser.avatar_url,
          user_role: item.user_role || (item.is_official ? 'EDITOR' : 'READER'),
          series_id: item.series_id || item.obra_id || seriesId,
          chapter_id: item.chapter_id || item.capitulo_id || chapterId,
          text: item.text || item.conteudo || item.texto || '',
          is_spoiler: Boolean(item.is_spoiler || item.contem_spoiler),
          is_official: Boolean(item.is_official || item.oficial),
          likes_count: Number(item.likes_count ?? item.curtidas ?? 0),
          user_has_liked: false,
          moderation_status: item.moderation_status || 'APPROVED',
          created_at: item.created_at || item.data_criacao || new Date().toISOString(),
        }));

        // Junta remoto e local sem duplicados
        const ids = new Set(mappedRemote.map(c => c.id));
        const merged = [...mappedRemote, ...localComments.filter(c => !ids.has(c.id))];
        setComments(merged);
      } else {
        // Usa comentários locais caso a tabela no Supabase esteja vazia ou não criada
        setComments(localComments);
      }
    } catch (err) {
      console.warn('[SÖGA Comments] Fallback para armazenamento local:', err);
      setComments(localComments);
    } finally {
      setIsLoading(false);
    }
  }, [seriesId, chapterId, currentUser.avatar_url]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Enviar novo comentário
  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const trimmed = commentText.trim();

    // 1. Salva imediatamente no storage local para feedback ultra-rápido
    sogaStorage.addComment({
      series_id: seriesId,
      chapter_id: chapterId,
      text: trimmed,
      is_spoiler: isSpoiler,
    });

    // 2. Tenta persistir no Supabase (tabela comentarios)
    try {
      await supabase.from('comentarios').insert({
        chapter_id: chapterId,
        capitulo_id: chapterId,
        series_id: seriesId,
        obra_id: seriesId,
        text: trimmed,
        conteudo: trimmed,
        texto: trimmed,
        user_id: currentUser.id,
        user_name: currentUser.name,
        autor: currentUser.name,
        user_avatar: currentUser.avatar_url,
        avatar_url: currentUser.avatar_url,
        is_spoiler: isSpoiler,
        contem_spoiler: isSpoiler,
        likes_count: 0,
        curtidas: 0,
        created_at: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('[SÖGA Supabase] Nota: Comentário salvo localmente. Sincronização pendente com Supabase:', err);
    }

    setCommentText('');
    setIsSpoiler(false);
    setIsSubmitting(false);
    setFeedbackMsg('Comentário publicado no capítulo!');
    setTimeout(() => setFeedbackMsg(null), 3500);

    // Atualiza a lista
    fetchComments();
  };

  // Curtir comentário
  const handleLike = async (commentId: string) => {
    const updated = sogaStorage.likeComment(commentId);
    
    // Atualiza estado local
    setComments(prev => prev.map(c => {
      if (c.id === commentId) {
        const hasLiked = !c.user_has_liked;
        return {
          ...c,
          user_has_liked: hasLiked,
          likes_count: hasLiked ? (c.likes_count || 0) + 1 : Math.max(0, (c.likes_count || 1) - 1),
        };
      }
      return c;
    }));

    // Tenta atualizar no Supabase se existir
    if (updated) {
      try {
        await supabase
          .from('comentarios')
          .update({ 
            likes_count: updated.likes_count,
            curtidas: updated.likes_count 
          })
          .eq('id', commentId);
      } catch (err) {
        // Fallback silencioso
      }
    }
  };

  // Classes de cores de acordo com o fundo do leitor
  const isLight = readerTheme === 'white' || readerTheme === 'sepia';
  const containerClasses = isLight 
    ? 'bg-white text-neutral-900 border-neutral-200 shadow-sm' 
    : 'bg-[#121217] text-neutral-100 border-neutral-800 shadow-xl';
  const cardBgClasses = isLight
    ? 'bg-[#F8F9FA] border-neutral-200/80 text-neutral-800'
    : 'bg-[#181820] border-neutral-800 text-neutral-200';
  const inputBgClasses = isLight
    ? 'bg-white border-neutral-300 text-neutral-900 placeholder-neutral-400 focus:border-[#FF5500]'
    : 'bg-[#0E0E12] border-neutral-700/80 text-neutral-100 placeholder-neutral-500 focus:border-[#FF5500]';

  return (
    <section 
      id="secao-comentarios-capitulo"
      aria-label="Comentários do Capítulo"
      className={`w-full max-w-3xl mx-auto my-12 rounded-2xl border p-4 sm:p-7 select-text transition-colors duration-200 ${containerClasses}`}
      onClick={(e) => e.stopPropagation()} // Impede fechar/abrir HUD ao interagir com comentários
    >
      {/* Cabeçalho da Seção */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-neutral-200/60 dark:border-neutral-800/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-[#FF5500]/10 text-[#FF5500]">
              <MessageSquare size={22} className="stroke-[2.2]" />
            </span>
            <h3 className="font-serif text-lg sm:text-xl font-bold tracking-tight">
              Comentários do Capítulo {chapterNumber}
            </h3>
          </div>
          <p className="font-sans text-xs text-neutral-500 dark:text-neutral-400 mt-1 pl-10">
            {chapterTitle ? `"${chapterTitle}" • ` : ''}
            {comments.length} {comments.length === 1 ? 'reflexão registrada' : 'reflexões registradas'}
          </p>
        </div>

        <button
          onClick={fetchComments}
          className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-sans text-neutral-500 hover:text-[#FF5500] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          title="Atualizar comentários do Supabase"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Feedback Toast */}
      {feedbackMsg && (
        <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-sans flex items-center gap-2 animate-fade-in">
          <Check size={16} />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Caixa de Criação de Comentário */}
      <form onSubmit={handleSubmitComment} className="mt-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <img
            src={currentUser.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
            alt={currentUser.name}
            className="w-8 h-8 rounded-full object-cover border border-[#FF5500]/40 shrink-0"
          />
          <span className="font-sans text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            {currentUser.name}
          </span>
          {currentUser.role === 'SUPER_ADMIN' && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FF5500]/15 text-[#FF5500] font-mono font-bold uppercase tracking-wider">
              Admin
            </span>
          )}
        </div>

        <div className="relative">
          <textarea
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Compartilhe suas teorias, impressões e detalhes deste capítulo..."
            rows={3}
            className={`w-full p-3.5 text-xs sm:text-sm font-sans rounded-xl border outline-none resize-none transition-all ${inputBgClasses}`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs font-sans text-neutral-600 dark:text-neutral-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isSpoiler}
              onChange={(e) => setIsSpoiler(e.target.checked)}
              className="rounded accent-[#FF5500] w-4 h-4 cursor-pointer"
            />
            <span className="flex items-center gap-1">
              <AlertTriangle size={14} className={isSpoiler ? 'text-amber-500' : 'text-neutral-400'} />
              <span>Contém Spoiler da história</span>
            </span>
          </label>

          <button
            type="submit"
            disabled={!commentText.trim() || isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF5500] hover:bg-[#E64D00] disabled:opacity-40 disabled:pointer-events-none text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Send size={15} />
            <span>{isSubmitting ? 'Enviando...' : 'Publicar Comentário'}</span>
          </button>
        </div>
      </form>

      {/* Lista de Comentários */}
      <div className="mt-8 space-y-3.5">
        <h4 className="font-sans text-xs uppercase tracking-wider font-semibold text-neutral-400">
          Discussões Recentes ({comments.length})
        </h4>

        {comments.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-800">
            <MessageSquare size={28} className="mx-auto mb-2 text-[#FF5500] opacity-80" />
            <p className="font-serif text-sm font-medium text-neutral-800 dark:text-neutral-200">
              Nenhuma reflexão neste capítulo ainda
            </p>
            <p className="font-sans text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
              Seja o primeiro leitor a compartilhar suas impressões e teorias com a comunidade!
            </p>
          </div>
        ) : (
          comments.map((comment) => (
            <CommentCard 
              key={comment.id} 
              comment={comment} 
              cardBgClasses={cardBgClasses} 
              onLike={() => handleLike(comment.id)} 
            />
          ))
        )}
      </div>
    </section>
  );
};

// Componente individual de Comentário com visualização de Spoiler e Curtidas
const CommentCard: React.FC<{
  comment: Comment;
  cardBgClasses: string;
  onLike: () => void;
}> = ({ comment, cardBgClasses, onLike }) => {
  const [revealed, setRevealed] = useState<boolean>(!comment.is_spoiler);

  // Formatação amigável de data
  const formattedDate = (() => {
    try {
      const d = new Date(comment.created_at);
      return d.toLocaleDateString('pt-BR', { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Recente';
    }
  })();

  return (
    <article className={`p-4 rounded-xl border transition-all ${cardBgClasses}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src={comment.user_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
            alt={comment.user_name}
            className="w-8 h-8 rounded-full object-cover shrink-0 border border-neutral-300 dark:border-neutral-700"
          />
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-sans text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                {comment.user_name}
              </span>
              {comment.is_official && (
                <span className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.2 bg-[#FF5500] text-white rounded-full font-bold uppercase tracking-wider">
                  <ShieldCheck size={10} /> Oficial
                </span>
              )}
            </div>
            <span className="font-sans text-[10px] text-neutral-400 block mt-0.5">
              {formattedDate}
            </span>
          </div>
        </div>

        {/* Botão de Curtida */}
        <button
          onClick={onLike}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer border ${
            comment.user_has_liked
              ? 'bg-[#FFF0EB] dark:bg-[#3D1400]/40 border-[#FF5500]/40 text-[#FF5500]'
              : 'border-transparent text-neutral-500 hover:text-[#FF5500] hover:bg-neutral-100 dark:hover:bg-neutral-800'
          }`}
          title={comment.user_has_liked ? 'Descurtir comentário' : 'Curtir este comentário'}
        >
          <Heart 
            size={14} 
            className={comment.user_has_liked ? 'fill-[#FF5500] text-[#FF5500]' : ''} 
          />
          <span>{comment.likes_count || 0}</span>
        </button>
      </div>

      {/* Corpo do comentário com proteção de Spoiler */}
      <div className="mt-3 pl-10.5">
        {comment.is_spoiler && !revealed ? (
          <button
            onClick={() => setRevealed(true)}
            className="w-full text-left p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-neutral-600 dark:text-neutral-300 hover:bg-amber-500/15 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <AlertTriangle size={14} />
              <span>Aviso de Spoiler</span>
            </div>
            <p className="font-sans text-xs text-neutral-500 mt-0.5">
              Clique aqui para revelar o comentário oculto deste leitor.
            </p>
          </button>
        ) : (
          <p className="font-sans text-xs sm:text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap">
            {comment.text}
          </p>
        )}
      </div>
    </article>
  );
};
