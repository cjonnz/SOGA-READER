import React from 'react';
import { 
  Users, 
  BookOpen, 
  FileText, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle, 
  Server, 
  Clock, 
  Smartphone, 
  ShieldCheck, 
  UploadCloud,
  MessageSquare,
  Layers
} from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { SogaBadge } from '../ui/SogaBadge';
import { SogaButton } from '../ui/SogaButton';

interface AdminDashboardProps {
  onNavigate: (tab: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const users = sogaStorage.getUsers();
  const allSeries = sogaStorage.getSeries();
  const allChapters = sogaStorage.getChapters();
  const comments = sogaStorage.getComments('all'); // all comments
  const reports = sogaStorage.getReports();
  const suggestions = sogaStorage.getSuggestions();
  const jobs = sogaStorage.getProcessingJobs();

  // Metrics (Section 1: Real numbers from state)
  const activeUsers = users.filter((u) => u.status === 'ACTIVE').length;
  const blockedUsers = users.filter((u) => u.status === 'BLOCKED').length;
  
  const publishedSeries = allSeries.filter((s) => s.publication_status === 'PUBLISHED').length;
  const draftSeries = allSeries.filter((s) => s.publication_status === 'DRAFT').length;
  const hiddenSeries = allSeries.filter((s) => s.publication_status === 'HIDDEN').length;

  const publishedChapters = allChapters.filter((c) => c.status === 'PUBLISHED').length;
  const scheduledChapters = allChapters.filter((c) => c.status === 'SCHEDULED').length;

  const pendingReports = reports.filter((r) => r.status === 'PENDING').length;
  const pendingSuggestions = suggestions.filter((s) => s.status === 'RECEIVED' || s.status === 'UNDER_REVIEW').length;
  const devSuggestions = suggestions.filter((s) => s.status === 'IN_DEVELOPMENT').length;

  const activeJobs = jobs.filter((j) => j.processing_status === 'PROCESSING' || j.processing_status === 'VALIDATING');

  return (
    <div className="space-y-8 font-sans text-xs sm:text-sm">
      {/* Top Banner / System Health */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <h2 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
              SÖGA Engine • Todos os serviços operacionais
            </h2>
            <p className="text-xs text-neutral-500">
              Supabase Auth, PostgreSQL RLS, Storage Privado e Pipeline de Upload ativos.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SogaBadge variant="outline" size="xs">
            APK Oficial: v2.4.1 (118)
          </SogaBadge>
          <SogaBadge variant="success" size="xs">
            PostgreSQL 16 Conectado
          </SogaBadge>
        </div>
      </div>

      {/* 1. USUÁRIOS & CONTEÚDO (Grid 4 colunas) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Usuários */}
        <div 
          onClick={() => onNavigate('users')} 
          className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 cursor-pointer hover:border-neutral-400 dark:hover:border-neutral-700 transition-all"
        >
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Usuários</span>
            <Users size={16} />
          </div>
          <div className="text-2xl font-serif font-bold text-neutral-900 dark:text-neutral-100">
            {users.length}
          </div>
          <div className="flex items-center gap-2 text-xs text-neutral-500 mt-1">
            <span className="text-emerald-600 font-medium">{activeUsers} ativos</span>
            <span>•</span>
            <span className="text-rose-600">{blockedUsers} bloqueados</span>
          </div>
        </div>

        {/* Total Obras */}
        <div 
          onClick={() => onNavigate('series')} 
          className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 cursor-pointer hover:border-neutral-400 dark:hover:border-neutral-700 transition-all"
        >
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Obras</span>
            <BookOpen size={16} />
          </div>
          <div className="text-2xl font-serif font-bold text-neutral-900 dark:text-neutral-100">
            {allSeries.length}
          </div>
          <div className="flex items-center gap-2 text-xs text-neutral-500 mt-1">
            <span className="text-emerald-600 font-medium">{publishedSeries} publicadas</span>
            <span>•</span>
            <span>{draftSeries} rascunhos</span>
          </div>
        </div>

        {/* Total Capítulos */}
        <div 
          onClick={() => onNavigate('upload')} 
          className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 cursor-pointer hover:border-neutral-400 dark:hover:border-neutral-700 transition-all"
        >
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Capítulos</span>
            <Layers size={16} />
          </div>
          <div className="text-2xl font-serif font-bold text-neutral-900 dark:text-neutral-100">
            {allChapters.length}
          </div>
          <div className="flex items-center gap-2 text-xs text-neutral-500 mt-1">
            <span className="text-emerald-600 font-medium">{publishedChapters} publicados</span>
            <span>•</span>
            <span className="text-amber-600">{scheduledChapters} agendados</span>
          </div>
        </div>

        {/* Leituras & Atividade */}
        <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Leituras Hoje</span>
            <TrendingUp size={16} />
          </div>
          <div className="text-2xl font-serif font-bold text-neutral-900 dark:text-neutral-100">
            4.892
          </div>
          <div className="text-xs text-neutral-500 mt-1">
            <span>+18% nos últimos 7 dias</span>
          </div>
        </div>
      </div>

      {/* 2. ALERTAS OPERACIONAIS & FILAS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Moderação & Denúncias */}
        <div className="p-4 sm:p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
              <AlertCircle size={16} className="text-amber-500" />
              <span>Moderação & Denúncias</span>
            </div>
            <SogaBadge variant={pendingReports > 0 ? 'warning' : 'subtle'} size="xs">
              {pendingReports} pendentes
            </SogaBadge>
          </div>
          <p className="text-xs text-neutral-500">
            Denúncias de spoilers não marcados, ofensas e spam aguardando análise administrativa.
          </p>
          <div className="pt-2">
            <SogaButton
              onClick={() => onNavigate('moderation')}
              variant="outline"
              size="sm"
              className="w-full"
            >
              Revisar Fila de Denúncias
            </SogaButton>
          </div>
        </div>

        {/* Central de Processamento */}
        <div className="p-4 sm:p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
              <UploadCloud size={16} className="text-blue-500" />
              <span>Pipeline de Upload</span>
            </div>
            <SogaBadge variant={activeJobs.length > 0 ? 'accent' : 'subtle'} size="xs">
              {activeJobs.length} ativos
            </SogaBadge>
          </div>
          <p className="text-xs text-neutral-500">
            Processamento de PDF, CBZ, extração de páginas e geração de WebP otimizados.
          </p>
          <div className="pt-2">
            <SogaButton
              onClick={() => onNavigate('upload')}
              variant="outline"
              size="sm"
              className="w-full"
            >
              Abrir Central de Upload
            </SogaButton>
          </div>
        </div>

        {/* Fórum de Sugestões */}
        <div className="p-4 sm:p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100 text-sm">
              <Layers size={16} className="text-[#FF5500]" />
              <span>Sugestões da Comunidade</span>
            </div>
            <SogaBadge variant="subtle" size="xs">
              {pendingSuggestions} em análise
            </SogaBadge>
          </div>
          <p className="text-xs text-neutral-500">
            {devSuggestions} ideias em desenvolvimento ativo votadas pelos leitores.
          </p>
          <div className="pt-2">
            <SogaButton
              onClick={() => onNavigate('suggestions')}
              variant="outline"
              size="sm"
              className="w-full"
            >
              Gerenciar Sugestões
            </SogaButton>
          </div>
        </div>
      </div>

      {/* 3. PLATAFORMAS & SERVIÇOS TÉCNICOS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribuição por Plataforma */}
        <div className="p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-4">
          <h3 className="font-serif text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Smartphone size={16} className="text-neutral-500" />
            Leitores por Plataforma
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Android APK (Nativo)', pct: 64, count: '9.120 usuários', version: 'v2.4.1' },
              { label: 'Web Mobile (PWA)', pct: 22, count: '3.135 usuários', version: 'Latest' },
              { label: 'Web Desktop', pct: 14, count: '1.995 usuários', version: 'Latest' },
            ].map((p) => (
              <div key={p.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">{p.label}</span>
                  <span className="text-neutral-400">{p.count} ({p.pct}%)</span>
                </div>
                <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-neutral-900 dark:bg-white h-full rounded-full"
                    style={{ width: `${p.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Status dos Microsserviços e Storage */}
        <div className="p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-4">
          <h3 className="font-serif text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Server size={16} className="text-neutral-500" />
            Infraestrutura de Armazenamento
          </h3>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <div>
                <strong className="block text-neutral-800 dark:text-neutral-200">Bucket: /private/pages/</strong>
                <span className="text-neutral-400">Páginas WebP com URLs temporárias assinadas</span>
              </div>
              <span className="text-emerald-600 font-medium">98.4 GB • Protegido</span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <div>
                <strong className="block text-neutral-800 dark:text-neutral-200">Bucket: /originals/</strong>
                <span className="text-neutral-400">PDFs e CBZs originais restritos a administradores</span>
              </div>
              <span className="text-neutral-600 dark:text-neutral-400">240 GB • Admin Only</span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <div>
                <strong className="block text-neutral-800 dark:text-neutral-200">Segurança de Tela (Android)</strong>
                <span className="text-neutral-400">FLAG_SECURE habilitada no leitor móvel</span>
              </div>
              <span className="text-emerald-600 font-medium">Ativo</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
