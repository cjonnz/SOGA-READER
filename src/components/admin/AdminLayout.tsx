import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  BookOpen, 
  UploadCloud, 
  Users, 
  ShieldAlert, 
  Layers, 
  FileText, 
  Settings, 
  ArrowLeft,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  Bell
} from 'lucide-react';
import { SogaLogo, SogaSymbol } from '../ui/SogaLogo';
import { SogaBadge } from '../ui/SogaBadge';
import { sogaStorage } from '../../services/storage';

// Subcomponents
import { AdminDashboard } from './AdminDashboard';
import { AdminSeriesManager } from './AdminSeriesManager';
import { AdminUploadProcessing } from './AdminUploadProcessing';
import { AdminUsersManager } from './AdminUsersManager';
import { AdminModeration } from './AdminModeration';
import { AdminSuggestions } from './AdminSuggestions';
import { AdminAuditLogs } from './AdminAuditLogs';
import { AdminSettings } from './AdminSettings';

interface AdminLayoutProps {
  onExitAdmin: () => void;
  onPreviewChapter: (seriesId: string, chapterId: string) => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  onExitAdmin,
  onPreviewChapter,
}) => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [targetSeriesIdForUpload, setTargetSeriesIdForUpload] = useState<string | undefined>(undefined);
  const [isModuleLoading, setIsModuleLoading] = useState<boolean>(false);

  const currentUser = sogaStorage.getCurrentUser();
  const reports = sogaStorage.getReports();
  const pendingReports = reports.filter((r) => r.status === 'PENDING').length;
  const suggestions = sogaStorage.getSuggestions();
  const pendingSuggestions = suggestions.filter((s) => s.status === 'RECEIVED').length;

  // Feedback visual de transição suave entre módulos administrativos
  const handleTabChange = (newTab: string) => {
    if (newTab === activeTab) return;
    setIsModuleLoading(true);
    setActiveTab(newTab);
    setTimeout(() => {
      setIsModuleLoading(false);
    }, 280);
  };

  const navItems = [
    { id: 'dashboard', label: 'Painel Geral', icon: LayoutDashboard },
    { id: 'series', label: 'Obras & Catálogo', icon: BookOpen },
    { id: 'upload', label: 'Upload & Pipeline', icon: UploadCloud },
    { id: 'users', label: 'Usuários & Permissões', icon: Users },
    { 
      id: 'moderation', 
      label: 'Moderação', 
      icon: ShieldAlert, 
      badge: pendingReports > 0 ? pendingReports : undefined 
    },
    { 
      id: 'suggestions', 
      label: 'Sugestões', 
      icon: Layers, 
      badge: pendingSuggestions > 0 ? pendingSuggestions : undefined 
    },
    { id: 'audit', label: 'Auditoria (Logs)', icon: FileText },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  const handleSelectSeriesForChapters = (seriesId: string) => {
    setTargetSeriesIdForUpload(seriesId);
    setActiveTab('upload');
  };

  return (
    <div className="min-h-screen bg-neutral-100/70 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col relative">
      {/* Top Loading Progress Transition Bar */}
      {isModuleLoading && (
        <motion.div
          initial={{ width: '0%', opacity: 1 }}
          animate={{ width: '100%', opacity: 0.85 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: 'easeInOut' }}
          className="h-0.5 bg-gradient-to-r from-amber-500 via-neutral-900 to-amber-500 dark:from-amber-400 dark:via-white dark:to-amber-400 w-full fixed top-0 left-0 z-50 pointer-events-none"
        />
      )}

      {/* Top Admin Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xs border-b border-neutral-200 dark:border-neutral-800 px-4 sm:px-6 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <div className="flex items-center gap-2">
            <SogaLogo size="sm" variant="full" />
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-mono uppercase tracking-wider">
              ADMIN
            </span>
          </div>
        </div>

        {/* Right Admin Toolbar */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-sans text-neutral-500">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{currentUser.name} ({currentUser.role})</span>
          </div>

          <button
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium font-sans border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
          >
            <ArrowLeft size={13} />
            <span className="hidden sm:inline">Voltar para o Leitor</span>
            <span className="sm:hidden">Sair</span>
          </button>
        </div>
      </header>

      {/* Main Admin Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Desktop */}
        <aside className="hidden md:flex flex-col w-56 lg:w-64 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-3 space-y-1">
          <div className="px-3 py-2 text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-sans">
            Módulos Administrativos
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-sans transition-colors text-left ${
                  isActive
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-semibold shadow-2xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon size={16} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="mt-auto pt-4 border-t border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-400 px-3 font-sans space-y-1">
            <div className="flex items-center justify-between">
              <span>APK Build</span>
              <strong className="text-neutral-600 dark:text-neutral-300">#118 (v2.4.1)</strong>
            </div>
            <div className="flex items-center justify-between">
              <span>Postgres RLS</span>
              <span className="text-emerald-500 font-medium">Ativo</span>
            </div>
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 bg-black/60 flex">
            <div className="w-64 bg-white dark:bg-neutral-900 p-4 space-y-2 h-full shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
                <SogaLogo size="sm" variant="full" />
                <button onClick={() => setMobileMenuOpen(false)}>
                  <X size={18} />
                </button>
              </div>

              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      handleTabChange(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-sans text-left ${
                      isActive
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-semibold'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge !== undefined && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}

        {/* Content Area with smooth transition */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              {activeTab === 'dashboard' && <AdminDashboard onNavigate={(tab) => handleTabChange(tab)} />}
              {activeTab === 'series' && (
                <AdminSeriesManager onSelectSeriesForChapters={handleSelectSeriesForChapters} />
              )}
              {activeTab === 'upload' && (
                <AdminUploadProcessing
                  initialSeriesId={targetSeriesIdForUpload}
                  onPreviewChapter={onPreviewChapter}
                />
              )}
              {activeTab === 'users' && <AdminUsersManager />}
              {activeTab === 'moderation' && <AdminModeration />}
              {activeTab === 'suggestions' && <AdminSuggestions />}
              {activeTab === 'audit' && <AdminAuditLogs />}
              {activeTab === 'settings' && <AdminSettings />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
