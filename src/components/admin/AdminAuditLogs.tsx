import React, { useState } from 'react';
import { ShieldCheck, Search, Filter, Clock, Download, FileText } from 'lucide-react';
import { AuditLog } from '../../types';
import { sogaStorage } from '../../services/storage';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaButton } from '../ui/SogaButton';

export const AdminAuditLogs: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const logs = sogaStorage.getAuditLogs();

  const filteredLogs = logs.filter((log) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        log.admin_name.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.entity_type.toLowerCase().includes(q) ||
        log.entity_name.toLowerCase().includes(q) ||
        log.entity_id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const exportLogsAsJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `soga-audit-logs-${new Date().toISOString()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 font-sans text-xs sm:text-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            Trilha de Auditoria Administrativa
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Registro imutável de todas as ações de publicação, moderação, bloqueios e alterações no sistema.
          </p>
        </div>

        <SogaButton
          onClick={exportLogsAsJSON}
          variant="outline"
          size="sm"
          icon={<Download size={14} />}
        >
          Exportar Logs (.JSON)
        </SogaButton>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filtrar logs por administrador, ação ou ID de entidade..."
          className="w-full pl-9 pr-4 py-2 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none"
        />
      </div>

      {/* Logs Table */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden bg-white dark:bg-neutral-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Data / Hora</th>
                <th className="py-3 px-3">Administrador</th>
                <th className="py-3 px-3">Ação</th>
                <th className="py-3 px-3">Entidade</th>
                <th className="py-3 px-3">Detalhes</th>
                <th className="py-3 px-4 text-right">IP Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filteredLogs.map((l) => (
                <tr key={l.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/40">
                  <td className="py-3 px-4 text-neutral-500 font-mono text-[11px] whitespace-nowrap">
                    {new Date(l.created_at).toLocaleString('pt-BR')}
                  </td>

                  <td className="py-3 px-3">
                    <strong className="text-neutral-900 dark:text-neutral-100 block">
                      {l.admin_name}
                    </strong>
                    <span className="text-[10px] text-neutral-400 font-mono">
                      {l.admin_user_id}
                    </span>
                  </td>

                  <td className="py-3 px-3">
                    <SogaBadge
                      variant={
                        l.action.includes('BLOCK') || l.action.includes('DELETE')
                          ? 'danger'
                          : l.action.includes('PUBLISH') || l.action.includes('CREATE')
                          ? 'success'
                          : 'default'
                      }
                      size="xs"
                    >
                      {l.action}
                    </SogaBadge>
                  </td>

                  <td className="py-3 px-3">
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200 block text-xs">
                      {l.entity_type}
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono truncate block max-w-[120px]">
                      {l.entity_name}
                    </span>
                  </td>

                  <td className="py-3 px-3 max-w-xs truncate text-neutral-600 dark:text-neutral-400 font-mono text-[11px]">
                    {JSON.stringify(l.after_data || l.before_data || {})}
                  </td>

                  <td className="py-3 px-4 text-right font-mono text-[10px] text-neutral-400">
                    {l.ip_hash}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
