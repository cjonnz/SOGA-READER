import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  FileText,
  LayoutDashboard,
  Loader2,
  Menu,
  MessageSquare,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import {
  AppSettings,
  AuditLogItem,
  CommentItem,
  ProcessingUploadJob,
  ReportItem,
  Series,
  StaffInvite,
  StaffRoleRecord,
  SuggestionItem,
  SystemHealthSnapshot,
  UserAccount,
} from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { yomiFirestore } from '../../services/yomiFirestore';
import { toast } from '../ui/toaster';
import { AdminModuleId } from '../admin/AdminShared';
import { HealthPanel, OverviewPanel } from '../admin/OverviewAndHealthPanels';
import { CatalogPanel, UploadsPanel } from '../admin/CatalogAndUploadsPanels';
import { CommunityPanel, ModerationPanel } from '../admin/ModerationAndCommunityPanels';
import { StaffPanel, UsersPanel } from '../admin/UsersAndStaffPanels';
import { AuditPanel, SettingsPanel } from '../admin/SettingsAndAuditPanels';

export const AdminView: React.FC = () => {
  const {
    user,
    role,
    loading: authLoading,
    isVisitor,
    isOwnerClaim,
    isOwnerEmailMatch,
    isAccountRestricted,
    isStaff,
    hasAdminPanelAccess,
    canManageCatalog,
    canModerate,
    canManageUsers,
    canManageStaff,
    refreshClaims,
  } = useAuth();

  const modules: Array<{
    id: AdminModuleId;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }> = [
    { id: 'OVERVIEW', label: 'Visão geral', icon: <LayoutDashboard size={15} />, visible: hasAdminPanelAccess },
    { id: 'CATALOG', label: 'Catálogo', icon: <BookOpen size={15} />, visible: canManageCatalog },
    { id: 'UPLOADS', label: 'Capítulos e uploads', icon: <Upload size={15} />, visible: canManageCatalog },
    { id: 'MODERATION', label: 'Moderação', icon: <ShieldAlert size={15} />, visible: canModerate },
    { id: 'USERS', label: 'Usuários', icon: <Users size={15} />, visible: canManageUsers },
    { id: 'STAFF', label: 'Equipe e permissões', icon: <UserCog size={15} />, visible: canManageStaff },
    { id: 'COMMUNITY', label: 'Comunidade', icon: <MessageSquare size={15} />, visible: canModerate },
    { id: 'SETTINGS', label: 'Configurações', icon: <Settings size={15} />, visible: canManageUsers },
    { id: 'AUDIT', label: 'Auditoria', icon: <FileText size={15} />, visible: canManageUsers },
    { id: 'HEALTH', label: 'Saúde do sistema', icon: <Activity size={15} />, visible: hasAdminPanelAccess },
  ];

  const [activeTab, setActiveTab] = useState<AdminModuleId>('OVERVIEW');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshingClaims, setRefreshingClaims] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Real Firestore Data States (zero mocks)
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [uploadHistory, setUploadHistory] = useState<ProcessingUploadJob[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [staffRoles, setStaffRoles] = useState<StaffRoleRecord[]>([]);
  const [staffInvites, setStaffInvites] = useState<StaffInvite[]>([]);
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [healthSnapshot, setHealthSnapshot] = useState<SystemHealthSnapshot | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [counts, setCounts] = useState<{
    seriesCount: number | null;
    chaptersCount: number | null;
    usersCount: number | null;
    openReportsCount: number | null;
    failedUploadsCount: number | null;
  }>({
    seriesCount: null,
    chaptersCount: null,
    usersCount: null,
    openReportsCount: null,
    failedUploadsCount: null,
  });

  const loadAllAdminData = useCallback(async () => {
    if (!hasAdminPanelAccess) return;
    setRefreshing(true);
    setLoadError(null);
    try {
      // Safe public reads allowed even while owner:true Custom Claim is pending
      const tasks: Promise<unknown>[] = [
        yomiFirestore.getAppSettings().then(setAppSettings),
        yomiFirestore.listSuggestions().then(setSuggestions),
      ];

      if (!isStaff) {
        tasks.push(
          yomiFirestore.listSeries(false).then((pubSeries) => {
            setSeriesList(pubSeries);
            setCounts({
              seriesCount: pubSeries.length,
              chaptersCount: null,
              usersCount: null,
              openReportsCount: null,
              failedUploadsCount: null,
            });
          }),
        );
        await Promise.allSettled(tasks);
        return;
      }

      tasks.push(yomiFirestore.getAdminOverviewCounts().then(setCounts));
      if (canManageCatalog) {
        tasks.push(
          yomiFirestore.listSeries(true).then(setSeriesList),
          yomiFirestore.listProcessingUploads().then(setUploadHistory),
        );
      }
      if (canModerate) {
        tasks.push(
          yomiFirestore.listReports().then(setReports),
          yomiFirestore.listAllCommentsForAdmin().then(setComments),
        );
      }
      if (canManageUsers) {
        tasks.push(
          yomiFirestore.listAllAccountsForAdmin().then(setAccounts),
          yomiFirestore.listAuditLogs().then(setAuditLogs),
        );
      }
      if (canManageStaff) {
        tasks.push(
          yomiFirestore.listStaffRoles().then(setStaffRoles),
          yomiFirestore.listStaffInvites().then(setStaffInvites),
        );
      }
      await Promise.allSettled(tasks);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao consultar dados administrativos.';
      setLoadError(msg);
    } finally {
      setRefreshing(false);
    }
  }, [hasAdminPanelAccess, isStaff, canManageCatalog, canModerate, canManageUsers, canManageStaff]);

  const runHealthDiagnostics = useCallback(async () => {
    if (!hasAdminPanelAccess) return;
    setHealthLoading(true);
    try {
      const snap = await yomiFirestore.runSystemHealthChecks({
        hasOwnerClaim: isOwnerClaim,
        role: isOwnerEmailMatch ? 'OWNER' : role,
        isStaff,
      });
      setHealthSnapshot(snap);
    } finally {
      setHealthLoading(false);
    }
  }, [hasAdminPanelAccess, isOwnerClaim, isOwnerEmailMatch, isStaff, role]);

  useEffect(() => {
    if (!hasAdminPanelAccess) return;
    void loadAllAdminData();
    void runHealthDiagnostics();
  }, [hasAdminPanelAccess, loadAllAdminData, runHealthDiagnostics]);

  const handleRefreshClaims = async () => {
    setRefreshingClaims(true);
    try {
      const hasClaim = await refreshClaims();
      if (hasClaim) toast.success('Custom Claim owner: true confirmada!');
      else toast.info('ID Token revalidado. Claim owner: true não encontrada.');
    } finally {
      setRefreshingClaims(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto py-24 text-center space-y-3">
        <Loader2 size={28} className="mx-auto animate-spin text-[#F12D70]" />
        <p className="text-xs text-[#A99EAD]">Verificando sessão e permissões...</p>
      </div>
    );
  }

  // Allow verified owner email (jonjoaoneves@gmail.com) immediate UI access to the editorial panel.
  // Server-side Firestore/Storage rules continue enforcing Custom Claim owner:true.
  if (!hasAdminPanelAccess) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4">
        <div className="rounded-2xl border border-[#382641] bg-[#21132F] p-8 text-center space-y-4">
          <ShieldAlert size={40} className="mx-auto text-[#F12D70]" />
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F0F2]">
            Acesso Restrito ao Painel YOMI
          </h1>
          {isVisitor ? (
            <p className="text-xs sm:text-sm text-[#A99EAD] leading-relaxed">
              Faça login com uma conta Google verificada autorizada para acessar o painel administrativo.
            </p>
          ) : isAccountRestricted ? (
            <p className="text-xs sm:text-sm text-rose-300 leading-relaxed">
              Sua conta está restrita no momento e não pode acessar recursos administrativos.
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-[#A99EAD] leading-relaxed">
              Sua conta ({user?.email || 'sem e-mail'}) possui papel{' '}
              <strong className="font-mono text-[#F5F0F2]">{role}</strong> e não tem permissão para acessar esta área.
            </p>
          )}
        </div>
      </div>
    );
  }

  const visibleModules = modules.filter((m) => m.visible);
  const currentTab = visibleModules.some((m) => m.id === activeTab)
    ? activeTab
    : visibleModules[0]?.id || 'OVERVIEW';

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full gap-4">
      <div className="px-3 pt-2 pb-3 border-b border-[#382641] space-y-1">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-[#F12D70]" />
          <span className="font-display text-lg font-semibold tracking-wide text-[#F5F0F2]">
            YOMI Admin
          </span>
        </div>
        <p className="text-[11px] font-mono text-[#A99EAD] truncate" title={user?.email || ''}>
          {user?.email}
        </p>
        <p className="text-[10px] font-mono uppercase tracking-wider text-[#F12D70]">
          {isOwnerEmailMatch ? 'OWNER' : role}
          {isOwnerClaim ? ' · CLAIM OK' : isOwnerEmailMatch ? ' · CLAIM PENDENTE' : ''}
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-1" aria-label="Módulos administrativos">
        {visibleModules.map((mod) => {
          const active = currentTab === mod.id;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => {
                setActiveTab(mod.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#F12D70] text-white'
                  : 'text-[#A99EAD] hover:text-[#F5F0F2] hover:bg-white/5'
              }`}
            >
              {mod.icon}
              <span className="truncate">{mod.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="pb-16">
      {/* Mobile Sidebar Header */}
      <div className="lg:hidden mb-4 flex items-center justify-between p-3 rounded-xl border border-[#382641] bg-[#21132F]">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-[#F12D70]" />
          <span className="font-display text-lg font-semibold text-[#F5F0F2]">
            {visibleModules.find((m) => m.id === currentTab)?.label || 'YOMI Admin'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="p-2 rounded-lg border border-[#382641] text-[#F5F0F2] cursor-pointer"
          aria-label="Alternar menu administrativo"
        >
          {mobileNavOpen ? <X size={16} /> : <Menu size={16} />}
        </button>
      </div>

      {mobileNavOpen && (
        <div className="lg:hidden mb-4 p-3 rounded-xl border border-[#382641] bg-[#21132F]">
          {renderSidebarContent()}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 sticky top-24 rounded-xl border border-[#382641] bg-[#21132F] p-3">
          {renderSidebarContent()}
        </aside>

        {/* Active Module Content */}
        <div className="lg:col-span-9 xl:col-span-10 min-w-0 space-y-4">
          {isOwnerEmailMatch && !isOwnerClaim && !isStaff && (
            <div className="p-4 rounded-xl border border-amber-500/35 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-amber-100 leading-relaxed">
                <strong className="text-amber-300">Painel aberto para {user?.email}.</strong>{' '}
                Para gravar alterações exclusivas de OWNER no Firebase, aplique a Custom Claim{' '}
                <code className="font-mono">owner: true</code> via{' '}
                <code className="font-mono">scripts/set-owner-claim.mjs --apply</code> e revalide abaixo.
              </div>
              <button
                type="button"
                onClick={() => void handleRefreshClaims()}
                disabled={refreshingClaims}
                className="px-3.5 py-2 rounded-lg bg-[#F12D70] hover:bg-[#d82462] text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw size={13} className={refreshingClaims ? 'animate-spin' : ''} />
                Revalidar claims
              </button>
            </div>
          )}

          {loadError && (
            <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200">
              {loadError}
            </div>
          )}

          {currentTab === 'OVERVIEW' && (
            <OverviewPanel
              counts={counts}
              seriesList={seriesList}
              reports={reports}
              uploads={uploadHistory}
              auditLogs={auditLogs}
              appSettings={appSettings}
              isOwnerClaim={isOwnerClaim}
              canManageUsers={canManageUsers}
              onNavigate={setActiveTab}
              onRefresh={() => void loadAllAdminData()}
              refreshing={refreshing}
            />
          )}

          {currentTab === 'CATALOG' && canManageCatalog && (
            <CatalogPanel
              seriesList={seriesList}
              canDelete={canManageUsers}
              onReload={loadAllAdminData}
            />
          )}

          {currentTab === 'UPLOADS' && canManageCatalog && (
            <UploadsPanel
              seriesList={seriesList}
              uploadHistory={uploadHistory}
              onReload={loadAllAdminData}
            />
          )}

          {currentTab === 'MODERATION' && canModerate && (
            <ModerationPanel
              reports={reports}
              suggestions={suggestions}
              onReload={loadAllAdminData}
            />
          )}

          {currentTab === 'USERS' && canManageUsers && (
            <UsersPanel accounts={accounts} onReload={loadAllAdminData} />
          )}

          {currentTab === 'STAFF' && canManageStaff && (
            <StaffPanel
              staffRoles={staffRoles}
              staffInvites={staffInvites}
              onReload={loadAllAdminData}
            />
          )}

          {currentTab === 'COMMUNITY' && canModerate && (
            <CommunityPanel comments={comments} onReload={loadAllAdminData} />
          )}

          {currentTab === 'SETTINGS' && canManageUsers && (
            <SettingsPanel
              appSettings={appSettings}
              isOwner={canManageStaff}
              onUpdated={(next) => setAppSettings(next)}
            />
          )}

          {currentTab === 'AUDIT' && canManageUsers && <AuditPanel logs={auditLogs} />}

          {currentTab === 'HEALTH' && (
            <HealthPanel
              snapshot={healthSnapshot}
              loading={healthLoading}
              onRunChecks={() => void runHealthDiagnostics()}
              onRefreshClaims={() => void handleRefreshClaims()}
              refreshingClaims={refreshingClaims}
            />
          )}
        </div>
      </div>
    </div>
  );
};
