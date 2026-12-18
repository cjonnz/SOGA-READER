import React, { useCallback, useEffect, useState } from 'react';
import { Lightbulb, ThumbsUp, Plus, X, Loader2 } from 'lucide-react';
import { SuggestionItem } from '../../types';
import { yomiFirestore } from '../../services/yomiFirestore';
import { useAuth } from '../../hooks/useAuth';
import { toast } from '../ui/toaster';

interface SuggestionsViewProps {
  onRequireAuth?: () => void;
}

export const SuggestionsView: React.FC<SuggestionsViewProps> = ({ onRequireAuth }) => {
  const { user, profile, isVisitor } = useAuth();
  const [items, setItems] = useState<SuggestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SuggestionItem['category']>('OBRA');
  const [submitting, setSubmitting] = useState(false);

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      const list = await yomiFirestore.listSuggestions();
      setItems(list);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSuggestions();
  }, [loadSuggestions]);

  const handleOpenCreate = () => {
    if (isVisitor || !user || !profile) {
      onRequireAuth?.();
      return;
    }
    setShowCreateModal(true);
  };

  const handleVote = async (suggestionId: string) => {
    if (isVisitor || !user || !profile) {
      onRequireAuth?.();
      return;
    }
    try {
      await yomiFirestore.voteSuggestion(suggestionId);
      await loadSuggestions();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao registrar voto.');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSubmitting(true);
    try {
      await yomiFirestore.createSuggestion({
        username: profile.username,
        title: title.trim(),
        description: description.trim(),
        category,
      });
      toast.success('Sugestão enviada à equipe editorial!');
      setTitle('');
      setDescription('');
      setShowCreateModal(false);
      await loadSuggestions();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar sugestão.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Lightbulb size={22} className="text-[var(--color-primary)]" />
            Pedidos & Sugestões
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">
            Solicite novas obras ou melhorias para a equipe YOMI e vote nas ideias da comunidade
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer w-fit"
        >
          <Plus size={15} />
          Nova Sugestão
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center text-xs text-[var(--color-text-muted)] gap-2">
          <Loader2 size={16} className="animate-spin text-[var(--color-primary)]" />
          Carregando sugestões do Firestore...
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] text-center text-xs text-[var(--color-text-muted)]">
          Nenhuma sugestão registrada ainda. Envie a primeira proposta da comunidade!
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 flex items-start justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--color-text-muted)]">
                  <span className="text-[var(--color-primary)]">{item.category}</span>
                  <span>·</span>
                  <span>{item.status}</span>
                  <span>·</span>
                  <span>@{item.username}</span>
                </div>
                <h3 className="font-display text-base font-bold">{item.title}</h3>
                <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
                  {item.description}
                </p>
                {item.admin_response && (
                  <div className="mt-2 p-3 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] text-xs">
                    <span className="font-semibold text-[var(--color-primary)]">Resposta editorial: </span>
                    <span>{item.admin_response}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handleVote(item.id)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                  item.voted_by_me
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/15 text-[var(--color-primary)]'
                    : 'border-[var(--color-border)] hover:border-[var(--color-primary)] text-[var(--color-text)]'
                }`}
              >
                <ThumbsUp size={13} />
                {item.votes_count}
              </button>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[var(--color-border)] flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Enviar Sugestão à YOMI</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                  Categoria
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SuggestionItem['category'])}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]"
                >
                  <option value="OBRA">Pedido de Obra</option>
                  <option value="RECURSO">Melhoria do Leitor / Site</option>
                  <option value="CORRECAO">Correção Editorial</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                  Título
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nome da obra ou sugestão"
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] mb-1">
                  Detalhes
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={1500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o pedido..."
                  className="w-full text-xs p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text)] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs text-[var(--color-text-muted)] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Enviando...' : 'Publicar Sugestão'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
