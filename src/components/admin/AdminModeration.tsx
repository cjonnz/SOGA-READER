import React, { useState } from 'react';
import { 
  ShieldAlert, 
  Check, 
  Trash2, 
  EyeOff, 
  Lock, 
  Clock, 
  AlertCircle, 
  MessageSquare, 
  UserX 
} from 'lucide-react';
import { ModerationReport } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaButton } from '../ui/SogaButton';

export const AdminModeration: React.FC = () => {
  const [filter, setFilter] = useState<'PENDING' | 'RESOLVED' | 'DISMISSED' | 'ALL'>('PENDING');
  const reports = sogaStorage.getReports();

  const filteredReports = reports.filter((r) => {
    if (filter === 'ALL') return true;
    return r.status === filter;
  });

  const handleResolve = (
    report: ModerationReport, 
    action: 'DISMISS' | 'HIDE_COMMENT' | 'DELETE_COMMENT' | 'BLOCK_USER'
  ) => {
    if (action === 'DISMISS') {
      sogaStorage.resolveReport(report.id, 'DISMISSED', 'Denúncia descartada pelo moderador.');
    } else {
      if (action === 'HIDE_COMMENT') {
        sogaStorage.setCommentModeration(report.target_id, 'HIDDEN');
      } else if (action === 'DELETE_COMMENT') {
        sogaStorage.setCommentModeration(report.target_id, 'DELETED');
      } else if (action === 'BLOCK_USER') {
        sogaStorage.setUserStatus(report.target_id, 'BLOCKED', 'Usuário bloqueado por violação de conduta.');
      }
      sogaStorage.resolveReport(report.id, 'RESOLVED', `Ação executada: ${action}`);
    }
  };

  return (
    <div className="space-y-6 font-sans text-xs sm:text-sm">
      {/* Header */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <h2 className="font-serif text-xl sm:text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
          Central de Moderação & Denúncias
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Fila de revisão de comentários, spoilers não sinalizados e comportamentos da comunidade.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
        {[
          { key: 'PENDING', label: 'Pendentes' },
          { key: 'RESOLVED', label: 'Resolvidas' },
          { key: 'DISMISSED', label: 'Descartadas' },
          { key: 'ALL', label: 'Todas as Ocorrências' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key as any)}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
              filter === tab.key
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-semibold'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Queue */}
      <div className="space-y-3">
        {filteredReports.length === 0 ? (
          <div className="p-8 text-center border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-neutral-900">
            <Check className="mx-auto text-emerald-500 mb-2" size={28} />
            <p className="font-serif text-base text-neutral-900 dark:text-neutral-100">
              Nenhuma denúncia pendente nesta fila!
            </p>
            <span className="text-xs text-neutral-400">A comunidade está segura e dentro das diretrizes.</span>
          </div>
        ) : (
          filteredReports.map((r) => (
            <div
              key={r.id}
              className="p-4 sm:p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SogaBadge
                    variant={r.status === 'PENDING' ? 'warning' : r.status === 'RESOLVED' ? 'success' : 'subtle'}
                    size="xs"
                  >
                    {r.status}
                  </SogaBadge>
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100 uppercase text-[10px] tracking-wider">
                    {r.target_type} • Motivo: {r.reason}
                  </span>
                </div>
                <span className="text-[11px] text-neutral-400">
                  Denunciado em {new Date(r.created_at).toLocaleString('pt-BR')}
                </span>
              </div>

              {/* Content Preview */}
              {r.target_preview && (
                <div className="p-3 rounded bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 text-xs">
                  <span className="text-neutral-400 block text-[10px] uppercase font-bold mb-1">
                    Conteúdo Denunciado:
                  </span>
                  <p className="text-neutral-800 dark:text-neutral-200 font-sans italic">
                    "{r.target_preview}"
                  </p>
                </div>
              )}

              {/* Reporter Info */}
              <div className="flex items-center justify-between text-xs text-neutral-500 pt-1">
                <span>Denunciado por: <strong>{r.reporter_name}</strong></span>
                <span>ID do Alvo: <code className="font-mono text-[11px]">{r.target_id}</code></span>
              </div>

              {/* Action Buttons if Pending */}
              {r.status === 'PENDING' && (
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <SogaButton
                    onClick={() => handleResolve(r, 'DISMISS')}
                    variant="ghost"
                    size="sm"
                    icon={<Check size={13} />}
                  >
                    Descartar Denúncia
                  </SogaButton>

                  <SogaButton
                    onClick={() => handleResolve(r, 'HIDE_COMMENT')}
                    variant="outline"
                    size="sm"
                    icon={<EyeOff size={13} />}
                  >
                    Ocultar Comentário
                  </SogaButton>

                  <SogaButton
                    onClick={() => handleResolve(r, 'DELETE_COMMENT')}
                    variant="danger"
                    size="sm"
                    icon={<Trash2 size={13} />}
                  >
                    Excluir Comentário
                  </SogaButton>

                  <SogaButton
                    onClick={() => handleResolve(r, 'BLOCK_USER')}
                    variant="danger"
                    size="sm"
                    icon={<Lock size={13} />}
                  >
                    Bloquear Usuário Infrator
                  </SogaButton>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
