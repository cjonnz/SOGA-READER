import { Badge, SOGA_BADGES, UserBadgeProgress } from '../data/badges';
import { supabase } from '../lib/supabase';
import { sogaStorage } from './storage';

const LOCAL_BADGES_KEY = 'soga_user_badges_v2';
const LOCAL_STREAK_KEY = 'soga_reading_streak_v2';

interface StoredBadgeRecord {
  user_id: string;
  badge_id: string;
  progress: number;
  unlocked: boolean;
  unlocked_at?: string;
  is_pinned?: boolean;
}

export class BadgeEngine {
  /**
   * Retrieves all badges merged with the user's progress and unlock state
   */
  static async getUserBadges(userId?: string): Promise<{ badge: Badge; progress: UserBadgeProgress }[]> {
    const defaultProgressMap = new Map<string, UserBadgeProgress>();
    
    // Initialize default progress for all badges
    SOGA_BADGES.forEach((b) => {
      defaultProgressMap.set(b.id, {
        badgeId: b.id,
        currentProgress: 0,
        unlocked: false,
        isPinned: false,
      });
    });

    if (!userId) {
      return SOGA_BADGES.map((badge) => ({
        badge,
        progress: defaultProgressMap.get(badge.id)!,
      }));
    }

    // 1. Try reading from Supabase
    try {
      const { data, error } = await supabase
        .from('user_badges')
        .select('*')
        .eq('user_id', userId);

      if (data && !error && data.length > 0) {
        data.forEach((row: any) => {
          const badge = SOGA_BADGES.find((b) => b.id === row.badge_id);
          defaultProgressMap.set(row.badge_id, {
            badgeId: row.badge_id,
            currentProgress: badge ? badge.maxProgress : 1,
            unlocked: true,
            unlockedAt: row.unlocked_at,
            isPinned: Boolean(row.is_pinned),
          });
        });
      }
    } catch {
      // Fallback to local storage if offline or table not ready
    }

    // 2. Read local cache / calculate from local stats
    try {
      const raw = localStorage.getItem(`${LOCAL_BADGES_KEY}_${userId}`);
      if (raw) {
        const localList: StoredBadgeRecord[] = JSON.parse(raw);
        localList.forEach((rec) => {
          defaultProgressMap.set(rec.badge_id, {
            badgeId: rec.badge_id,
            currentProgress: rec.progress,
            unlocked: rec.unlocked,
            unlockedAt: rec.unlocked_at,
            isPinned: rec.is_pinned,
          });
        });
      }
    } catch {
      // Ignore
    }

    // 3. Compute real-time progress from reading history, bookmarks, and comments
    const history = sogaStorage.getReadingProgress();
    const chaptersReadCount = history.filter((p) => p.completed || p.percentage >= 90).length;
    const libraryItems = sogaStorage.getLibrary();
    const ratings = sogaStorage.getRatings(undefined, userId);

    // Map progress dynamically
    this.updateProgressIfExists(defaultProgressMap, 'primeira_pagina', chaptersReadCount, 1);
    this.updateProgressIfExists(defaultProgressMap, 'centenario', chaptersReadCount, 100);
    this.updateProgressIfExists(defaultProgressMap, 'mestre_paginas', chaptersReadCount, 1000);
    this.updateProgressIfExists(defaultProgressMap, 'lenda_viva', chaptersReadCount, 10000);
    this.updateProgressIfExists(defaultProgressMap, 'guardiao_acervo', libraryItems.length, 10);
    this.updateProgressIfExists(defaultProgressMap, 'critico_reino', ratings.length, 20);

    return SOGA_BADGES.map((badge) => ({
      badge,
      progress: defaultProgressMap.get(badge.id)!,
    }));
  }

  private static updateProgressIfExists(
    map: Map<string, UserBadgeProgress>,
    id: string,
    value: number,
    max: number
  ) {
    const existing = map.get(id);
    if (existing && !existing.unlocked) {
      const current = Math.min(value, max);
      existing.currentProgress = current;
      if (current >= max) {
        existing.unlocked = true;
        existing.unlockedAt = new Date().toISOString();
      }
    }
  }

  /**
   * Returns pinned badges for profile display (up to 3)
   */
  static async getPinnedBadges(userId?: string): Promise<Badge[]> {
    if (!userId) return [];
    const all = await this.getUserBadges(userId);
    const pinned = all
      .filter((item) => item.progress.unlocked && item.progress.isPinned)
      .map((item) => item.badge);

    // If none pinned yet, return up to 3 most recently unlocked badges
    if (pinned.length === 0) {
      return all
        .filter((item) => item.progress.unlocked)
        .slice(0, 3)
        .map((item) => item.badge);
    }

    return pinned.slice(0, 3);
  }

  /**
   * Sets pinned badges (maximum 3)
   */
  static async setPinnedBadges(userId: string, badgeIds: string[]): Promise<boolean> {
    const targetIds = badgeIds.slice(0, 3);

    // Update in Supabase
    try {
      // 1. Unpin all
      await supabase
        .from('user_badges')
        .update({ is_pinned: false })
        .eq('user_id', userId);

      // 2. Pin selected
      for (const id of targetIds) {
        await supabase
          .from('user_badges')
          .update({ is_pinned: true })
          .eq('user_id', userId)
          .eq('badge_id', id);
      }
    } catch {
      // Fallback
    }

    // Save in local storage
    try {
      const raw = localStorage.getItem(`${LOCAL_BADGES_KEY}_${userId}`);
      if (raw) {
        const localList: StoredBadgeRecord[] = JSON.parse(raw);
        localList.forEach((rec) => {
          rec.is_pinned = targetIds.includes(rec.badge_id);
        });
        localStorage.setItem(`${LOCAL_BADGES_KEY}_${userId}`, JSON.stringify(localList));
      }
    } catch {
      // Ignore
    }

    return true;
  }

  /**
   * Checks conditions and unlocks achievements
   */
  static async checkAndUnlock(
    userId: string, 
    action: 'CHAPTER_READ' | 'COMMENT_POSTED' | 'RATING_GIVEN' | 'LIBRARY_SAVED' | 'REFERRAL_DONE',
    payload?: any
  ): Promise<Badge[]> {
    if (!userId) return [];

    const newlyUnlocked: Badge[] = [];
    const all = await this.getUserBadges(userId);
    const progressMap = new Map(all.map((item) => [item.badge.id, item.progress]));

    const markUnlocked = async (badgeId: string) => {
      const badge = SOGA_BADGES.find((b) => b.id === badgeId);
      const prog = progressMap.get(badgeId);
      if (badge && prog && !prog.unlocked) {
        prog.unlocked = true;
        prog.currentProgress = badge.maxProgress;
        prog.unlockedAt = new Date().toISOString();
        newlyUnlocked.push(badge);

        // Persist to Supabase
        try {
          await supabase.from('user_badges').upsert({
            user_id: userId,
            badge_id: badgeId,
            unlocked_at: new Date().toISOString(),
            is_pinned: false,
          }, { onConflict: 'user_id,badge_id' });
        } catch {
          // Ignore
        }
      }
    };

    if (action === 'CHAPTER_READ') {
      const history = sogaStorage.getReadingProgress();
      const readCount = history.filter((p) => p.completed || p.percentage >= 90).length;

      if (readCount >= 1) await markUnlocked('primeira_pagina');
      if (readCount >= 100) await markUnlocked('centenario');
      if (readCount >= 1000) await markUnlocked('mestre_paginas');
      if (readCount >= 10000) await markUnlocked('lenda_viva');

      // Check night owl (between 01:00 and 05:00)
      const currentHour = new Date().getHours();
      if (currentHour >= 1 && currentHour < 5) {
        const nightProgress = (progressMap.get('coruja_madrugada')?.currentProgress || 0) + 1;
        if (nightProgress >= 5) {
          await markUnlocked('coruja_madrugada');
        } else {
          const prog = progressMap.get('coruja_madrugada');
          if (prog) prog.currentProgress = nightProgress;
        }
      }
    } else if (action === 'COMMENT_POSTED') {
      await markUnlocked('primeira_voz');
    } else if (action === 'RATING_GIVEN') {
      const ratings = sogaStorage.getRatings(undefined, userId);
      if (ratings.length >= 20) {
        await markUnlocked('critico_reino');
      }
    } else if (action === 'LIBRARY_SAVED') {
      const library = sogaStorage.getLibrary();
      if (library.length >= 10) {
        await markUnlocked('guardiao_acervo');
      }

      // Check midnight secret badge (00:00)
      const now = new Date();
      if (now.getHours() === 0 && now.getMinutes() === 0) {
        await markUnlocked('secreta_meia_noite');
      }
    } else if (action === 'REFERRAL_DONE') {
      await markUnlocked('embaixador_soga');
    }

    return newlyUnlocked;
  }
}
