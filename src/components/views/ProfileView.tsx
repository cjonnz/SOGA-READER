import React, { useState, useEffect, useMemo } from 'react';
import { 
  BookOpen, 
  CheckCircle, 
  Heart, 
  Bookmark, 
  Clock, 
  HardDrive, 
  Bell, 
  WifiOff, 
  Award, 
  Users, 
  Edit3, 
  History, 
  Calendar, 
  Compass, 
  ArrowRight, 
  Check, 
  LogOut,
  Gift,
  Trophy,
  Pin
} from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { 
  UserProfile, 
  Collection, 
  ReaderDetailedStats, 
  Series, 
  ReadingProgress,
  OfflineStorageStats,
  Bookmark as UserBookmark
} from '../../types';
import { SogaBadge } from '../ui/SogaBadge';
import { OfflineManagerModal } from '../offline/OfflineManagerModal';
import { NotificationSettingsModal } from '../notifications/NotificationSettingsModal';
import { EditProfileModal } from '../profile/EditProfileModal';
import { CreateCollectionModal } from '../profile/CreateCollectionModal';
import { FollowersModal } from '../profile/FollowersModal';
import { useAuth } from '../../hooks/useAuth';
import { Badge, SOGA_BADGES, UserBadgeProgress } from '../../data/badges';
import { BadgeEngine } from '../../services/badgeEngine';
import { BadgeCard } from '../badges/BadgeCard';
import { ReferralLinkBox } from '../profile/ReferralLinkBox';

interface ProfileViewProps {
  onOpenReader: (seriesId: string, chapterId: string, initialPage?: number) => void;
  onNavigateRecommendations?: () => void;
  onSelectSeries?: (seriesId: string) => void;
  onOpenAuthModal?: (notice?: string) => void;
}

type TabType = 'OVERVIEW' | 'BADGES' | 'COLLECTIONS' | 'STATS' | 'BOOKMARKS';

export const ProfileView: React.FC<ProfileViewProps> = ({ 
  onOpenReader, 
  onNavigateRecommendations,
  onSelectSeries,
  onOpenAuthModal,
}) => {
  const { user, profile, isVisitor, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState<TabType>('OVERVIEW');
  const [badgesWithProgress, setBadgesWithProgress] = useState<{ badge: Badge; progress: UserBadgeProgress }[]>([]);
  const [pinnedBadges, setPinnedBadges] = useState<Badge[]>([]);
  const [badgeCategoryFilter, setBadgeCategoryFilter] = useState<string>('ALL');
  const [badgeRarityFilter, setBadgeRarityFilter] = useState<string>('ALL');

  const [allSeries, setAllSeries] = useState<Series[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [stats, setStats] = useState<ReaderDetailedStats | null>(null);
  const [currentlyReading, setCurrentlyReading] = useState<{ progress: ReadingProgress; series: Series; chapter: any }[]>([]);
  const [completedWorks, setCompletedWorks] = useState<{ series: Series; completedAt?: string }[]>([]);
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
    formattedQuota: '500 MB',
    isSimulatedOffline: false,
  });
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0);

  // Modals for profile features
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [showCreateCollectionModal, setShowCreateCollectionModal] = useState<boolean>(false);
  const [showFollowersModal, setShowFollowersModal] = useState<boolean>(false);
  const [followersModalTab, setFollowersModalTab] = useState<'FOLLOWERS' | 'FOLLOWING'>('FOLLOWERS');

  const effectiveUserId = user?.id || 'usr-reader-01';

  // Load badges
  const loadBadges = async () => {
    try {
      const data = await BadgeEngine.getUserBadges(user?.id);
      setBadgesWithProgress(data);
      if (user?.id) {
        const pinned = await BadgeEngine.getPinnedBadges(user.id);
        setPinnedBadges(pinned);
      }
    } catch {
      // Safe fallback
    }
  };

  useEffect(() => {
    loadBadges();
  }, [user?.id]);

  // Load reading data
  const loadData = () => {
    try {
      const loadedSeries = sogaStorage.getSeries();
      setAllSeries(loadedSeries);

      // Bookmarks
      setBookmarks(sogaStorage.getBookmarks());

      // Reading progress
      const progresses = sogaStorage.getReadingProgress();
      const inProgress: { progress: ReadingProgress; series: Series; chapter: any }[] = [];
      const completed: { series: Series; completedAt?: string }[] = [];

      progresses.forEach((p) => {
        const s = loadedSeries.find((item) => item.id === p.series_id);
        if (s) {
          const chap = sogaStorage.getChapterById(p.chapter_id);
          if (p.completed || p.percentage >= 95) {
            if (!completed.some((c) => c.series.id === s.id)) {
              completed.push({ series: s, completedAt: p.last_read_at });
            }
          } else {
            inProgress.push({ progress: p, series: s, chapter: chap });
          }
        }
      });

      setCurrentlyReading(inProgress);
      setCompletedWorks(completed);

      // Collections
      setCollections(sogaStorage.getCollections());

      // Stats
      setStats(sogaStorage.getReaderDetailedStats(effectiveUserId));

      // Notifications & Offline stats
      setUnreadNotifications(sogaStorage.getUnreadNotificationCount());
      setOfflineStats(sogaStorage.getOfflineStorageStats());
    } catch (err) {
      console.error('[ProfileView] Error loading data:', err);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = sogaStorage.subscribe(loadData);
    return () => unsub();
  }, [effectiveUserId]);

  const handleTogglePin = async (badgeId: string) => {
    if (!user?.id) return;

    const currentlyPinnedIds = badgesWithProgress
      .filter((b) => b.progress.isPinned)
      .map((b) => b.badge.id);

    let nextPinnedIds: string[];
    if (currentlyPinnedIds.includes(badgeId)) {
      nextPinnedIds = currentlyPinnedIds.filter((id) => id !== badgeId);
    } else {
      if (currentlyPinnedIds.length >= 3) {
        alert('Você já fixou o limite máximo de 3 marcas no perfil.');
        return;
      }
      nextPinnedIds = [...currentlyPinnedIds, badgeId];
    }

    await BadgeEngine.setPinnedBadges(user.id, nextPinnedIds);
    await loadBadges();
  };

  const handleRemoveBookmark = (id: string) => {
    sogaStorage.removeBookmark(id);
    setBookmarks(sogaStorage.getBookmarks());
  };

  // Filtered Badges
  const filteredBadges = useMemo(() => {
    return badgesWithProgress.filter(({ badge, progress }) => {
      if (badgeCategoryFilter !== 'ALL' && badge.category !== badgeCategoryFilter) {
        return false;
      }
      if (badgeRarityFilter !== 'ALL' && badge.rarity !== badgeRarityFilter) {
        return false;
      }
      return true;
    });
  }, [badgesWithProgress, badgeCategoryFilter, badgeRarityFilter]);

  const unlockedCount = badgesWithProgress.filter((i) => i.progress.unlocked).length;

  // VISITOR VIEW: If not logged in, prompt visitor to sign in / create account
  if (isVisitor || !user) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-[#FF5500]/10 border border-[#FF5500]/30 mx-auto flex items-center justify-center text-[#FF5500] shadow-xl">
          <Trophy size={40} />
        </div>
        <div className="space-y-2">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-100">
            Perfil do Leitor SÖGA
          </h2>
          <p className="font-sans text-sm text-neutral-600 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
            Crie uma conta gratuita para salvar seu progresso e interagir com a comunidade.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 text-left space-y-4 max-w-md mx-auto shadow-xl">
          <div className="text-xs font-semibold text-amber-400 uppercase tracking-wider font-mono">
            Vantagens do Leitor Cadastrado:
          </div>
          <ul className="text-xs text-neutral-300 space-y-2.5 font-sans">
            <li className="flex items-center gap-2">
              <Check size={14} className="text-emerald-400" />
              Sincronização em nuvem do progresso em cada capítulo
            </li>
            <li className="flex items-center gap-2">
              <Check size={14} className="text-emerald-400" />
              Desbloqueio de 19 Badges e Marcas exclusivas de leitura
            </li>
            <li className="flex items-center gap-2">
              <Check size={14} className="text-emerald-400" />
              Comentários e avaliações nos quadrinhos favoritos
            </li>
            <li className="flex items-center gap-2">
              <Check size={14} className="text-emerald-400" />
              Link exclusivo de indicação para convidar amigos
            </li>
          </ul>

          <button
            onClick={() => onOpenAuthModal?.('Crie uma conta gratuita para salvar seu progresso e interagir com a comunidade.')}
            className="w-full py-3 rounded-xl bg-[#FF5500] hover:bg-[#e04b00] text-white font-bold text-xs tracking-wider uppercase shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer mt-2"
          >
            Criar Conta ou Fazer Login <ArrowRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  // Active user data
  const displayName = profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Leitor SÖGA';
  const displayUsername = profile?.username || user.user_metadata?.username || user.email?.split('@')[0] || 'leitor';
  const avatarUrl = profile?.avatar_url || user.user_metadata?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80';
  const bannerUrl = profile?.banner_url || 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1600&q=80';
  const bio = profile?.bio || 'Leitor apaixonado de mangás, manhwas e quadrinhos no SÖGA.';

  return (
    <div className="space-y-6 pb-20">
      {/* Reader Profile Banner & Header */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] overflow-hidden shadow-xs">
        {/* Cover Art Banner */}
        <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-neutral-900">
          <img
            src={bannerUrl}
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
                  src={avatarUrl}
                  alt={displayName}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-white dark:border-[#121217] shadow-md bg-neutral-200 dark:bg-neutral-800"
                />
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="font-serif text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                    {displayName}
                  </h1>
                  <SogaBadge variant="brand" size="xs">
                    LEITOR
                  </SogaBadge>
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-mono text-neutral-500 dark:text-neutral-400">
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                    @{displayUsername}
                  </span>
                  <span>•</span>
                  <span>Membro SÖGA</span>
                </div>

                {/* Vitrine do Perfil (Até 3 Marcas Fixadas) */}
                {pinnedBadges.length > 0 && (
                  <div className="flex items-center justify-center sm:justify-start gap-2 pt-1.5 flex-wrap">
                    <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                      <Pin size={10} className="text-amber-400" /> Fixadas:
                    </span>
                    {pinnedBadges.map((badge) => (
                      <span
                        key={badge.id}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-serif font-bold shadow-xs"
                        title={badge.description}
                      >
                        <Award size={12} className="text-amber-400" />
                        {badge.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Profile Action Buttons */}
            <div className="flex items-center justify-center sm:justify-end gap-2.5">
              <button
                onClick={() => setShowEditModal(true)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Edit3 size={14} />
                <span>Editar Perfil</span>
              </button>
              <button
                onClick={() => signOut()}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-red-500 hover:text-red-400 hover:bg-red-500/10 border border-red-500/20 transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Sair da conta"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>

          {/* Bio text */}
          {bio && (
            <p className="text-xs text-neutral-600 dark:text-neutral-300 max-w-2xl mt-3 leading-relaxed">
              {bio}
            </p>
          )}

          {/* Quick Metrics Bar */}
          <div className="flex flex-wrap items-center gap-6 pt-4 mt-4 border-t border-neutral-100 dark:border-neutral-800/80 text-xs">
            <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
              <strong className="text-neutral-900 dark:text-neutral-100 font-mono text-sm">
                {stats?.chapters_read || currentlyReading.length + completedWorks.length * 10}
              </strong>
              <span>Capítulos Lidos</span>
            </div>

            <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
              <strong className="text-neutral-900 dark:text-neutral-100 font-mono text-sm">
                {completedWorks.length}
              </strong>
              <span>Obras Concluídas</span>
            </div>

            <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
              <strong className="text-neutral-900 dark:text-neutral-100 font-mono text-sm">
                {unlockedCount} / {SOGA_BADGES.length}
              </strong>
              <span>Marcas</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center overflow-x-auto border-t border-neutral-200 dark:border-neutral-800 px-6 scrollbar-none bg-neutral-50/50 dark:bg-neutral-900/30 text-xs font-medium">
          {[
            { id: 'OVERVIEW', label: 'Visão Geral' },
            { id: 'BADGES', label: `Marcas & Conquistas (${unlockedCount}/${SOGA_BADGES.length})` },
            { id: 'COLLECTIONS', label: 'Listas & Coleções' },
            { id: 'STATS', label: 'Estatísticas' },
            { id: 'BOOKMARKS', label: `Marcadores (${bookmarks.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`py-3.5 px-4 font-sans whitespace-nowrap transition-colors relative cursor-pointer ${
                activeTab === tab.id
                  ? 'text-[#FF5500] font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#FF5500]'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB CONTENT: 1. OVERVIEW */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* Referral Box (Section 7.3) */}
          <ReferralLinkBox username={displayUsername} />

          {/* Currently Reading */}
          <div className="space-y-3">
            <h3 className="font-serif text-lg font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <BookOpen size={18} className="text-[#FF5500]" />
              Lendo Atualmente
            </h3>

            {currentlyReading.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 text-sm font-sans">
                Você ainda não tem leituras em andamento. Explore o catálogo para começar!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {currentlyReading.slice(0, 6).map(({ progress, series, chapter }) => (
                  <div
                    key={series.id}
                    onClick={() => onOpenReader(series.id, progress.chapter_id, progress.page)}
                    className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] hover:border-[#FF5500]/50 transition-all cursor-pointer flex gap-3 group shadow-2xs"
                  >
                    <img
                      src={series.cover_url}
                      alt={series.title}
                      className="w-14 h-20 object-cover rounded-lg shrink-0 shadow-xs"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400 uppercase">
                        Capítulo {chapter?.number || 1} • {progress.percentage}%
                      </span>
                      <h4 className="font-serif text-sm sm:text-base font-bold text-neutral-900 dark:text-neutral-100 truncate group-hover:text-[#FF5500] transition-colors">
                        {series.title}
                      </h4>
                      <div className="w-full bg-neutral-200 dark:bg-neutral-800 h-2 rounded-full overflow-hidden mt-2">
                        <div
                          className="bg-[#FF5500] h-full rounded-full transition-all"
                          style={{ width: `${progress.percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 2. BADGES & CONQUISTAS (Specification 6 & 7) */}
      {activeTab === 'BADGES' && (
        <div className="space-y-6">
          {/* Progress Header */}
          <div className="p-5 sm:p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1.5">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <Award size={22} className="text-amber-500" />
                Marcas & Conquistas SÖGA
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 max-w-xl">
                19 conquistas mapeadas para sua jornada de leitor. Fixe até 3 marcas desbloqueadas no topo do seu perfil!
              </p>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <span className="text-xs sm:text-sm font-mono font-bold text-neutral-800 dark:text-neutral-200">
                {unlockedCount} de {SOGA_BADGES.length} desbloqueadas
              </span>
              <div className="w-40 bg-neutral-200 dark:bg-neutral-800 h-2.5 rounded-full overflow-hidden mt-1.5 p-0.5">
                <div
                  className="bg-gradient-to-r from-amber-500 to-[#FF5500] h-full rounded-full transition-all duration-500"
                  style={{ width: `${(unlockedCount / SOGA_BADGES.length) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Filters: Category & Rarity */}
          <div className="p-4 sm:p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] space-y-3.5 text-xs sm:text-sm shadow-xs">
            {/* Category Filter */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-neutral-700 dark:text-neutral-300 font-semibold mr-1">Categoria:</span>
              {[
                { id: 'ALL', label: 'Todas' },
                { id: 'LEITURA', label: 'Leitura & Maratonas' },
                { id: 'ENGAJAMENTO', label: 'Engajamento' },
                { id: 'SOCIAL', label: 'Social' },
                { id: 'FIDELIDADE', label: 'Fidelidade' },
                { id: 'SECRETA', label: 'Secretas' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setBadgeCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-xl font-medium transition-all cursor-pointer ${
                    badgeCategoryFilter === cat.id
                      ? 'bg-[#FF5500] text-white font-bold shadow-xs'
                      : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Rarity Filter */}
            <div className="flex items-center gap-2 flex-wrap pt-2.5 border-t border-neutral-200 dark:border-neutral-800">
              <span className="text-neutral-700 dark:text-neutral-300 font-semibold mr-1">Raridade:</span>
              {[
                { id: 'ALL', label: 'Todas' },
                { id: 'COMUM', label: 'Comum' },
                { id: 'RARO', label: 'Raro' },
                { id: 'ÉPICO', label: 'Épico' },
                { id: 'LENDÁRIO', label: 'Lendário' },
              ].map((r) => (
                <button
                  key={r.id}
                  onClick={() => setBadgeRarityFilter(r.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    badgeRarityFilter === r.id
                      ? 'bg-amber-500 text-neutral-950 font-bold shadow-xs'
                      : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Badges Grid (19 Badges from specification) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredBadges.map(({ badge, progress }) => (
              <BadgeCard
                key={badge.id}
                badge={badge}
                progress={progress}
                onTogglePin={handleTogglePin}
                canPin={progress.unlocked}
              />
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: 3. COLLECTIONS */}
      {activeTab === 'COLLECTIONS' && (
        <div className="space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] flex items-center justify-between shadow-xs">
            <div>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
                Suas Coleções & Listas
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-0.5">
                Organize suas leituras em pastas temáticas personalizadas
              </p>
            </div>
            <button
              onClick={() => setShowCreateCollectionModal(true)}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#FF5500] hover:bg-[#e04b00] text-white flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              Nova Coleção
            </button>
          </div>

          {collections.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 text-sm font-sans">
              Você ainda não criou coleções personalizadas.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {collections.map((col) => (
                <div key={col.id} className="p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] space-y-2 shadow-2xs">
                  <h4 className="font-serif text-base font-bold text-neutral-900 dark:text-neutral-100">{col.name}</h4>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">{col.description || 'Sem descrição'}</p>
                  <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400 block pt-1">
                    {col.items?.length || 0} obras adicionadas
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: 4. STATS */}
      {activeTab === 'STATS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] shadow-xs">
              <span className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 font-sans block mb-1">Capítulos Lidos</span>
              <strong className="text-2xl font-mono text-neutral-900 dark:text-neutral-100">
                {stats?.chapters_read || currentlyReading.length + completedWorks.length * 10}
              </strong>
            </div>
            <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] shadow-xs">
              <span className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 font-sans block mb-1">Obras Concluídas</span>
              <strong className="text-2xl font-mono text-neutral-900 dark:text-neutral-100">
                {completedWorks.length}
              </strong>
            </div>
            <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] shadow-xs">
              <span className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 font-sans block mb-1">Marcas Desbloqueadas</span>
              <strong className="text-2xl font-mono text-amber-600 dark:text-amber-400">
                {unlockedCount}
              </strong>
            </div>
            <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] shadow-xs">
              <span className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 font-sans block mb-1">Marcadores Salvos</span>
              <strong className="text-2xl font-mono text-neutral-900 dark:text-neutral-100">
                {bookmarks.length}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: 5. BOOKMARKS */}
      {activeTab === 'BOOKMARKS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Bookmark size={20} className="text-[#FF5500]" />
              Marcadores de Páginas ({bookmarks.length})
            </h3>
          </div>

          {bookmarks.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-neutral-50 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 text-sm font-sans">
              Você ainda não marcou nenhuma página. Enquanto estiver lendo, toque no ícone de marcador para salvar momentos favoritos!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121217] space-y-2.5 flex flex-col justify-between shadow-2xs"
                >
                  <div>
                    <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
                      Capítulo {bm.chapter_number} • Página {bm.page_number}
                    </span>
                    <h4 className="font-serif text-base font-bold text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
                      {bm.series_title || 'Obra SÖGA'}
                    </h4>
                    {bm.note && (
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 italic font-serif mt-1.5 leading-relaxed">
                        "{bm.note}"
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-neutral-200 dark:border-neutral-800">
                    <button
                      onClick={() => onOpenReader(bm.series_id, bm.chapter_id, bm.page_number)}
                      className="text-xs sm:text-sm text-[#FF5500] hover:underline font-semibold cursor-pointer"
                    >
                      Ir para Página
                    </button>
                    <button
                      onClick={() => handleRemoveBookmark(bm.id)}
                      className="text-xs sm:text-sm text-neutral-500 hover:text-red-500 cursor-pointer"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODALS */}
      {showEditModal && (
        <EditProfileModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          user={sogaStorage.getCurrentUser()}
          onUpdated={() => loadData()}
        />
      )}

      {showCreateCollectionModal && (
        <CreateCollectionModal
          isOpen={showCreateCollectionModal}
          onClose={() => setShowCreateCollectionModal(false)}
          userId={effectiveUserId}
          allSeries={allSeries}
          onCreated={() => loadData()}
        />
      )}

      {showFollowersModal && (
        <FollowersModal
          isOpen={showFollowersModal}
          onClose={() => setShowFollowersModal(false)}
          targetUser={sogaStorage.getCurrentUser()}
          currentUserId={effectiveUserId}
          onSelectUser={() => {}}
        />
      )}

      {showOfflineModal && (
        <OfflineManagerModal
          isOpen={showOfflineModal}
          onClose={() => setShowOfflineModal(false)}
          onReadChapter={(sId, cId) => onOpenReader(sId, cId)}
        />
      )}

      {showNotificationModal && (
        <NotificationSettingsModal
          isOpen={showNotificationModal}
          onClose={() => setShowNotificationModal(false)}
        />
      )}
    </div>
  );
};
