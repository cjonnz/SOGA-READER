import React, { useState, useEffect, useMemo } from 'react';
import { 
  BookOpen, 
  CheckCircle, 
  Heart, 
  Bookmark, 
  Trash2, 
  Clock, 
  Monitor, 
  HardDrive, 
  Bell, 
  WifiOff, 
  ChevronRight,
  Award,
  Users,
  UserPlus,
  UserCheck,
  Edit3,
  ListPlus,
  BarChart3,
  History,
  Calendar,
  Layers,
  Globe,
  Lock,
  Compass,
  ArrowRight,
  Filter,
  Check,
  ExternalLink,
  Shield,
  X,
  Download,
  FileJson
} from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { 
  UserProfile, 
  Badge, 
  UserBadge, 
  Collection, 
  ReaderDetailedStats, 
  ProfileActivity, 
  Series, 
  ReadingProgress,
  BadgeCategory,
  BadgeTier,
  OfflineStorageStats,
  Bookmark as UserBookmark
} from '../../types';
import { SogaBadge } from '../ui/SogaBadge';
import { BadgeIconRenderer } from '../ui/BadgeIconRenderer';
import { OfflineManagerModal } from '../offline/OfflineManagerModal';
import { NotificationSettingsModal } from '../notifications/NotificationSettingsModal';
import { EditProfileModal } from '../profile/EditProfileModal';
import { BadgeDetailModal } from '../profile/BadgeDetailModal';
import { CreateCollectionModal } from '../profile/CreateCollectionModal';
import { FollowersModal } from '../profile/FollowersModal';

interface ProfileViewProps {
  onOpenReader: (seriesId: string, chapterId: string, initialPage?: number) => void;
  onNavigateRecommendations?: () => void;
  onSelectSeries?: (seriesId: string) => void;
  onNavigateAdmin?: () => void;
}

type TabType = 'OVERVIEW' | 'BADGES' | 'COLLECTIONS' | 'STATS' | 'TIMELINE' | 'BOOKMARKS';

export const ProfileView: React.FC<ProfileViewProps> = ({ 
  onOpenReader, 
  onNavigateRecommendations,
  onSelectSeries,
  onNavigateAdmin
}) => {
  // Safe state defaults to eliminate any runtime lifecycle crash
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [viewedUser, setViewedUser] = useState<UserProfile | null>(null);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allSeries, setAllSeries] = useState<Series[]>([]);
  
  const [activeTab, setActiveTab] = useState<TabType>('OVERVIEW');
  const [userBadges, setUserBadges] = useState<UserBadge[]>([]);
  const [catalogBadges, setCatalogBadges] = useState<Badge[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [stats, setStats] = useState<ReaderDetailedStats | null>(null);
  const [activities, setActivities] = useState<ProfileActivity[]>([]);
  const [currentlyReading, setCurrentlyReading] = useState<{ progress: ReadingProgress; series: Series; chapter: any }[]>([]);
  const [completedWorks, setCompletedWorks] = useState<{ series: Series; completedAt?: string; rating?: number }[]>([]);
  const [bookmarks, setBookmarks] = useState<UserBookmark[]>([]);

  // Offline and notification hubs
  const [showOfflineModal, setShowOfflineModal] = useState<boolean>(false);
  const [showNotificationModal, setShowNotificationModal] = useState<boolean>(false);
  const [offlineStats, setOfflineStats] = useState<OfflineStorageStats>({
    totalChapters: 0,
    totalSeries: 0,
    usedBytes: 0,
    quotaBytes: 1024 * 1024 * 500,
    percentage: 0,
    formattedUsed: '0 B',
    usedFormatted: '0 B',
    formattedQuota: '500 MB',
    isSimulatedOffline: false,
  });
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0);

  // Modals for profile features
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [showCreateCollectionModal, setShowCreateCollectionModal] = useState<boolean>(false);
  const [showFollowersModal, setShowFollowersModal] = useState<boolean>(false);
  const [selectedBadgeForModal, setSelectedBadgeForModal] = useState<Badge | null>(null);
  const [selectedCollectionDetail, setSelectedCollectionDetail] = useState<Collection | null>(null);

  // Badge filters
  const [badgeCategoryFilter, setBadgeCategoryFilter] = useState<string>('ALL');
  const [badgeTierFilter, setBadgeTierFilter] = useState<string>('ALL');
  const [badgeStatusFilter, setBadgeStatusFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');
  const [exportToast, setExportToast] = useState<string | null>(null);

  // Load and refresh state safely
  const loadData = () => {
    try {
      const cur = sogaStorage.getCurrentUser();
      setCurrentUser(cur);

      const target = viewedUser ? sogaStorage.getUserById(viewedUser.id) || cur : cur;
      setViewedUser(target);

      setAllUsers(sogaStorage.getUsers());
      setAllSeries(sogaStorage.getSeries());
      setBookmarks(sogaStorage.getBookmarks());
      setCatalogBadges(sogaStorage.getBadges());
      setUserBadges(sogaStorage.getUserBadges(target.id));
      setCollections(sogaStorage.getCollections(target.id));
      setStats(sogaStorage.getReaderDetailedStats(target.id));
      setActivities(sogaStorage.getProfileActivities(target.id, cur.id));
      setCurrentlyReading(sogaStorage.getCurrentlyReading(target.id));
      setCompletedWorks(sogaStorage.getCompletedSeries(target.id));
      
      setOfflineStats(sogaStorage.getOfflineStorageStats());
      setIsOffline(sogaStorage.isOfflineMode());
      setUnreadNotifications(sogaStorage.getUnreadNotificationCount());
    } catch {
      // Safe fallback
    }
  };

  useEffect(() => {
    loadData();
    const unsub = sogaStorage.subscribe(loadData);
    return () => unsub();
  }, [viewedUser?.id]);

  const activeUser = viewedUser || currentUser;
  const isOwnProfile = Boolean(currentUser && activeUser && currentUser.id === activeUser.id);
  const isFollowingTarget = Boolean(currentUser && activeUser && sogaStorage.isFollowing(currentUser.id, activeUser.id));
  const isRequestedTarget = Boolean(currentUser && activeUser && sogaStorage.getFollowRequestStatus(currentUser.id, activeUser.id) === 'PENDING');

  // Admin access strictly scoped to jonjoaoneves@gmail.com (or SUPER_ADMIN / EDITOR roles)
  const isAdmin = Boolean(
    (currentUser?.email && currentUser.email.toLowerCase() === 'jonjoaoneves@gmail.com') ||
    currentUser?.role === 'SUPER_ADMIN' ||
    currentUser?.role === 'EDITOR'
  );

  // Badge rarity styling helper
  const getBadgeRarityStyling = (tier: string | undefined, isUnlocked: boolean) => {
    const t = (tier || 'COMUM').toUpperCase();
    if (!isUnlocked) {
      return {
        card: 'border-[#E4E4E7] dark:border-neutral-800 bg-[#FAFAFC] dark:bg-neutral-900/30 opacity-60 hover:opacity-85',
        iconBox: 'border-[#E4E4E7] dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 text-neutral-400 grayscale',
        tag: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 border border-[#E4E4E7] dark:border-neutral-700',
        label: t === 'LENDARIO' ? 'Lendária' : t === 'EPICO' ? 'Épica' : t === 'RARO' ? 'Rara' : t === 'INCOMUM' ? 'Incomum' : 'Comum',
        hasAura: false,
      };
    }

    switch (t) {
      case 'LENDARIO':
        return {
          card: 'border-[#FF5500] dark:border-orange-500 bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-white dark:from-orange-950/40 dark:via-neutral-900 dark:to-neutral-900 shadow-md shadow-orange-500/15 ring-1 ring-orange-500/30',
          iconBox: 'border-orange-400 dark:border-orange-500 bg-gradient-to-br from-amber-400 via-[#FF5500] to-orange-600 text-white shadow-md shadow-orange-500/30',
          tag: 'bg-gradient-to-r from-[#FF5500] to-amber-500 text-white font-bold tracking-wider shadow-2xs',
          label: 'Lendária (Aura Solar)',
          hasAura: true,
        };
      case 'EPICO':
        return {
          card: 'border-purple-300 dark:border-purple-600/70 bg-gradient-to-br from-purple-50/70 via-white to-white dark:from-purple-950/30 dark:via-neutral-900 dark:to-neutral-900 shadow-xs ring-1 ring-purple-400/20',
          iconBox: 'border-purple-300 dark:border-purple-600 bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-xs',
          tag: 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-semibold',
          label: 'Épica',
          hasAura: false,
        };
      case 'RARO':
        return {
          card: 'border-sky-300 dark:border-sky-600/70 bg-gradient-to-br from-sky-50/60 via-white to-white dark:from-sky-950/30 dark:via-neutral-900 dark:to-neutral-900 shadow-2xs ring-1 ring-sky-400/20',
          iconBox: 'border-sky-300 dark:border-sky-600 bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-2xs',
          tag: 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 font-semibold',
          label: 'Rara',
          hasAura: false,
        };
      case 'INCOMUM':
        return {
          card: 'border-emerald-300 dark:border-emerald-600/70 bg-gradient-to-br from-emerald-50/60 via-white to-white dark:from-emerald-950/30 dark:via-neutral-900 dark:to-neutral-900 shadow-2xs',
          iconBox: 'border-emerald-300 dark:border-emerald-600 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-2xs',
          tag: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold',
          label: 'Incomum',
          hasAura: false,
        };
      default: // COMUM
        return {
          card: 'border-[#E4E4E7] dark:border-neutral-800 bg-white dark:bg-neutral-900/50 hover:border-neutral-400 dark:hover:border-neutral-600',
          iconBox: 'border-[#E4E4E7] dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200',
          tag: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-[#E4E4E7] dark:border-neutral-700 font-medium',
          label: 'Comum',
          hasAura: false,
        };
    }
  };

  // Handle follow / unfollow
  const handleFollowToggle = () => {
    if (!currentUser || !activeUser || isOwnProfile) return;
    if (isFollowingTarget) {
      sogaStorage.unfollowUser(currentUser.id, activeUser.id);
    } else {
      sogaStorage.followUser(currentUser.id, activeUser.id);
    }
    loadData();
  };

  // Evaluate badges
  const handleEvaluateBadges = () => {
    if (!activeUser) return;
    const { newlyAwarded } = sogaStorage.evaluateAndAwardBadges(activeUser.id);
    loadData();
  };

  const handleRemoveBookmark = (id: string) => {
    sogaStorage.removeBookmark(id);
    setBookmarks(sogaStorage.getBookmarks());
  };

  // Export reading history and favorites to JSON
  const handleExportData = () => {
    if (!activeUser) return;
    try {
      const data = sogaStorage.exportUserData(activeUser.id);
      const jsonStr = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`;
      const anchor = document.createElement('a');
      anchor.setAttribute('href', jsonStr);
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `soga-backup-${activeUser.username || 'leitor'}-${dateStr}.json`;
      anchor.setAttribute('download', filename);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setExportToast(
        `Arquivo ${filename} gerado! Exportados: ${data.summary.total_progress_records} históricos de leitura, ${data.summary.total_library_items} obras da biblioteca, ${data.summary.total_bookmarks} marcadores e ${data.summary.total_badges} marcas.`
      );
      setTimeout(() => setExportToast(null), 5000);
    } catch (err) {
      console.error(err);
      setExportToast('Ocorreu um erro ao exportar os dados do leitor.');
      setTimeout(() => setExportToast(null), 4000);
    }
  };

  // Filtered badges
  const filteredBadges = useMemo(() => {
    const earnedIds = new Set(userBadges.map((ub) => ub.badge_id));
    return catalogBadges.filter((b) => {
      if (badgeCategoryFilter !== 'ALL' && b.category !== badgeCategoryFilter) {
        return false;
      }
      if (badgeTierFilter !== 'ALL' && (b.tier || 'COMUM') !== badgeTierFilter) {
        return false;
      }
      const isEarned = earnedIds.has(b.id);
      if (badgeStatusFilter === 'UNLOCKED' && !isEarned) return false;
      if (badgeStatusFilter === 'LOCKED' && isEarned) return false;
      return true;
    });
  }, [catalogBadges, userBadges, badgeCategoryFilter, badgeTierFilter, badgeStatusFilter]);

  if (!activeUser) {
    return (
      <div className="py-20 text-center text-xs text-neutral-400 font-sans">
        Carregando vida do leitor...
      </div>
    );
  }

  const followersCount = sogaStorage.getFollowers(activeUser.id).length;
  const followingCount = sogaStorage.getFollowing(activeUser.id).length;
  const unlockedBadgesCount = userBadges.length;

  return (
    <div className="space-y-6 pb-20 max-w-5xl mx-auto font-sans">
      {/* Toast de Exportação de Dados */}
      {exportToast && (
        <div className="p-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between gap-3 shadow-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <FileJson size={18} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span className="font-medium">{exportToast}</span>
          </div>
          <button
            onClick={() => setExportToast(null)}
            className="p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Community Reader Directory Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/30 text-xs">
        <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
          <Compass size={14} className="text-amber-500" />
          <span className="font-semibold text-neutral-900 dark:text-neutral-200">
            Navegar por Leitores do SÖGA:
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => currentUser && setViewedUser(currentUser)}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              isOwnProfile
                ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold'
                : 'bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100'
            }`}
          >
            Meu Perfil
          </button>

          {allUsers
            .filter((u) => u.id !== currentUser?.id)
            .map((u) => (
              <button
                key={u.id}
                onClick={() => setViewedUser(u)}
                className={`px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                  viewedUser?.id === u.id
                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold'
                    : 'bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100'
                }`}
              >
                <span>{u.username}</span>
                {u.is_private && <Lock size={10} className="text-amber-500" />}
              </button>
            ))}
        </div>
      </div>

      {/* Reader Profile Banner & Header */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 overflow-hidden shadow-xs">
        {/* Cover Art Banner */}
        <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-neutral-900">
          <img
            src={activeUser.banner_url || 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1600&q=80'}
            alt="Banner de Capa"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          
          {/* Era do Leitor Pill */}
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-wide uppercase bg-black/60 text-white border border-white/20 backdrop-blur-md flex items-center gap-1.5">
              <Award size={12} className="text-amber-400" />
              Era SÖGA 2026
            </span>
          </div>
        </div>

        {/* Profile Details Container */}
        <div className="px-6 pb-6 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-14 mb-4">
            {/* Avatar & Identifiers */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 text-center sm:text-left">
              <div className="relative">
                <img
                  src={activeUser.avatar_url}
                  alt={activeUser.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-white dark:border-neutral-900 shadow-md bg-neutral-200 dark:bg-neutral-800"
                />
                {activeUser.is_private && (
                  <span
                    className="absolute -bottom-1 -right-1 p-1 rounded-lg bg-amber-500 text-white shadow-xs"
                    title="Perfil Fechado"
                  >
                    <Lock size={14} />
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="font-serif text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                    {activeUser.name}
                  </h1>
                  <SogaBadge variant="default" size="xs">
                    {activeUser.role}
                  </SogaBadge>
                  {activeUser.is_private && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                      <Lock size={10} /> Fechado
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-mono text-neutral-500 dark:text-neutral-400">
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                    {activeUser.username}
                  </span>
                  <span>•</span>
                  <span>Membro desde {new Date(activeUser.joined_at || activeUser.created_at).toLocaleDateString('pt-BR')}</span>
                </div>
              </div>
            </div>

            {/* Profile Action Buttons */}
            <div className="flex items-center justify-center sm:justify-end gap-2.5">
              {isOwnProfile ? (
                <>
                  {isAdmin && (
                    <button
                      onClick={() => onNavigateAdmin && onNavigateAdmin()}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#FF5500] hover:bg-[#E64D00] text-white transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                      title="Acesso restrito ao Painel de Controle Editorial e Catálogo"
                    >
                      <Shield size={14} />
                      <span>Painel Admin</span>
                    </button>
                  )}
                  <button
                    onClick={handleExportData}
                    className="px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    title="Exportar seu histórico de leitura, biblioteca e marcadores em um arquivo JSON portátil"
                  >
                    <Download size={14} className="text-orange-500" />
                    <span className="hidden sm:inline">Exportar</span> JSON
                  </button>
                  <button
                    onClick={handleEvaluateBadges}
                    className="px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                    title="Verificar se suas leituras recentes desbloquearam novas marcas"
                  >
                    <Award size={14} className="text-amber-500" />
                    <span className="hidden sm:inline">Avaliar Marcas</span>
                  </button>
                  <button
                    onClick={() => setShowEditModal(true)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Edit3 size={14} />
                    <span>Editar Perfil</span>
                  </button>
                </>
              ) : (
                <button
                  onClick={handleFollowToggle}
                  className={`px-5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    isFollowingTarget
                      ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-300'
                      : isRequestedTarget
                      ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                      : 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90'
                  }`}
                >
                  {isFollowingTarget ? (
                    <>
                      <UserCheck size={14} />
                      <span>Seguindo</span>
                    </>
                  ) : isRequestedTarget ? (
                    <>
                      <Lock size={14} />
                      <span>Solicitado</span>
                    </>
                  ) : (
                    <>
                      <UserPlus size={14} />
                      <span>Seguir Leitor</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Bio text */}
          {activeUser.bio && (
            <p className="text-xs text-neutral-600 dark:text-neutral-300 max-w-2xl mt-3 leading-relaxed">
              {activeUser.bio}
            </p>
          )}

          {/* Quick Metrics Bar */}
          <div className="flex flex-wrap items-center gap-6 pt-4 mt-4 border-t border-neutral-100 dark:border-neutral-800/80 text-xs">
            <button
              onClick={() => setShowFollowersModal(true)}
              className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
            >
              <strong className="text-neutral-900 dark:text-neutral-100 font-mono text-sm">
                {followersCount}
              </strong>
              <span>Seguidores</span>
            </button>

            <button
              onClick={() => setShowFollowersModal(true)}
              className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
            >
              <strong className="text-neutral-900 dark:text-neutral-100 font-mono text-sm">
                {followingCount}
              </strong>
              <span>Seguindo</span>
            </button>

            <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
              <strong className="text-neutral-900 dark:text-neutral-100 font-mono text-sm">
                {unlockedBadgesCount}
              </strong>
              <span>Marcas</span>
            </div>

            <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
              <strong className="text-neutral-900 dark:text-neutral-100 font-mono text-sm">
                {collections.length}
              </strong>
              <span>Coleções</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tab Bar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-neutral-200 dark:border-neutral-800 text-xs font-semibold">
        {[
          { id: 'OVERVIEW', label: 'Visão Geral', icon: BookOpen },
          { id: 'BADGES', label: `Marcas (${unlockedBadgesCount}/${catalogBadges.length})`, icon: Award },
          { id: 'COLLECTIONS', label: `Coleções (${collections.length})`, icon: Layers },
          { id: 'STATS', label: 'Estatísticas & Eras', icon: BarChart3 },
          { id: 'TIMELINE', label: 'Linha do Tempo', icon: History },
          { id: 'BOOKMARKS', label: `Marcadores (${bookmarks.length})`, icon: Bookmark },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex items-center gap-2 py-3 px-3.5 border-b-2 whitespace-nowrap transition-colors ${
                isActive
                  ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-bold'
                  : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT: 1. OVERVIEW */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-8">
          {/* Key Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40">
              <span className="text-[11px] text-neutral-400 uppercase font-semibold block mb-1">
                Capítulos Lidos
              </span>
              <strong className="font-serif text-2xl text-neutral-900 dark:text-neutral-100">
                {stats?.chapters_read || activeUser.chapters_read_count || 0}
              </strong>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40">
              <span className="text-[11px] text-neutral-400 uppercase font-semibold block mb-1">
                Horas de Imersão
              </span>
              <strong className="font-serif text-2xl text-neutral-900 dark:text-neutral-100">
                ~{stats?.estimated_reading_hours || 48}h
              </strong>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40">
              <span className="text-[11px] text-neutral-400 uppercase font-semibold block mb-1">
                Obras Concluídas
              </span>
              <strong className="font-serif text-2xl text-neutral-900 dark:text-neutral-100">
                {stats?.series_completed || activeUser.series_completed_count || 0}
              </strong>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40">
              <span className="text-[11px] text-neutral-400 uppercase font-semibold block mb-1">
                Sequência Atual
              </span>
              <strong className="font-serif text-2xl text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                <Calendar size={20} className="text-[#FF5500]" />
                {stats?.current_reading_streak || 12} dias
              </strong>
            </div>
          </div>

          {/* Currently Reading (Lendo Agora) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <BookOpen size={18} className="text-neutral-500" />
                  Lendo Agora
                </h3>
                <p className="text-xs text-neutral-500">
                  Histórias em andamento com sincronização de progresso
                </p>
              </div>
            </div>

            {currentlyReading.length === 0 ? (
              <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/30 text-center text-xs text-neutral-400">
                Nenhuma leitura em andamento no momento. Explore o catálogo para iniciar uma nova jornada.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentlyReading.slice(0, 4).map(({ progress, series, chapter }) => (
                  <div
                    key={progress.id}
                    className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 flex items-center gap-3.5 group hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
                  >
                    <img
                      src={series.cover_url}
                      alt={series.title}
                      className="w-14 h-20 rounded-lg object-cover shadow-2xs shrink-0 cursor-pointer"
                      onClick={() => onSelectSeries && onSelectSeries(series.id)}
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] uppercase font-mono font-bold text-neutral-400 tracking-wider block">
                        {series.type}
                      </span>
                      <h4 
                        className="font-serif text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate cursor-pointer hover:underline"
                        onClick={() => onSelectSeries && onSelectSeries(series.id)}
                      >
                        {series.title}
                      </h4>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Cap. {chapter.number} • Pág. {progress.page}
                      </p>

                      {/* Progress bar */}
                      <div className="w-full bg-neutral-200 dark:bg-neutral-800 h-1.5 rounded-full overflow-hidden mt-2">
                        <div
                          className="bg-neutral-900 dark:bg-white h-full rounded-full transition-all"
                          style={{ width: `${progress.percentage}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-neutral-400 font-mono block mt-1">
                        {progress.percentage}% lido
                      </span>
                    </div>

                    <button
                      onClick={() => onOpenReader(series.id, chapter.id)}
                      className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-neutral-900 transition-colors shrink-0"
                      title="Continuar Lendo"
                    >
                      <ArrowRight size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Badges Highlight Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <Award size={18} className="text-amber-500" />
                  Marcas Conquistadas
                </h3>
                <p className="text-xs text-neutral-500">
                  Distintivos editoriais desbloqueados na sua jornada
                </p>
              </div>
              <button
                onClick={() => setActiveTab('BADGES')}
                className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 flex items-center gap-1"
              >
                Ver todas ({catalogBadges.length}) <ChevronRight size={14} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {userBadges.slice(0, 6).map((ub) => {
                const b = catalogBadges.find((item) => item.id === ub.badge_id);
                if (!b) return null;
                const rarityStyle = getBadgeRarityStyling(b.tier, true);
                return (
                  <div
                    key={ub.id}
                    onClick={() => setSelectedBadgeForModal(b)}
                    className={`p-3 rounded-xl border ${rarityStyle.card} text-center cursor-pointer transition-all group ${
                      rarityStyle.hasAura ? 'hover:scale-105' : 'hover:border-neutral-400 dark:hover:border-neutral-600'
                    }`}
                  >
                    <div className={`w-12 h-12 mx-auto rounded-xl flex items-center justify-center text-2xl mb-2 transition-transform group-hover:scale-110 border ${rarityStyle.iconBox}`}>
                      <BadgeIconRenderer iconName={b.icon} size={22} />
                    </div>
                    <span className="font-serif text-xs font-bold text-neutral-900 dark:text-neutral-100 block truncate">
                      {b.name}
                    </span>
                    <span className={`text-[9px] font-mono uppercase block mt-1 px-1.5 py-0.5 rounded-full truncate ${rarityStyle.tag}`}>
                      {rarityStyle.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Exclusive Editorial Admin Hub (Hidden for regular readers; visible only to jonjoaoneves@gmail.com) */}
          {isAdmin && isOwnProfile && (
            <div className="p-4 sm:p-5 rounded-2xl border-2 border-[#FF5500]/40 bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-white dark:to-neutral-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#FF5500] text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
                  <Shield size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FF5500] text-white">
                      Acesso Restrito
                    </span>
                    <span className="text-xs text-neutral-500 dark:text-neutral-400 font-mono">
                      {currentUser?.email}
                    </span>
                  </div>
                  <h4 className="font-serif text-base font-bold text-neutral-900 dark:text-neutral-100 mt-1">
                    Painel de Gestão Editorial & Catálogo
                  </h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    Gerenciamento completo de obras, upload de capítulos em lote, curadoria e auditoria.
                  </p>
                </div>
              </div>

              <button
                onClick={() => onNavigateAdmin && onNavigateAdmin()}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl font-sans font-bold text-xs bg-[#FF5500] hover:bg-[#E64D00] text-white transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer shrink-0"
              >
                <span>Acessar Painel Admin</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}

          {/* System Feature Hubs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              onClick={() => setShowOfflineModal(true)}
              className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all text-left flex items-start justify-between group shadow-2xs cursor-pointer"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                    <HardDrive size={16} />
                  </div>
                  <span className="font-serif text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Modo Offline
                  </span>
                </div>
                <p className="text-xs text-neutral-500">
                  {offlineStats.totalChapters} capítulos salvos ({offlineStats.usedFormatted})
                </p>
                {isOffline && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-500 font-semibold mt-1">
                    <WifiOff size={10} /> Ativo agora
                  </span>
                )}
              </div>
              <ChevronRight size={16} className="text-neutral-400 group-hover:text-neutral-700 dark:group-hover:text-neutral-200 mt-1" />
            </button>

            <button
              onClick={() => setShowNotificationModal(true)}
              className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all text-left flex items-start justify-between group shadow-2xs cursor-pointer"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                    <Bell size={16} />
                  </div>
                  <span className="font-serif text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Notificações Push
                  </span>
                </div>
                <p className="text-xs text-neutral-500">
                  Alertas de capítulos e comunidade
                </p>
                {unreadNotifications > 0 && (
                  <span className="inline-block text-[10px] font-mono font-bold text-red-600 bg-red-50 dark:bg-red-950/50 px-1.5 py-0.2 rounded mt-1">
                    {unreadNotifications} nova{unreadNotifications > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <ChevronRight size={16} className="text-neutral-400 group-hover:text-neutral-700 dark:group-hover:text-neutral-200 mt-1" />
            </button>

            {isOwnProfile && (
              <button
                onClick={handleExportData}
                className="p-4 rounded-xl border border-orange-500/30 bg-orange-500/5 dark:bg-orange-500/10 hover:border-orange-500/60 transition-all text-left flex items-start justify-between group shadow-2xs cursor-pointer"
                title="Baixar cópia portátil em JSON com histórico, favoritos, notas e marcas"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-md bg-orange-500/20 text-orange-600 dark:text-orange-400">
                      <Download size={16} />
                    </div>
                    <span className="font-serif text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Exportar Dados (JSON)
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Portabilidade total do histórico e biblioteca
                  </p>
                  <span className="inline-block text-[10px] font-mono font-medium text-orange-600 dark:text-orange-400 mt-0.5">
                    Backup completo (.json)
                  </span>
                </div>
                <Download size={16} className="text-orange-500 group-hover:translate-y-0.5 transition-transform mt-1" />
              </button>
            )}

            {onNavigateRecommendations && (
              <button
                onClick={onNavigateRecommendations}
                className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 hover:border-neutral-400 dark:hover:border-neutral-600 transition-all text-left flex items-start justify-between group shadow-2xs cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-md bg-[#FF5500]/10 text-[#FF5500]">
                      <Award size={16} />
                    </div>
                    <span className="font-serif text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Destaques & Recomendações
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">
                    Obras curadas para sua leitura
                  </p>
                </div>
                <ChevronRight size={16} className="text-neutral-400 group-hover:text-neutral-700 dark:group-hover:text-neutral-200 mt-1" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 2. BADGES & CONQUISTAS ("VIDA DO LEITOR") */}
      {activeTab === 'BADGES' && (
        <div className="space-y-6">
          {/* Progress Header */}
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <Award size={20} className="text-amber-500" />
                Marcas & Conquistas Editoriais
              </h3>
              <p className="text-xs text-neutral-500">
                Registros comemorativos de fidelidade, marcos de leitura e exploração no SÖGA
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-xs font-mono font-bold text-neutral-900 dark:text-neutral-100">
                  {unlockedBadgesCount} de {catalogBadges.length} desbloqueadas
                </span>
                <div className="w-36 bg-neutral-200 dark:bg-neutral-800 h-2 rounded-full overflow-hidden mt-1">
                  <div
                    className="bg-amber-500 h-full rounded-full transition-all"
                    style={{
                      width: `${catalogBadges.length > 0 ? (unlockedBadgesCount / catalogBadges.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              {isOwnProfile && (
                <button
                  onClick={handleEvaluateBadges}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90 transition-opacity"
                >
                  Avaliar Agora
                </button>
              )}
            </div>
          </div>

          {/* Filters: Category & Tier */}
          <div className="p-4 rounded-2xl border border-[#E4E4E7] dark:border-neutral-800 bg-white dark:bg-neutral-900/40 space-y-3 text-xs">
            {/* Raridade Tier Filter */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-neutral-500 dark:text-neutral-400 font-semibold mr-1">Raridade:</span>
                {[
                  { id: 'ALL', label: 'Todas' },
                  { id: 'LENDARIO', label: 'Lendárias (Aura Solar)', color: 'text-orange-600 dark:text-orange-400' },
                  { id: 'EPICO', label: 'Épicas', color: 'text-purple-600 dark:text-purple-400' },
                  { id: 'RARO', label: 'Raras', color: 'text-sky-600 dark:text-sky-400' },
                  { id: 'INCOMUM', label: 'Incomuns', color: 'text-emerald-600 dark:text-emerald-400' },
                  { id: 'COMUM', label: 'Comuns', color: 'text-neutral-600 dark:text-neutral-400' },
                ].map((tier) => (
                  <button
                    key={tier.id}
                    onClick={() => setBadgeTierFilter(tier.id)}
                    className={`px-3 py-1 rounded-lg transition-all font-medium cursor-pointer ${
                      badgeTierFilter === tier.id
                        ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold shadow-xs'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl">
                <button
                  onClick={() => setBadgeStatusFilter('ALL')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    badgeStatusFilter === 'ALL' ? 'bg-white dark:bg-neutral-700 font-bold shadow-2xs text-neutral-900 dark:text-white' : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  Todas
                </button>
                <button
                  onClick={() => setBadgeStatusFilter('UNLOCKED')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    badgeStatusFilter === 'UNLOCKED' ? 'bg-white dark:bg-neutral-700 font-bold shadow-2xs text-emerald-600 dark:text-emerald-400' : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  Conquistadas
                </button>
                <button
                  onClick={() => setBadgeStatusFilter('LOCKED')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    badgeStatusFilter === 'LOCKED' ? 'bg-white dark:bg-neutral-700 font-bold shadow-2xs text-neutral-700 dark:text-neutral-300' : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  Bloqueadas
                </button>
              </div>
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <span className="text-neutral-500 dark:text-neutral-400 font-semibold mr-1">Categoria:</span>
              {['ALL', 'Progresso', 'Dedicação', 'Comunidade', 'Especiais'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setBadgeCategoryFilter(cat)}
                  className={`px-2.5 py-0.5 rounded-md text-[11px] transition-colors cursor-pointer ${
                    badgeCategoryFilter === cat
                      ? 'bg-[#FF5500] text-white font-bold'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200'
                  }`}
                >
                  {cat === 'ALL' ? 'Todas as Categorias' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Badges Grid with Rarity Styling and Aura */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredBadges.map((badge) => {
              const ub = userBadges.find((item) => item.badge_id === badge.id);
              const isUnlocked = Boolean(ub);
              const rarityStyle = getBadgeRarityStyling(badge.tier, isUnlocked);

              return (
                <div
                  key={badge.id}
                  onClick={() => setSelectedBadgeForModal(badge)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 relative overflow-hidden group ${
                    rarityStyle.card
                  }`}
                >
                  {/* Icon Box with Rarity Styling */}
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 border transition-transform group-hover:scale-105 ${
                      rarityStyle.iconBox
                    }`}
                  >
                    <BadgeIconRenderer iconName={badge.icon} size={24} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-serif text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate block">
                        {badge.name}
                      </span>
                      <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full shrink-0 ${rarityStyle.tag}`}>
                        {rarityStyle.label}
                      </span>
                    </div>

                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 line-clamp-2">
                      {badge.description}
                    </p>

                    <div className="flex items-center justify-between pt-2 mt-2 border-t border-neutral-100 dark:border-neutral-800/60 text-[10px]">
                      <span className="text-neutral-400 font-mono">
                        {badge.category} • ~{badge.rarity_percentage}% leitores
                      </span>
                      {isUnlocked ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                          <Check size={12} /> Conquistada
                        </span>
                      ) : (
                        <span className="text-neutral-400 flex items-center gap-1">
                          <Lock size={10} /> Bloqueada
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 3. COLLECTIONS (LISTAS DO LEITOR) */}
      {activeTab === 'COLLECTIONS' && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <Layers size={20} className="text-neutral-500" />
                Coleções & Listas Personalizadas
              </h3>
              <p className="text-xs text-neutral-500">
                Agrupamentos temáticos e seleções curatoriais organizadas por você
              </p>
            </div>

            {isOwnProfile && (
              <button
                onClick={() => setShowCreateCollectionModal(true)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90 transition-opacity flex items-center gap-1.5"
              >
                <ListPlus size={15} />
                <span>Nova Coleção</span>
              </button>
            )}
          </div>

          {collections.length === 0 ? (
            <div className="py-12 text-center p-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/30 text-xs text-neutral-400 space-y-3">
              <p>Nenhuma coleção criada até o momento.</p>
              {isOwnProfile && (
                <button
                  onClick={() => setShowCreateCollectionModal(true)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-900"
                >
                  Criar sua primeira lista
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {collections.map((col) => {
                const firstSeries = allSeries.find((s) => s.id === col.items[0]?.series_id);
                const coverImage = col.cover_image_path || firstSeries?.cover_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';

                return (
                  <div
                    key={col.id}
                    onClick={() => setSelectedCollectionDetail(col)}
                    className="group rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 overflow-hidden cursor-pointer hover:border-neutral-400 dark:hover:border-neutral-600 transition-all flex flex-col shadow-2xs"
                  >
                    <div className="relative h-36 w-full overflow-hidden bg-neutral-900">
                      <img
                        src={coverImage}
                        alt={col.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <div className="absolute top-2.5 right-2.5">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/60 text-white border border-white/20 backdrop-blur-xs flex items-center gap-1">
                          {col.visibility === 'PUBLIC' ? <Globe size={10} /> : <Lock size={10} />}
                          {col.visibility === 'PUBLIC' ? 'Pública' : 'Privada'}
                        </span>
                      </div>
                      <div className="absolute bottom-2.5 left-3">
                        <span className="text-[11px] font-mono font-semibold text-white/90">
                          {col.items.length} obras
                        </span>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        <h4 className="font-serif text-sm font-bold text-neutral-900 dark:text-neutral-100 group-hover:underline">
                          {col.name}
                        </h4>
                        <p className="text-xs text-neutral-500 line-clamp-2 mt-1">
                          {col.description || 'Sem descrição curatorial.'}
                        </p>
                      </div>

                      <span className="text-[10px] text-neutral-400 block pt-2 border-t border-neutral-100 dark:border-neutral-800">
                        Atualizada em {new Date(col.updated_at).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Collection Detail Modal / Viewer */}
          {selectedCollectionDetail && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden font-sans">
                <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100">
                      {selectedCollectionDetail.name}
                    </h3>
                    <p className="text-xs text-neutral-500">
                      {selectedCollectionDetail.description}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedCollectionDetail(null)}
                    className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-2">
                  {selectedCollectionDetail.items.length === 0 ? (
                    <p className="text-center py-6 text-xs text-neutral-400">
                      Nenhuma obra nesta lista.
                    </p>
                  ) : (
                    selectedCollectionDetail.items.map((item) => {
                      const series = allSeries.find((s) => s.id === item.series_id);
                      if (!series) return null;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/40 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                        >
                          <div
                            className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                            onClick={() => {
                              setSelectedCollectionDetail(null);
                              onSelectSeries && onSelectSeries(series.id);
                            }}
                          >
                            <img
                              src={series.cover_url}
                              alt={series.title}
                              className="w-10 h-14 rounded object-cover shadow-2xs"
                            />
                            <div className="truncate">
                              <span className="font-serif text-xs font-bold text-neutral-900 dark:text-neutral-100 block truncate">
                                {series.title}
                              </span>
                              <span className="text-[11px] text-neutral-400 block">
                                {series.type} • {series.score ? `★ ${series.score}` : 'Sem nota'}
                              </span>
                            </div>
                          </div>

                          {isOwnProfile && (
                            <button
                              onClick={() => {
                                sogaStorage.removeSeriesFromCollection(selectedCollectionDetail.id, series.id);
                                loadData();
                                setSelectedCollectionDetail(sogaStorage.getCollectionById(selectedCollectionDetail.id) || null);
                              }}
                              className="p-1.5 text-neutral-400 hover:text-rose-500 transition-colors"
                              title="Remover da lista"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="px-6 py-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-between items-center text-xs">
                  {isOwnProfile && (
                    <button
                      onClick={() => {
                        sogaStorage.deleteCollection(selectedCollectionDetail.id);
                        setSelectedCollectionDetail(null);
                        loadData();
                      }}
                      className="text-rose-600 hover:underline"
                    >
                      Excluir Coleção
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedCollectionDetail(null)}
                    className="ml-auto px-4 py-1.5 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: 4. STATS & ERAS ("VIDA DO LEITOR" INFOGRAPHICS) */}
      {activeTab === 'STATS' && stats && (
        <div className="space-y-8">
          {/* Main Infographic Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40">
              <span className="text-[11px] text-neutral-400 font-semibold block mb-1">
                PÁGINAS ESTIMADAS
              </span>
              <strong className="font-serif text-2xl text-neutral-900 dark:text-neutral-100">
                {stats.pages_read.toLocaleString('pt-BR')}
              </strong>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40">
              <span className="text-[11px] text-neutral-400 font-semibold block mb-1">
                DIAS ATIVOS NO SÖGA
              </span>
              <strong className="font-serif text-2xl text-neutral-900 dark:text-neutral-100">
                {stats.active_days_count} dias
              </strong>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40">
              <span className="text-[11px] text-neutral-400 font-semibold block mb-1">
                MAIOR SEQUÊNCIA
              </span>
              <strong className="font-serif text-2xl text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                <Calendar size={20} className="text-[#FF5500]" />
                {stats.longest_reading_streak} dias
              </strong>
            </div>

            <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40">
              <span className="text-[11px] text-neutral-400 font-semibold block mb-1">
                COMENTÁRIOS FEITOS
              </span>
              <strong className="font-serif text-2xl text-neutral-900 dark:text-neutral-100">
                {stats.comments_count}
              </strong>
            </div>
          </div>

          {/* Gêneros & Formatos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Gêneros */}
            <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 space-y-4">
              <h4 className="font-serif text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <Compass size={16} className="text-neutral-500" />
                Gêneros Prediletos
              </h4>
              <div className="space-y-3">
                {stats.top_genres.map((g) => (
                  <div key={g.genre} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-neutral-800 dark:text-neutral-200">{g.genre}</span>
                      <span className="font-mono text-neutral-500">{g.percentage}% ({g.count} obras)</span>
                    </div>
                    <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-neutral-900 dark:bg-white h-full rounded-full"
                        style={{ width: `${g.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Formatos e Autores */}
            <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 space-y-4">
              <h4 className="font-serif text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <BookOpen size={16} className="text-neutral-500" />
                Distribuição por Formato
              </h4>
              <div className="space-y-3">
                {stats.formats_distribution.map((f) => (
                  <div key={f.type} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-neutral-800 dark:text-neutral-200">{f.type}</span>
                      <span className="font-mono text-neutral-500">{f.percentage}%</span>
                    </div>
                    <div className="w-full bg-neutral-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-500 h-full rounded-full"
                        style={{ width: `${f.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                <span className="text-neutral-400 font-semibold block mb-2">Autores Mais Lidos:</span>
                <div className="flex flex-wrap gap-2">
                  {stats.most_read_authors.map((a) => (
                    <span
                      key={a.author}
                      className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-medium"
                    >
                      {a.author} ({a.count})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Temporal Reading Habits */}
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 space-y-4">
            <h4 className="font-serif text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Clock size={16} className="text-neutral-500" />
              Horários & Hábitos de Leitura
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {stats.activity_by_hour.map((h) => (
                <div
                  key={h.hour}
                  className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 text-center"
                >
                  <span className="text-[11px] text-neutral-500 block mb-1">
                    {h.hour}
                  </span>
                  <strong className="font-serif text-xl text-neutral-900 dark:text-neutral-100">
                    {h.count} leituras
                  </strong>
                </div>
              ))}
            </div>
          </div>

          {/* RETROSPECTIVA "SUA ERA NO SÖGA" */}
          <div className="space-y-4">
            <div className="border-b border-neutral-200 dark:border-neutral-800 pb-2">
              <h3 className="font-serif text-xl font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <Award size={20} className="text-amber-500" />
                Retrospectiva: Suas Eras no SÖGA
              </h3>
              <p className="text-xs text-neutral-500">
                A evolução da sua história anual através de marcos, obras e recordes
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {stats.annual_eras.map((era) => (
                <div
                  key={era.year}
                  className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 space-y-3 relative overflow-hidden group shadow-2xs hover:border-neutral-400 dark:hover:border-neutral-600 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-amber-600 dark:text-amber-400">
                      Ano {era.year}
                    </span>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                      {era.top_genre}
                    </span>
                  </div>

                  <h4 className="font-serif text-base font-bold text-neutral-900 dark:text-neutral-100">
                    {era.title}
                  </h4>

                  <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed italic">
                    "{era.highlight}"
                  </p>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800 text-center font-mono text-xs">
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Capítulos</span>
                      <strong className="text-neutral-900 dark:text-neutral-100">{era.chapters_read}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Concluídas</span>
                      <strong className="text-neutral-900 dark:text-neutral-100">{era.series_completed}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Marcas</span>
                      <strong className="text-neutral-900 dark:text-neutral-100">{era.badges_earned}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 5. TIMELINE (LINHA DO TEMPO DA HISTÓRIA DO LEITOR) */}
      {activeTab === 'TIMELINE' && (
        <div className="space-y-4">
          <div className="border-b border-neutral-200 dark:border-neutral-800 pb-2">
            <h3 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <History size={18} className="text-neutral-500" />
              Linha do Tempo: Sua História no SÖGA
            </h3>
            <p className="text-xs text-neutral-500">
              Registro cronológico dos momentos memoráveis, desbloqueios e listas
            </p>
          </div>

          {activities.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-400">
              Nenhuma atividade recente registrada.
            </div>
          ) : (
            <div className="space-y-3 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-200 dark:before:bg-neutral-800">
              {activities.map((act) => (
                <div key={act.id} className="relative pl-10">
                  <div className="absolute left-2.5 top-3 w-3 h-3 rounded-full bg-neutral-900 dark:bg-white border-2 border-white dark:border-neutral-900" />
                  <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                        {act.metadata?.title || 'Atividade no SÖGA'}
                      </span>
                      <span className="text-[11px] text-neutral-400 font-mono">
                        {new Date(act.created_at).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    {act.metadata?.badge_name && (
                      <p className="text-neutral-500">
                        Marca: {act.metadata.badge_name}
                      </p>
                    )}
                    {act.metadata?.series_title && (
                      <p className="text-neutral-500">
                        Obra: {act.metadata.series_title}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: 6. BOOKMARKS (MARCADORES SALVOS) */}
      {activeTab === 'BOOKMARKS' && (
        <div className="space-y-4">
          <div className="border-b border-neutral-200 dark:border-neutral-800 pb-2">
            <h3 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Bookmark size={18} className="text-neutral-500" />
              Marcadores Salvos
            </h3>
            <p className="text-xs text-neutral-500">
              Páginas marcadas durante a leitura para revisitar posteriormente
            </p>
          </div>

          {bookmarks.length === 0 ? (
            <p className="text-xs text-neutral-400 py-6 text-center">
              Nenhum marcador salvo ainda. Durante a leitura de qualquer capítulo, toque no ícone de marcador para salvar a página.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {bookmarks.map((bm) => {
                const series = allSeries.find((s) => s.id === bm.series_id);
                const thumbUrl = bm.page_image_url || series?.cover_url;
                return (
                  <div
                    key={bm.id}
                    className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/40 hover:border-neutral-400 dark:hover:border-neutral-700 transition-all flex items-start gap-3 text-xs group"
                  >
                    {thumbUrl && (
                      <div 
                        onClick={() => onOpenReader(bm.series_id, bm.chapter_id, bm.page_number)}
                        className="w-14 h-20 rounded-md overflow-hidden bg-neutral-100 dark:bg-neutral-800 flex-shrink-0 cursor-pointer shadow-xs"
                      >
                        <img 
                          src={thumbUrl} 
                          alt={`Página ${bm.page_number}`} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                        />
                      </div>
                    )}
                    <div 
                      className="cursor-pointer flex-1 min-w-0"
                      onClick={() => onOpenReader(bm.series_id, bm.chapter_id, bm.page_number)}
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100 truncate text-xs">
                          {bm.series_title || series?.title || 'Obra'}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-600 dark:text-orange-400 font-medium">
                          Pág. {bm.page_number}
                        </span>
                      </div>
                      <span className="text-neutral-500 dark:text-neutral-400 text-[11px] block mt-0.5 font-sans">
                        Capítulo {bm.chapter_number} • {new Date(bm.created_at).toLocaleDateString('pt-BR')}
                      </span>
                      {bm.note && (
                        <p className="mt-1.5 p-1.5 rounded bg-neutral-100 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 italic text-[11px] line-clamp-2">
                          "{bm.note}"
                        </p>
                      )}
                      <div className="mt-2 text-orange-600 dark:text-orange-400 font-medium text-[11px] inline-flex items-center gap-1 group-hover:underline">
                        <span>Continuar na Pág. {bm.page_number}</span>
                        <span>→</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveBookmark(bm.id)}
                      className="p-1 text-neutral-400 hover:text-rose-500 transition-colors self-start"
                      title="Remover marcador"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODALS */}
      <OfflineManagerModal
        isOpen={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
        onReadChapter={onOpenReader}
      />

      <NotificationSettingsModal
        isOpen={showNotificationModal}
        onClose={() => setShowNotificationModal(false)}
      />

      {currentUser && (
        <EditProfileModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          user={currentUser}
          onUpdated={(updated) => {
            setCurrentUser(updated);
            setViewedUser(updated);
            loadData();
          }}
        />
      )}

      <BadgeDetailModal
        badge={selectedBadgeForModal}
        userBadge={selectedBadgeForModal ? userBadges.find((ub) => ub.badge_id === selectedBadgeForModal.id) : null}
        isOpen={Boolean(selectedBadgeForModal)}
        onClose={() => setSelectedBadgeForModal(null)}
      />

      {currentUser && (
        <CreateCollectionModal
          isOpen={showCreateCollectionModal}
          onClose={() => setShowCreateCollectionModal(false)}
          userId={currentUser.id}
          allSeries={allSeries}
          onCreated={loadData}
        />
      )}

      {activeUser && currentUser && (
        <FollowersModal
          isOpen={showFollowersModal}
          onClose={() => setShowFollowersModal(false)}
          targetUser={activeUser}
          currentUserId={currentUser.id}
          onSelectUser={(u) => {
            setViewedUser(u);
            loadData();
          }}
        />
      )}

      {/* Floating Export Feedback Toast */}
      {exportToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md p-4 rounded-2xl bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 shadow-xl border border-neutral-700/50 dark:border-neutral-200/60 flex items-start gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400 dark:text-orange-600 shrink-0">
            <FileJson size={20} />
          </div>
          <div className="flex-1 text-xs">
            <div className="font-serif font-bold text-sm mb-0.5">Portabilidade de Dados</div>
            <p className="opacity-90 leading-relaxed">{exportToast}</p>
          </div>
          <button
            onClick={() => setExportToast(null)}
            className="p-1 hover:opacity-75 transition-opacity text-neutral-400"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
};
