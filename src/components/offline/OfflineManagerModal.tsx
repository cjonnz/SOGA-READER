import React, { useState, useEffect } from 'react';
import { 
  HardDrive, 
  DownloadCloud, 
  Trash2, 
  WifiOff, 
  Wifi, 
  CheckCircle2, 
  BookOpen, 
  Layers, 
  AlertCircle,
  ExternalLink,
  RefreshCw,
  FolderDown
} from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { OfflineSeries, OfflineStorageStats } from '../../types';
import { SogaButton } from '../ui/SogaButton';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaModal } from '../ui/SogaModal';

interface OfflineManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReadChapter?: (seriesId: string, chapterId: string) => void;
}

export const OfflineManagerModal: React.FC<OfflineManagerModalProps> = ({
  isOpen,
  onClose,
  onReadChapter,
}) => {
  const [stats, setStats] = useState<OfflineStorageStats>(sogaStorage.getOfflineStorageStats());
  const [offlineSeriesList, setOfflineSeriesList] = useState<OfflineSeries[]>(sogaStorage.getOfflineSeries());
  const [expandedSeriesId, setExpandedSeriesId] = useState<string | null>(null);
  const [isSimulatingOffline, setIsSimulatingOffline] = useState<boolean>(sogaStorage.isOfflineMode());

  const refreshData = () => {
    setStats(sogaStorage.getOfflineStorageStats());
    setOfflineSeriesList(sogaStorage.getOfflineSeries());
    setIsSimulatingOffline(sogaStorage.isOfflineMode());
  };

  useEffect(() => {
    if (!isOpen) return;
    refreshData();
    const unsub = sogaStorage.subscribe(refreshData);
    return () => {
      unsub();
    };
  }, [isOpen]);

  const handleDeleteChapter = (chapterId: string) => {
    sogaStorage.deleteDownloadedChapter(chapterId);
    refreshData();
  };

  const handleDeleteSeries = (seriesId: string) => {
    if (confirm('Deseja excluir todos os capítulos baixados desta obra?')) {
      sogaStorage.deleteDownloadedSeries(seriesId);
      refreshData();
    }
  };

  const handleClearAll = () => {
    if (confirm('Tem certeza que deseja apagar todo o armazenamento offline? Você precisará baixar os capítulos novamente para ler sem internet.')) {
      sogaStorage.clearAllOfflineStorage();
      refreshData();
    }
  };

  const toggleSimulatedOffline = () => {
    const newState = !isSimulatingOffline;
    sogaStorage.setOfflineMode(newState);
    setIsSimulatingOffline(newState);
  };

  return (
    <SogaModal
      isOpen={isOpen}
      onClose={onClose}
      title="Gerenciador de Armazenamento & Modo Offline"
      maxWidth="2xl"
    >
      <div className="space-y-6 text-neutral-800 dark:text-neutral-200 font-sans text-xs sm:text-sm">
        {/* Storage Meter Card */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HardDrive size={18} className="text-neutral-600 dark:text-neutral-400" />
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                Armazenamento em Disco Local
              </span>
            </div>
            <span className="font-mono text-xs font-semibold text-neutral-600 dark:text-neutral-300">
              {stats.formattedUsed} de {stats.formattedQuota} ({stats.percentage}% usado)
            </span>
          </div>

          {/* Meter Bar */}
          <div className="w-full bg-neutral-200 dark:bg-neutral-800 h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                stats.percentage > 85
                  ? 'bg-red-500'
                  : stats.percentage > 60
                  ? 'bg-amber-500'
                  : 'bg-neutral-900 dark:bg-white'
              }`}
              style={{ width: `${Math.max(stats.percentage, 1)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 pt-1">
            <div className="flex items-center gap-3">
              <span>{stats.totalSeries} {stats.totalSeries === 1 ? 'obra salva' : 'obras salvas'}</span>
              <span>•</span>
              <span>{stats.totalChapters} {stats.totalChapters === 1 ? 'capítulo disponível' : 'capítulos disponíveis'}</span>
            </div>

            {stats.totalChapters > 0 && (
              <button
                onClick={handleClearAll}
                className="text-xs text-red-600 dark:text-red-400 hover:underline flex items-center gap-1"
              >
                <Trash2 size={12} /> Limpar Todos os Downloads
              </button>
            )}
          </div>
        </div>

        {/* Offline Mode Simulator Switch */}
        <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${isSimulatingOffline ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'}`}>
              {isSimulatingOffline ? <WifiOff size={18} /> : <Wifi size={18} />}
            </div>
            <div>
              <strong className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-neutral-100 block">
                Simular Modo Offline (Sem Conexão)
              </strong>
              <p className="text-[11px] text-neutral-500">
                Teste o comportamento do leitor e da biblioteca quando o dispositivo estiver sem acesso à internet.
              </p>
            </div>
          </div>

          <button
            onClick={toggleSimulatedOffline}
            className={`px-3 py-1.5 rounded-md font-sans text-xs font-semibold transition-colors shrink-0 ${
              isSimulatingOffline
                ? 'bg-amber-500 text-white hover:bg-amber-600'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
            }`}
          >
            {isSimulatingOffline ? 'Desconectado' : 'Conectado'}
          </button>
        </div>

        {/* Downloaded Content List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-1 border-b border-neutral-200 dark:border-neutral-800">
            <h4 className="font-serif font-semibold text-sm text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <FolderDown size={16} /> Obras & Capítulos Disponíveis Offline
            </h4>
            <span className="text-xs text-neutral-400">
              Páginas em cache prontas para leitura sem rede
            </span>
          </div>

          {offlineSeriesList.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-neutral-300 dark:border-neutral-800 rounded-xl space-y-2">
              <DownloadCloud size={28} className="mx-auto text-neutral-400" />
              <p className="font-medium text-xs text-neutral-600 dark:text-neutral-400">
                Nenhum capítulo baixado no dispositivo no momento.
              </p>
              <p className="text-[11px] text-neutral-400">
                Abra qualquer obra e clique em "Baixar Capítulo" ou "Baixar Obra Completa" para salvar.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {offlineSeriesList.map((s) => {
                const isExpanded = expandedSeriesId === s.series_id;
                return (
                  <div
                    key={s.series_id}
                    className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden"
                  >
                    {/* Series Row */}
                    <div className="p-3 sm:p-4 flex items-center justify-between gap-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                      <div 
                        className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                        onClick={() => setExpandedSeriesId(isExpanded ? null : s.series_id)}
                      >
                        <img
                          src={s.cover_url}
                          alt={s.series_title}
                          className="w-10 h-14 object-cover rounded shadow-2xs shrink-0"
                        />
                        <div className="min-w-0">
                          <strong className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-neutral-100 block truncate">
                            {s.series_title}
                          </strong>
                          <div className="flex items-center gap-2 text-[11px] text-neutral-500 mt-0.5">
                            <SogaBadge size="xs" variant="outline">{s.type}</SogaBadge>
                            <span>{s.chapters.length} cap. ({s.formatted_size})</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => setExpandedSeriesId(isExpanded ? null : s.series_id)}
                          className="px-2.5 py-1 rounded text-xs text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          {isExpanded ? 'Ocultar' : 'Ver Capítulos'}
                        </button>
                        <button
                          onClick={() => handleDeleteSeries(s.series_id)}
                          className="p-1.5 rounded text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                          title="Remover todos os capítulos baixados desta obra"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Chapter Accordion List */}
                    {isExpanded && (
                      <div className="border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/40 divide-y divide-neutral-200/50 dark:divide-neutral-800/50">
                        {s.chapters.map((chap) => (
                          <div
                            key={chap.id}
                            className="p-3 pl-12 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                              <div>
                                <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                                  Capítulo {chap.chapter_number}
                                </span>
                                <span className="text-neutral-500 ml-1.5">— {chap.chapter_title}</span>
                                <div className="text-[10px] text-neutral-400 mt-0.5">
                                  {chap.page_count} páginas • {chap.formatted_size}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {onReadChapter && (
                                <button
                                  onClick={() => {
                                    onClose();
                                    onReadChapter(s.series_id, chap.id);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium text-xs hover:opacity-90"
                                >
                                  <BookOpen size={12} /> Ler
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteChapter(chap.id)}
                                className="p-1 rounded text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                                title="Excluir download deste capítulo"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500">
          <span>O SÖGA comprime automaticamente em formato WebP de alta densidade.</span>
          <SogaButton variant="secondary" size="sm" onClick={onClose}>
            Concluído
          </SogaButton>
        </div>
      </div>
    </SogaModal>
  );
};
