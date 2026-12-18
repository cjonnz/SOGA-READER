import { Badge, SOGA_BADGES, UserBadgeProgress } from '../data/badges';
import { sogaStorage } from './storage';

const PINNED_KEY_PREFIX = 'yomi_pinned_badges_';

export const BadgeEngine = {
  async getUserBadges(userId: string): Promise<{ badge: Badge; progress: UserBadgeProgress }[]> {
    const progresses = sogaStorage.getReadingProgress(undefined, userId);
    const completedCount = progresses.filter((p) => p.completed).length;
    const notesCount = sogaStorage.getPageNotes(undefined, userId).length;
    const bookmarksCount = sogaStorage.getBookmarks().length;
    const collectionsCount = sogaStorage.getCollections(userId).length;
    const favCount = sogaStorage.getFavorites().length;
    const offlineCount = sogaStorage.getOfflineChapters().length;
    const stats = sogaStorage.getReaderDetailedStats(userId);
    const minutes = stats.total_minutes;

    let pinned: string[] = [];
    try {
      const raw = localStorage.getItem(`${PINNED_KEY_PREFIX}${userId}`);
      if (raw) pinned = JSON.parse(raw) as string[];
    } catch {
      pinned = [];
    }

    const hour = new Date().getHours();
    const isNightOwl = progresses.length > 0 && (hour >= 0 && hour < 5);

    const metricMap: Record<string, number> = {
      first_page: progresses.length > 0 ? 1 : 0,
      marathon_5: completedCount,
      marathon_25: completedCount,
      marathon_100: completedCount,
      time_15m: minutes,
      time_2h: minutes,
      time_10h: minutes,
      note_taker: notesCount,
      archivist: bookmarksCount,
      curator: collectionsCount,
      critic: 0,
      voice_reader: 0,
      ambassador: 0,
      guild_leader: 0,
      offline_traveler: offlineCount,
      collector_fav: favCount,
      explorer_genres: stats.favorite_genre !== 'Nenhum' ? 1 : 0,
      night_owl: isNightOwl ? 1 : 0,
      founder_mark: userId ? 1 : 0,
    };

    return SOGA_BADGES.map((badge) => {
      const current = metricMap[badge.id] ?? 0;
      const unlocked = current >= badge.target;
      return {
        badge,
        progress: {
          badgeId: badge.id,
          current: Math.min(current, badge.target),
          unlocked,
          unlockedAt: unlocked ? new Date().toISOString() : undefined,
          isPinned: unlocked && pinned.includes(badge.id),
        },
      };
    });
  },

  async getPinnedBadges(userId: string): Promise<Badge[]> {
    const all = await this.getUserBadges(userId);
    return all.filter((item) => item.progress.isPinned).map((item) => item.badge);
  },

  async setPinnedBadges(userId: string, badgeIds: string[]): Promise<void> {
    try {
      localStorage.setItem(`${PINNED_KEY_PREFIX}${userId}`, JSON.stringify(badgeIds.slice(0, 3)));
    } catch {
      // ignore
    }
  },
};
