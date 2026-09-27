import React, { useState, useEffect } from 'react';
import { 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Play, 
  Eye, 
  Trash2, 
  Calendar, 
  Layers, 
  ChevronUp, 
  ChevronDown, 
  RefreshCw, 
  Plus,
  BookOpen,
  ShieldAlert
} from 'lucide-react';
import { ProcessingJob, Chapter, Series, PageItem, FileValidationResult } from '../../types';
import { sogaStorage } from '../../services/storage';
import { FileValidator } from '../../utils/fileValidator';
import { SogaButton } from '../ui/SogaButton';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaModal } from '../ui/SogaModal';

export const AdminUploadProcessing: React.FC<{
  initialSeriesId?: string;
  onPreviewChapter?: (seriesId: string, chapterId: string) => void;
}> = ({ initialSeriesId, onPreviewChapter }) => {
  const allSeries = sogaStorage.getSeries();
  const [jobs, setJobs] = useState<ProcessingJob[]>(sogaStorage.getProcessingJobs());

  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(
    initialSeriesId || allSeries[0]?.id || ''
  );
  const [chapterNumber, setChapterNumber] = useState<number>(2);
  const [chapterTitle, setChapterTitle] = useState<string>('O Despertar do Vazio');
  const [isScheduled, setIsScheduled] = useState<boolean>(false);
  const [scheduledAt, setScheduledAt] = useState<string>('2026-09-25T18:00');

  // Drag & drop state
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [activeJob, setActiveJob] = useState<ProcessingJob | null>(jobs[0] || null);
  const [validationReport, setValidationReport] = useState<FileValidationResult | null>(null);

  // Sync with storage updates (e.g., pipeline stages)
  useEffect(() => {
    const unsub = sogaStorage.subscribe(() => {
      const updatedJobs = sogaStorage.getProcessingJobs();
      setJobs(updatedJobs);
      if (activeJob) {
        const found = updatedJobs.find((j) => j.upload_id === activeJob.upload_id);
        if (found) {
          setActiveJob(found);
          if (found.extracted_pages && found.extracted_pages.length > 0) {
            setActivePages(found.extracted_pages);
          }
        }
      }
    });
    return () => {
      unsub();
    };
  }, [activeJob]);

  // Page Editor state
  const [activePages, setActivePages] = useState<PageItem[]>(
    activeJob?.extracted_pages && activeJob.extracted_pages.length > 0
      ? activeJob.extracted_pages
      : [
          { 
            id: 'p-default-1', 
            chapter_id: 'temp', 
            page_number: 1, 
            image_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80', 
            width: 1080, 
            height: 1620, 
            storage_path: 'soga-vault/temp/p1.webp', 
            format: 'WEBP', 
            file_size: 142000, 
            checksum: 'sha256-default1', 
            created_at: new Date().toISOString() 
          },
          { 
            id: 'p-default-2', 
            chapter_id: 'temp', 
            page_number: 2, 
            image_url: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1000&q=80', 
            width: 1080, 
            height: 1620, 
            storage_path: 'soga-vault/temp/p2.webp', 
            format: 'WEBP', 
            file_size: 156000, 
            checksum: 'sha256-default2', 
            created_at: new Date().toISOString() 
          },
          { 
            id: 'p-default-3', 
            chapter_id: 'temp', 
            page_number: 3, 
            image_url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=1000&q=80', 
            width: 1080, 
            height: 1620, 
            storage_path: 'soga-vault/temp/p3.webp', 
            format: 'WEBP', 
            file_size: 139000, 
            checksum: 'sha256-default3', 
            created_at: new Date().toISOString() 
          },
          { 
            id: 'p-default-4', 
            chapter_id: 'temp', 
            page_number: 4, 
            image_url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=80', 
            width: 1080, 
            height: 1620, 
            storage_path: 'soga-vault/temp/p4.webp', 
            format: 'WEBP', 
            file_size: 148000, 
            checksum: 'sha256-default4', 
            created_at: new Date().toISOString() 
          },
        ]
  );

  const [selectedPageForPreview, setSelectedPageForPreview] = useState<PageItem | null>(null);

  // Handle Drag Over
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      processIncomingFile(files[0]);
    } else {
      processIncomingFile({ name: 'capitulo_02_o_vazio.cbz', size: 48 * 1024 * 1024, type: 'application/x-cbz' });
    }
  };

  const handleManualUploadSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processIncomingFile(e.target.files[0]);
    }
  };

  const processIncomingFile = (file: { name: string; size: number; type?: string }) => {
    // Executa validação estrita com FileValidator
    const report = FileValidator.validate(file);
    setValidationReport(report);

    // Se o arquivo for inválido, interrompe o pipeline e não enfileira
    if (!report.isValid) {
      return;
    }

    // Auto-preenchimento inteligente de número e título se detectados
    if (report.metadata.suggestedChapterNumber !== undefined) {
      setChapterNumber(report.metadata.suggestedChapterNumber);
    }
    if (report.metadata.suggestedTitle) {
      setChapterTitle(report.metadata.suggestedTitle);
    }

    simulateUpload(file.name, file.size, report);
  };

  const simulateUpload = (fileName: string, fileSize: number, report?: FileValidationResult) => {
    const ext = report?.detectedFormat || (fileName.split('.').pop()?.toUpperCase() as any) || 'CBZ';
    const newJob = sogaStorage.createUploadJob({
      series_id: selectedSeriesId,
      chapter_number: chapterNumber,
      chapter_title: chapterTitle,
      filename: fileName,
      file_size: fileSize,
      format: (['PDF', 'CBZ', 'CBR', 'ZIP', 'EPUB', 'CB7'].includes(ext) ? ext : 'CBZ') as any,
      page_count: report?.metadata.estimatedPageCount || 18,
    });
    setActiveJob(newJob);
    if (newJob.extracted_pages) {
      setActivePages(newJob.extracted_pages);
    }
  };

  // Reorder Pages
  const movePage = (index: number, direction: 'UP' | 'DOWN') => {
    const newPages = [...activePages];
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newPages.length) return;

    const temp = newPages[index];
    newPages[index] = newPages[targetIndex];
    newPages[targetIndex] = temp;

    // Recalculate page numbers
    newPages.forEach((p, idx) => {
      p.page_number = idx + 1;
    });

    setActivePages(newPages);
  };

  // Remove Page
  const removePage = (index: number) => {
    const newPages = activePages.filter((_, i) => i !== index);
    newPages.forEach((p, idx) => {
      p.page_number = idx + 1;
    });
    setActivePages(newPages);
  };

  // Replace page image
  const replacePageImage = (index: number) => {
    const newPages = [...activePages];
    newPages[index].image_url = 'https://images.unsplash.com/photo-1549887534-1541e9326642?auto=format&fit=crop&w=1000&q=80';
    setActivePages(newPages);
  };

  // Final Publish to SÖGA Catalog
  const handlePublishChapter = () => {
    if (!selectedSeriesId) return;

    const newChap: Chapter = {
      id: `chap-${selectedSeriesId.replace('soga-', '')}-${String(chapterNumber).padStart(3, '0')}`,
      series_id: selectedSeriesId,
      number: chapterNumber,
      title: chapterTitle || `Capítulo ${chapterNumber}`,
      order: chapterNumber,
      pages: activePages,
      page_count: activePages.length,
      status: isScheduled ? 'SCHEDULED' : 'PUBLISHED',
      scheduled_at: isScheduled ? scheduledAt : undefined,
      published_at: isScheduled ? undefined : new Date().toISOString(),
      views_count: 0,
      comments_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    sogaStorage.saveChapter(newChap);

    // Enviar notificação push para leitores inscritos / seguidores da obra
    const targetSeries = allSeries.find((s) => s.id === selectedSeriesId);
    sogaStorage.sendPushNotification({
      type: 'NEW_CHAPTER',
      title: `Novo Capítulo: ${targetSeries?.title || 'Obra'}`,
      body: `O Capítulo ${chapterNumber} ("${newChap.title}") já está disponível para leitura no catálogo SÖGA!`,
      series_id: selectedSeriesId,
      chapter_id: newChap.id,
      action_label: `Ler Cap. ${chapterNumber}`,
    });

    // Audit log
    sogaStorage.logAudit({
      action: isScheduled ? 'SCHEDULE_CHAPTER' : 'PUBLISH_CHAPTER',
      entity_type: 'CHAPTER',
      entity_id: newChap.id,
      entity_name: `Capítulo ${chapterNumber} — ${newChap.title}`,
      after_data: {
        series_id: selectedSeriesId,
        chapter_number: chapterNumber,
        pages_count: activePages.length,
        scheduled: isScheduled ? scheduledAt : false,
      },
    });

    alert(
      isScheduled 
        ? `Capítulo ${chapterNumber} agendado com sucesso para ${scheduledAt}!` 
        : `Capítulo ${chapterNumber} publicado no catálogo com sucesso!`
    );
  };

  return (
    <div className="space-y-8 font-sans text-xs sm:text-sm">
      {/* Header */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <h2 className="font-serif text-xl sm:text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
          Upload & Central de Processamento
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Ingestão automatizada de arquivos PDF, CBZ, CBR, extração e normalização WebP para o leitor.
        </p>
      </div>

      {/* Target Series & Metadata configuration */}
      <div className="p-4 sm:p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-4">
        <h3 className="font-serif text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <Layers size={16} className="text-neutral-500" />
          Configuração do Capítulo de Destino
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Obra */}
          <div>
            <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1 text-xs">
              Obra *
            </label>
            <select
              value={selectedSeriesId}
              onChange={(e) => setSelectedSeriesId(e.target.value)}
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none"
            >
              {allSeries.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.type})
                </option>
              ))}
            </select>
          </div>

          {/* Número do Capítulo */}
          <div>
            <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1 text-xs">
              Número do Capítulo *
            </label>
            <input
              type="number"
              step="0.1"
              value={chapterNumber}
              onChange={(e) => setChapterNumber(parseFloat(e.target.value) || 1)}
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none"
            />
          </div>

          {/* Título do Capítulo */}
          <div>
            <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1 text-xs">
              Título do Capítulo
            </label>
            <input
              type="text"
              value={chapterTitle}
              onChange={(e) => setChapterTitle(e.target.value)}
              placeholder="Ex: O Despertar da Espada"
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-900 dark:text-neutral-100 text-xs focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* DRAG & DROP ZONE (Section 4 & 5) */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition-all ${
          isDragging
            ? 'border-neutral-900 bg-neutral-100 dark:border-white dark:bg-neutral-800'
            : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 hover:border-neutral-400'
        }`}
      >
        <div className="max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto text-neutral-600 dark:text-neutral-300">
            <UploadCloud size={24} />
          </div>

          <div>
            <h3 className="font-serif text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Arraste e solte o arquivo do capítulo aqui
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              Formatos suportados: <strong>PDF, CBZ, CBR, CB7, EPUB, ZIP</strong> ou pastas de imagens.
            </p>
          </div>

          <div className="pt-2">
            <label className="inline-block">
              <input
                type="file"
                accept=".pdf,.cbz,.cbr,.zip,.epub,image/*"
                onChange={handleManualUploadSelect}
                className="hidden"
              />
              <span className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium text-xs cursor-pointer hover:opacity-90">
                Selecionar Arquivo no Computador
              </span>
            </label>
          </div>

          <div className="text-[11px] text-neutral-400 pt-2 flex items-center justify-center gap-1">
            <ShieldAlert size={12} />
            <span>O arquivo original é protegido em bucket privado e nunca exposto aos leitores.</span>
          </div>
        </div>
      </div>

      {/* RELATÓRIO DE VALIDAÇÃO (FileValidator Utility) */}
      {validationReport && (
        <div className={`p-4 sm:p-5 rounded-lg border transition-all ${
          validationReport.isValid
            ? validationReport.hasWarnings
              ? 'border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20'
              : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
            : 'border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/30'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200/60 dark:border-neutral-800">
            <div className="flex items-center gap-2.5">
              {validationReport.isValid ? (
                <CheckCircle2 size={20} className={validationReport.hasWarnings ? 'text-amber-500' : 'text-emerald-500'} />
              ) : (
                <AlertTriangle size={20} className="text-red-500" />
              )}
              <div>
                <h4 className="font-serif font-semibold text-sm text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  Relatório de Integridade Pré-Upload (FileValidator)
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                    validationReport.isValid
                      ? validationReport.hasWarnings
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                      : 'bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200'
                  }`}>
                    {validationReport.isValid ? (validationReport.hasWarnings ? 'Aprovado com Ressalvas' : 'Verificado & Seguro') : 'Bloqueado por Validação'}
                  </span>
                </h4>
                <p className="text-xs text-neutral-500">
                  {validationReport.metadata.cleanName}.{validationReport.metadata.extension} • {validationReport.formattedSize}
                </p>
              </div>
            </div>

            <button
              onClick={() => setValidationReport(null)}
              className="text-xs text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 self-end sm:self-auto"
            >
              Fechar Relatório
            </button>
          </div>

          {/* Validation Checklist Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 text-xs">
            <div className="p-2.5 rounded bg-white dark:bg-neutral-900/80 border border-neutral-200/60 dark:border-neutral-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">
                Extensão & Formato
              </span>
              <div className="flex items-center justify-between font-mono">
                <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                  .{validationReport.metadata.extension.toUpperCase()}
                </span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  {validationReport.detectedFormat || 'Desconhecido'}
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded bg-white dark:bg-neutral-900/80 border border-neutral-200/60 dark:border-neutral-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">
                MIME Type Declarado
              </span>
              <div className="font-mono text-[11px] text-neutral-700 dark:text-neutral-300 truncate" title={validationReport.mimeType}>
                {validationReport.mimeType}
              </div>
            </div>

            <div className="p-2.5 rounded bg-white dark:bg-neutral-900/80 border border-neutral-200/60 dark:border-neutral-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">
                Limite Rígido de Tamanho
              </span>
              <div className="flex items-center justify-between font-mono">
                <span className="text-neutral-800 dark:text-neutral-200">{validationReport.formattedSize}</span>
                <span className="text-[10px] text-neutral-400">Máx: 250 MB</span>
              </div>
            </div>
          </div>

          {/* Errors list if any */}
          {validationReport.errors.length > 0 && (
            <div className="p-3 rounded bg-red-100/60 dark:bg-red-950/40 border border-red-200 dark:border-red-900 space-y-1 mt-1">
              <span className="text-xs font-bold text-red-800 dark:text-red-300 block">
                Falhas impeditivas detectadas:
              </span>
              <ul className="list-disc list-inside text-xs text-red-700 dark:text-red-400 space-y-0.5">
                {validationReport.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Warnings list if any */}
          {validationReport.warnings.length > 0 && (
            <div className="p-3 rounded bg-amber-100/60 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 space-y-1 mt-1">
              <span className="text-xs font-bold text-amber-800 dark:text-amber-300 block">
                Avisos do verificador:
              </span>
              <ul className="list-disc list-inside text-xs text-amber-700 dark:text-amber-400 space-y-0.5">
                {validationReport.warnings.map((warn, i) => (
                  <li key={i}>{warn}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Autofill helper from filename */}
          {(validationReport.metadata.suggestedChapterNumber !== undefined || validationReport.metadata.suggestedTitle) && (
            <div className="mt-2.5 pt-2.5 border-t border-neutral-200/60 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
                <BookOpen size={13} className="text-[#FF5500]" />
                <span>
                  Metadados sugeridos pelo nome do arquivo:{' '}
                  <strong>
                    Capítulo {validationReport.metadata.suggestedChapterNumber ?? chapterNumber} — "{validationReport.metadata.suggestedTitle || chapterTitle}"
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (validationReport.metadata.suggestedChapterNumber !== undefined) {
                    setChapterNumber(validationReport.metadata.suggestedChapterNumber);
                  }
                  if (validationReport.metadata.suggestedTitle) {
                    setChapterTitle(validationReport.metadata.suggestedTitle);
                  }
                }}
                className="px-2.5 py-1 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium text-[11px] hover:opacity-90 transition-opacity"
              >
                Aplicar aos Campos do Capítulo
              </button>
            </div>
          )}
        </div>
      )}

      {/* PIPELINE DE PROCESSAMENTO (Section 6 & 7) */}
      {activeJob && (
        <div className="p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-700 dark:text-neutral-300">
                <FileText size={16} />
              </div>
              <div>
                <strong className="text-sm text-neutral-900 dark:text-neutral-100 block">
                  {activeJob.original_filename}
                </strong>
                <span className="text-[11px] text-neutral-400">
                  {activeJob.original_format} • {(activeJob.file_size / (1024 * 1024)).toFixed(1)} MB
                </span>
              </div>
            </div>

            <SogaBadge
              variant={
                activeJob.processing_status === 'READY'
                  ? 'success'
                  : activeJob.processing_status === 'PROCESSING'
                  ? 'accent'
                  : activeJob.processing_status === 'VALIDATING'
                  ? 'warning'
                  : 'subtle'
              }
              size="xs"
            >
              {activeJob.processing_status}
            </SogaBadge>
          </div>

          {/* Progress Bar & Status Message */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-neutral-500">
              <span>{activeJob.stage_message}</span>
              <span className="font-mono font-bold text-neutral-800 dark:text-neutral-200">
                {activeJob.progress_pct}%
              </span>
            </div>
            <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-neutral-900 dark:bg-white h-full transition-all duration-300 rounded-full"
                style={{ width: `${activeJob.progress_pct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ORGANIZAÇÃO DO CAPÍTULO & REORDENAÇÃO DE PÁGINAS (Section 8 & 9) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-3">
          <div>
            <h3 className="font-serif text-lg font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Layers size={17} className="text-neutral-500" />
              Páginas Extraídas ({activePages.length})
            </h3>
            <p className="text-xs text-neutral-500">
              Reordene, exclua páginas repetidas, substitua com erro e revise a diagramação.
            </p>
          </div>

          {/* Scheduling & Publish Actions */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isScheduled}
                onChange={(e) => setIsScheduled(e.target.checked)}
                className="rounded"
              />
              <span className="flex items-center gap-1">
                <Calendar size={13} /> Agendar Publicação
              </span>
            </label>

            {isScheduled && (
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="p-1.5 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent text-xs text-neutral-800 dark:text-neutral-200"
              />
            )}

            <SogaButton
              onClick={handlePublishChapter}
              variant="primary"
              size="sm"
              icon={isScheduled ? <Clock size={14} /> : <CheckCircle2 size={14} />}
            >
              {isScheduled ? 'Agendar Capítulo' : 'Publicar no Catálogo'}
            </SogaButton>
          </div>
        </div>

        {/* Page Grid (Section 9 - Reordenação e Edição de Páginas) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
          {activePages.map((page, index) => (
            <div
              key={page.id || `p-${index}`}
              className="group relative rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1.5 space-y-1.5 shadow-2xs hover:shadow-md transition-shadow"
            >
              {/* Thumbnail Container */}
              <div 
                className="aspect-[2/3] bg-neutral-100 dark:bg-neutral-800 rounded overflow-hidden relative cursor-pointer"
                onClick={() => setSelectedPageForPreview(page)}
              >
                <img
                  src={page.image_url}
                  alt={`Página ${page.page_number}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  loading="lazy"
                />

                {/* Page Badge Number */}
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px] font-bold">
                  #{page.page_number}
                </span>

                {/* Quick overlay preview button */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <Eye size={18} />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-1 text-[11px] text-neutral-500 px-0.5">
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => movePage(index, 'UP')}
                    disabled={index === 0}
                    className="p-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-20"
                    title="Mover para esquerda/anterior"
                  >
                    <ChevronUp size={12} className="-rotate-90" />
                  </button>
                  <button
                    onClick={() => movePage(index, 'DOWN')}
                    disabled={index === activePages.length - 1}
                    className="p-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-20"
                    title="Mover para direita/próxima"
                  >
                    <ChevronDown size={12} className="-rotate-90" />
                  </button>
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => replacePageImage(index)}
                    className="p-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                    title="Substituir imagem"
                  >
                    <RefreshCw size={11} />
                  </button>
                  <button
                    onClick={() => removePage(index)}
                    className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950 text-neutral-400 hover:text-red-600"
                    title="Remover página"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Page Preview Modal */}
      {selectedPageForPreview && (
        <SogaModal
          isOpen={true}
          onClose={() => setSelectedPageForPreview(null)}
          title={`Página ${selectedPageForPreview.page_number} — Prévia Detalhada`}
          maxWidth="2xl"
        >
          <div className="space-y-4">
            <div className="max-h-[70vh] overflow-y-auto rounded bg-neutral-950 flex items-center justify-center p-2">
              <img
                src={selectedPageForPreview.image_url}
                alt={`Página ${selectedPageForPreview.page_number}`}
                className="max-h-[65vh] object-contain rounded"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-neutral-500 font-mono">
              <span>Dimensões: {selectedPageForPreview.width} x {selectedPageForPreview.height} px</span>
              <span>Formato: Normalizado WEBP (Qualidade 90)</span>
            </div>
          </div>
        </SogaModal>
      )}
    </div>
  );
};
