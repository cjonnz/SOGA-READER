import React, { useState } from 'react';
import { 
  ThumbsUp, 
  Pin, 
  MessageSquare, 
  Check, 
  Send, 
  Filter 
} from 'lucide-react';
import { Suggestion, SuggestionStatus } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaButton } from '../ui/SogaButton';

export const AdminSuggestions: React.FC = () => {
  const suggestions = sogaStorage.getSuggestions();
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const handleStatusChange = (id: string, newStatus: SuggestionStatus) => {
    sogaStorage.updateSuggestionStatus(id, newStatus);
  };

  const handleTogglePin = (id: string, currentPin?: boolean) => {
    sogaStorage.updateSuggestionStatus(id, undefined, undefined, !currentPin);
  };

  const handleSaveReply = (id: string) => {
    if (!replyText.trim()) return;
    sogaStorage.updateSuggestionStatus(id, undefined, replyText.trim());
    setActiveReplyId(null);
    setReplyText('');
  };

  return (
    <div className="space-y-6 font-sans text-xs sm:text-sm">
      {/* Header */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <h2 className="font-serif text-xl sm:text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
          Gerenciamento de Sugestões da Comunidade
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Responda oficialmente, atualize o roadmap (Em desenvolvimento, Implementada) e fixe itens prioritários.
        </p>
      </div>

      {/* Suggestions List */}
      <div className="space-y-4">
        {suggestions.map((sug) => (
          <div
            key={sug.id}
            className={`p-4 sm:p-5 rounded-lg border bg-white dark:bg-neutral-900 space-y-3 ${
              sug.is_pinned ? 'border-amber-400 dark:border-amber-600' : 'border-neutral-200 dark:border-neutral-800'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold font-mono px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-xs">
                  ▲ {sug.votes_count} votos
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  {sug.type.replace('_', ' ')}
                </span>
                {sug.is_pinned && (
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase flex items-center gap-0.5">
                    <Pin size={11} /> Fixado
                  </span>
                )}
              </div>

              {/* Status Selector */}
              <div className="flex items-center gap-2">
                <span className="text-neutral-400 text-xs">Status:</span>
                <select
                  value={sug.status}
                  onChange={(e) => handleStatusChange(sug.id, e.target.value as SuggestionStatus)}
                  className="p-1 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs font-semibold focus:outline-none"
                >
                  <option value="RECEIVED">Recebida</option>
                  <option value="UNDER_REVIEW">Em Análise</option>
                  <option value="PLANNED">Planejada</option>
                  <option value="IN_DEVELOPMENT">Em Desenvolvimento</option>
                  <option value="TESTING">Em Testes</option>
                  <option value="IMPLEMENTED">Implementada</option>
                  <option value="REJECTED">Recusada</option>
                  <option value="DUPLICATE">Duplicada</option>
                </select>

                <button
                  onClick={() => handleTogglePin(sug.id, sug.is_pinned)}
                  className={`p-1.5 rounded border text-xs ${
                    sug.is_pinned 
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950 text-amber-600' 
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-400'
                  }`}
                  title={sug.is_pinned ? 'Desafixar sugestão' : 'Fixar no topo'}
                >
                  <Pin size={13} />
                </button>
              </div>
            </div>

            <div>
              <h3 className="font-serif text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {sug.title}
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                {sug.description}
              </p>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-neutral-400">
              <img
                src={sug.user_avatar}
                alt={sug.user_name}
                className="w-4 h-4 rounded-full object-cover"
              />
              <span>{sug.user_name}</span>
              <span>•</span>
              <span>{new Date(sug.created_at).toLocaleDateString('pt-BR')}</span>
            </div>

            {/* Official Editorial Reply Display */}
            {sug.admin_response ? (
              <div className="p-3 rounded bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-neutral-900 dark:text-neutral-100">
                    Resposta Oficial Editorial:
                  </span>
                  <button
                    onClick={() => {
                      setActiveReplyId(sug.id);
                      setReplyText(sug.admin_response || '');
                    }}
                    className="text-[11px] text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                  >
                    Editar resposta
                  </button>
                </div>
                <p className="text-neutral-700 dark:text-neutral-300">{sug.admin_response}</p>
              </div>
            ) : (
              <div>
                {activeReplyId === sug.id ? (
                  <div className="space-y-2 pt-2">
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Escreva a resposta oficial da equipe SÖGA..."
                      rows={2}
                      className="w-full p-2 border border-neutral-300 dark:border-neutral-700 rounded bg-transparent text-xs focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <SogaButton variant="ghost" size="sm" onClick={() => setActiveReplyId(null)}>
                        Cancelar
                      </SogaButton>
                      <SogaButton variant="primary" size="sm" onClick={() => handleSaveReply(sug.id)}>
                        Salvar Resposta
                      </SogaButton>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setActiveReplyId(sug.id);
                      setReplyText('');
                    }}
                    className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1"
                  >
                    <MessageSquare size={13} />
                    <span>Adicionar resposta oficial</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
