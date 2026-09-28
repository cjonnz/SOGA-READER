import React, { useState } from 'react';
import { ThumbsUp, MessageSquare, Plus, Pin, CheckCircle2, Filter } from 'lucide-react';
import { Suggestion, SuggestionCategory, SuggestionStatus } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaButton } from '../ui/SogaButton';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaModal } from '../ui/SogaModal';

export const SuggestionsView: React.FC = () => {
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<SuggestionCategory>('NEW_FEATURE');

  const suggestions = sogaStorage.getSuggestions();

  const filtered = suggestions.filter((s) => {
    if (selectedStatus === 'ALL') return true;
    return s.status === selectedStatus;
  });

  const handleVote = (id: string) => {
    sogaStorage.toggleSuggestionVote(id);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    sogaStorage.addSuggestion({
      title: title.trim(),
      description: description.trim(),
      type,
    });
    setTitle('');
    setDescription('');
    setIsModalOpen(false);
  };

  const getStatusBadge = (status: SuggestionStatus) => {
    switch (status) {
      case 'IMPLEMENTED':
        return <SogaBadge variant="success" size="xs">Implementada</SogaBadge>;
      case 'IN_DEVELOPMENT':
        return <SogaBadge variant="accent" size="xs">Em Desenvolvimento</SogaBadge>;
      case 'PLANNED':
        return <SogaBadge variant="subtle" size="xs">Planejada</SogaBadge>;
      case 'UNDER_REVIEW':
        return <SogaBadge variant="warning" size="xs">Em Análise</SogaBadge>;
      case 'TESTING':
        return <SogaBadge variant="accent" size="xs">Em Testes</SogaBadge>;
      case 'RECEIVED':
      default:
        return <SogaBadge variant="outline" size="xs">Recebida</SogaBadge>;
    }
  };

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-neutral-900 dark:text-neutral-100">
            Sugestões & Comunidade
          </h1>
          <p className="font-sans text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Compartilhe ideias para aprimorar o SÖGA e vote nas funcionalidades prioritárias.
          </p>
        </div>

        <SogaButton
          onClick={() => setIsModalOpen(true)}
          variant="primary"
          size="sm"
          icon={<Plus size={15} />}
        >
          Nova Sugestão
        </SogaButton>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-sans">
        {[
          { key: 'ALL', label: 'Todas' },
          { key: 'RECEIVED', label: 'Recebidas' },
          { key: 'UNDER_REVIEW', label: 'Em Análise' },
          { key: 'IN_DEVELOPMENT', label: 'Em Desenvolvimento' },
          { key: 'IMPLEMENTED', label: 'Implementadas' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedStatus(tab.key)}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
              selectedStatus === tab.key
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-semibold'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Suggestions List */}
      <div className="space-y-3">
        {filtered.map((sug) => (
          <div
            key={sug.id}
            className={`p-4 sm:p-5 rounded-lg border transition-all ${
              sug.is_pinned 
                ? 'border-neutral-400 dark:border-neutral-600 bg-white dark:bg-neutral-900/90 shadow-xs' 
                : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40'
            }`}
          >
            <div className="flex items-start gap-4">
              {/* Vote Button */}
              <button
                onClick={() => handleVote(sug.id)}
                className={`flex flex-col items-center justify-center w-12 py-2 rounded-md border transition-all select-none ${
                  sug.user_has_voted
                    ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-900'
                    : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-400'
                }`}
                title={sug.user_has_voted ? 'Remover voto' : 'Votar nesta sugestão'}
              >
                <ThumbsUp size={15} />
                <span className="font-mono text-xs font-bold mt-1">
                  {sug.votes_count}
                </span>
              </button>

              {/* Body */}
              <div className="flex-1 min-w-0 space-y-1.5 font-sans">
                <div className="flex items-center gap-2 flex-wrap">
                  {sug.is_pinned && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase">
                      <Pin size={11} /> Fixado
                    </span>
                  )}
                  {getStatusBadge(sug.status)}
                  <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold">
                    {sug.type.replace('_', ' ')}
                  </span>
                </div>

                <h3 className="font-serif text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  {sug.title}
                </h3>

                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {sug.description}
                </p>

                {/* Author Info */}
                <div className="flex items-center gap-2 text-[11px] text-neutral-400 pt-1">
                  <img
                    src={sug.user_avatar}
                    alt={sug.user_name}
                    className="w-4 h-4 rounded-full object-cover"
                  />
                  <span>Sugerido por {sug.user_name}</span>
                  <span>•</span>
                  <span>{new Date(sug.created_at).toLocaleDateString('pt-BR')}</span>
                </div>

                {/* Editorial Team Official Response */}
                {sug.official_response && (
                  <div className="mt-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200/80 dark:border-neutral-700/80 text-xs">
                    <span className="font-bold text-neutral-900 dark:text-neutral-100 block mb-0.5">
                      Resposta da Equipe Editorial SÖGA:
                    </span>
                    <p className="text-neutral-700 dark:text-neutral-300">
                      {sug.official_response}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* New Suggestion Modal */}
      <SogaModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Enviar Nova Sugestão"
        subtitle="Ideias para novos recursos, melhorias no leitor ou conteúdos"
        maxWidth="md"
      >
        <form onSubmit={handleCreate} className="space-y-4 font-sans text-xs">
          <div>
            <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              Categoria
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as SuggestionCategory)}
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
            >
              <option value="NEW_FEATURE">Nova Funcionalidade</option>
              <option value="READER_IMPROVEMENT">Melhoria no Leitor</option>
              <option value="APP_IMPROVEMENT">Melhoria no Aplicativo</option>
              <option value="WEB_IMPROVEMENT">Melhoria na Plataforma Web</option>
              <option value="SERIES_SUGGESTION">Sugestão de Obra</option>
              <option value="BUG">Problema Encontrado (Bug)</option>
              <option value="OTHER">Outros</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              Título da Ideia
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Modo Leitura Contínua sem interrupções"
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none text-sm"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              Descrição Detalhada
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o que gostaria de ver e como isso melhora a experiência de leitura..."
              rows={4}
              className="w-full p-2.5 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none text-xs"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SogaButton variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </SogaButton>
            <SogaButton variant="primary" size="sm" type="submit">
              Publicar Sugestão
            </SogaButton>
          </div>
        </form>
      </SogaModal>
    </div>
  );
};
