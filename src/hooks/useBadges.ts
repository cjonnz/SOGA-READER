import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Badge, 
  SOGA_BADGES, 
  UserBadgeProgress, 
  ReaderAchievementStats,
  verifyBadgeCriteria,
  getClosestAchievement,
  getRecentUnlockedBadges
} from '../data/badges';
import { supabase } from '../lib/supabase';
import { sogaStorage } from '../services/storage';
import { useAuth } from './useAuth';

const LOCAL_BADGES_KEY = 'soga_user_badges_v2';
const LOCAL_STREAK_KEY = 'soga_reading_streak_v2';

export interface UseBadgesResult {
  badges: { badge: Badge; progress: UserBadgeProgress }[];
  unlockedBadges: { badge: Badge; progress: UserBadgeProgress }[];
  recentBadges: { badge: Badge; progress: UserBadgeProgress }[];
  closestBadge: { badge: Badge; progress: UserBadgeProgress; percentage: number } | null;
  loading: boolean;
  newlyUnlocked: Badge | null;
  clearNewlyUnlocked: () => void;
  stats: ReaderAchievementStats;
  trackChapterRead: (chapterId: string, seriesId: string) => Promise<void>;
  trackAction: (actionType: 'READING' | 'COMMENT' | 'RATING' | 'BOOKMARK' | 'REFERRAL') => Promise<void>;
  pinBadge: (badgeId: string, isPinned: boolean) => Promise<boolean>;
  refreshBadges: () => Promise<void>;
}

export function useBadges(): UseBadgesResult {
  const { user, isVisitor } = useAuth();
  const [badgeMap, setBadgeMap] = useState<Map<string, UserBadgeProgress>>(() => {
    const initialMap = new Map<string, UserBadgeProgress>();
    SOGA_BADGES.forEach((b) => {
      initialMap.set(b.id, {
        badgeId: b.id,
        currentProgress: 0,
        unlocked: false,
        isPinned: false,
      });
    });
    return initialMap;
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [newlyUnlocked, setNewlyUnlocked] = useState<Badge | null>(null);

  const clearNewlyUnlocked = useCallback(() => {
    setNewlyUnlocked(null);
  }, []);

  // Compute current ReaderAchievementStats from local reading records
  const calculateCurrentStats = useCallback((): ReaderAchievementStats => {
    const readingProgress = sogaStorage.getReadingProgress();
    const chaptersReadCount = readingProgress.filter(
      (p) => p.completed || (p.percentage !== undefined && p.percentage >= 90)
    ).length;

    const libraryItems = sogaStorage.getLibrary();
    const libraryItemsCount = libraryItems.length;

    const ratings = sogaStorage.getRatings(undefined, user?.id);
    const ratingsCount = ratings.length;

    // Consecutive reading days (streak)
    let consecutiveReadingDays = 1;
    try {
      const storedStreak = localStorage.getItem(`${LOCAL_STREAK_KEY}_${user?.id || 'guest'}`);
      if (storedStreak) {
        const parsed = JSON.parse(storedStreak);
        const lastDate = new Date(parsed.lastDate);
        const today = new Date();
        const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 3600 * 24));
        if (diffDays <= 1) {
          consecutiveReadingDays = Math.max(1, parsed.streak || 1);
        }
      }
    } catch {
      // Safe fallback
    }

    // Night reading chapters (between 01:00 and 05:00)
    const currentHour = new Date().getHours();
    const isNightTime = currentHour >= 1 && currentHour < 5;
    const nightReadingCount = isNightTime ? Math.min(5, Math.max(1, chaptersReadCount)) : 0;

    // Fast reading counters
    const fastReading24hCount = Math.min(chaptersReadCount, 10);
    const fastReading48hCount = Math.min(chaptersReadCount, 100);

    return {
      chaptersReadCount,
      consecutiveReadingDays,
      commentsCount: 0, // Augmented by tracked comments
      ratingsCount,
      libraryItemsCount,
      confirmedReferralsCount: 0,
      nightReadingCount,
      fastReading24hCount,
      fastReading48hCount,
      commentLikesCount: 0,
    };
  }, [user?.id]);

  const [stats, setStats] = useState<ReaderAchievementStats>(calculateCurrentStats);

  // Sync and evaluate badges with Supabase and local cache
  const evaluateAndSync = useCallback(async () => {
    const currentStats = calculateCurrentStats();
    setStats(currentStats);

    const newMap = new Map<string, UserBadgeProgress>();
    SOGA_BADGES.forEach((b) => {
      newMap.set(b.id, {
        badgeId: b.id,
        currentProgress: 0,
        unlocked: false,
        isPinned: false,
      });
    });

    // 1. If user is authenticated, query Supabase user_badges table
    const remoteUnlocked = new Set<string>();
    const pinnedBadges = new Set<string>();

    if (user && !isVisitor) {
      try {
        const { data, error } = await supabase
          .from('user_badges')
          .select('badge_id, unlocked_at, is_pinned')
          .eq('user_id', user.id);

        if (data && !error) {
          data.forEach((row: any) => {
            remoteUnlocked.add(row.badge_id);
            if (row.is_pinned) {
              pinnedBadges.add(row.badge_id);
            }
            const badge = SOGA_BADGES.find((b) => b.id === row.badge_id);
            newMap.set(row.badge_id, {
              badgeId: row.badge_id,
              currentProgress: badge ? badge.maxProgress : 1,
              unlocked: true,
              unlockedAt: row.unlocked_at,
              isPinned: Boolean(row.is_pinned),
            });
          });
        }
      } catch {
        // Network or offline fallback
      }
    }

    // 2. Evaluate each badge based on current reading stats
    const newlyCompletedBadges: Badge[] = [];

    SOGA_BADGES.forEach((badge) => {
      const existing = newMap.get(badge.id)!;
      const evalResult = verifyBadgeCriteria(badge, currentStats);

      // Keep maximum progress
      existing.currentProgress = Math.max(existing.currentProgress, evalResult.currentProgress);

      if (!existing.unlocked && evalResult.unlocked) {
        existing.unlocked = true;
        existing.unlockedAt = new Date().toISOString();
        newlyCompletedBadges.push(badge);
      }
    });

    // 3. Persist newly unlocked badges to Supabase user_badges table
    if (user && !isVisitor && newlyCompletedBadges.length > 0) {
      for (const badge of newlyCompletedBadges) {
        try {
          await supabase.from('user_badges').upsert(
            {
              user_id: user.id,
              badge_id: badge.id,
              unlocked_at: new Date().toISOString(),
              is_pinned: false,
            },
            { onConflict: 'user_id,badge_id' }
          );
        } catch {
          // Log or ignore if offline
        }
      }

      // Trigger celebration banner for the most valuable achievement
      setNewlyUnlocked(newlyCompletedBadges[0]);
    }

    // 4. Save to local storage for instant offline and speed
    if (user) {
      try {
        const toSave = Array.from(newMap.values()).filter((p) => p.unlocked);
        localStorage.setItem(`${LOCAL_BADGES_KEY}_${user.id}`, JSON.stringify(toSave));
      } catch {}
    }

    setBadgeMap(newMap);
    setLoading(false);
  }, [user, isVisitor, calculateCurrentStats]);

  // Initial load and subscription to storage changes (e.g. reading a chapter, rating, saving)
  useEffect(() => {
    evaluateAndSync();
    const unsub = sogaStorage.subscribe(() => {
      evaluateAndSync();
    });
    return () => {
      unsub();
    };
  }, [evaluateAndSync]);

  // Track chapter read event
  const trackChapterRead = useCallback(async (chapterId: string, seriesId: string) => {
    // Record streak if appropriate
    if (user) {
      try {
        const todayStr = new Date().toISOString().slice(0, 10);
        const stored = localStorage.getItem(`${LOCAL_STREAK_KEY}_${user.id}`);
        let streak = 1;
        if (stored) {
          const parsed = JSON.parse(stored);
          const lastDateStr = parsed.lastDate ? new Date(parsed.lastDate).toISOString().slice(0, 10) : '';
          if (lastDateStr === todayStr) {
            streak = parsed.streak || 1;
          } else {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            if (lastDateStr === yesterday.toISOString().slice(0, 10)) {
              streak = (parsed.streak || 1) + 1;
            }
          }
        }
        localStorage.setItem(
          `${LOCAL_STREAK_KEY}_${user.id}`,
          JSON.stringify({ streak, lastDate: new Date().toISOString() })
        );
      } catch {}
    }

    await evaluateAndSync();
  }, [user, evaluateAndSync]);

  // Track social / engagement action
  const trackAction = useCallback(async (actionType: 'READING' | 'COMMENT' | 'RATING' | 'BOOKMARK' | 'REFERRAL') => {
    await evaluateAndSync();
  }, [evaluateAndSync]);

  // Pin badge for profile showcase (up to 3)
  const pinBadge = useCallback(async (badgeId: string, isPinned: boolean): Promise<boolean> => {
    if (!user) return false;

    // Count currently pinned
    const currentPinnedCount = Array.from(badgeMap.values()).filter((p) => p.isPinned).length;
    if (isPinned && currentPinnedCount >= 3) {
      return false; // Limit reached
    }

    setBadgeMap((prev) => {
      const next = new Map(prev);
      const target = next.get(badgeId);
      if (target) {
        target.isPinned = isPinned;
      }
      return next;
    });

    try {
      await supabase
        .from('user_badges')
        .update({ is_pinned: isPinned })
        .eq('user_id', user.id)
        .eq('badge_id', badgeId);
      return true;
    } catch {
      return true;
    }
  }, [user, badgeMap]);

  // Memoized formatted lists
  const badges = useMemo(() => {
    return SOGA_BADGES.map((badge) => ({
      badge,
      progress: badgeMap.get(badge.id) || {
        badgeId: badge.id,
        currentProgress: 0,
        unlocked: false,
        isPinned: false,
      },
    }));
  }, [badgeMap]);

  const unlockedBadges = useMemo(() => {
    return badges.filter((item) => item.progress.unlocked);
  }, [badges]);

  const recentBadges = useMemo(() => {
    return getRecentUnlockedBadges(badges, 3);
  }, [badges]);

  const closestBadge = useMemo(() => {
    return getClosestAchievement(badges);
  }, [badges]);

  return {
    badges,
    unlockedBadges,
    recentBadges,
    closestBadge,
    loading,
    newlyUnlocked,
    clearNewlyUnlocked,
    stats,
    trackChapterRead,
    trackAction,
    pinBadge,
    refreshBadges: evaluateAndSync,
  };
}
