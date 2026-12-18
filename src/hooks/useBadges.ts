import { useCallback, useEffect, useState } from 'react';
import { Badge, UserBadgeProgress } from '../data/badges';
import { BadgeEngine } from '../services/badgeEngine';

export function useBadges(userId?: string) {
  const [badges, setBadges] = useState<{ badge: Badge; progress: UserBadgeProgress }[]>([]);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    if (!userId) {
      setBadges([]);
      return;
    }
    setLoading(true);
    try {
      const list = await BadgeEngine.getUserBadges(userId);
      setBadges(list);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { badges, loading, reload };
}
