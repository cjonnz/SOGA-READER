import { supabase } from '../lib/supabase';
import { sogaStorage } from './storage';
import { Series, Chapter, Comment } from '../types';

export interface SupabaseRatingRecord {
  id: string;
  user_id: string;
  comic_id: string;
  score: number;
  created_at: string;
}

/**
 * Service for full bidirectional real-time synchronization between
 * SÖGA Comics and Supabase (connected with the external editorial system).
 */
export interface OfflineOutboxItem {
  id: string;
  type: 'READING_PROGRESS' | 'RATING' | 'LIBRARY_TOGGLE';
  payload: any;
  created_at: string;
}

const OUTBOX_STORAGE_KEY = 'soga_offline_outbox';

export class SupabaseSyncService {
  private static realtimeChannel: any = null;
  private static isSubscribed = false;
  private static watchersInitialized = false;

  /**
   * Initializes listeners for network online and document visibility
   * to automatically reconnect Realtime and flush offline actions.
   */
  public static initConnectionWatchers(userId?: string) {
    if (this.watchersInitialized || typeof window === 'undefined') return;
    this.watchersInitialized = true;

    window.addEventListener('online', () => {
      this.handleReconnect(userId);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.handleReconnect(userId);
      }
    });

    // Initial check
    if (navigator.onLine) {
      this.flushOutbox().catch(() => {});
    }
  }

  /**
   * Re-establishes Realtime connection and flushes any queued offline actions
   */
  public static async handleReconnect(userId?: string): Promise<void> {
    if (this.realtimeChannel) {
      try {
        await supabase.removeChannel(this.realtimeChannel);
      } catch {}
      this.realtimeChannel = null;
      this.isSubscribed = false;
    }

    this.initRealtime();
    await this.flushOutbox();
    await this.syncAll(userId);
  }

  /**
   * Adds an action to the local offline outbox queue
   */
  private static addToOutbox(type: OfflineOutboxItem['type'], payload: any) {
    try {
      const raw = localStorage.getItem(OUTBOX_STORAGE_KEY);
      const list: OfflineOutboxItem[] = raw ? JSON.parse(raw) : [];
      list.push({
        id: `outbox-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        type,
        payload,
        created_at: new Date().toISOString(),
      });
      localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(list));
    } catch {}
  }

  /**
   * Flushes and sends all queued offline actions to Supabase
   */
  public static async flushOutbox(): Promise<void> {
    if (typeof window === 'undefined' || !navigator.onLine) return;
    try {
      const raw = localStorage.getItem(OUTBOX_STORAGE_KEY);
      if (!raw) return;
      const list: OfflineOutboxItem[] = JSON.parse(raw);
      if (!Array.isArray(list) || list.length === 0) return;

      const remaining: OfflineOutboxItem[] = [];

      for (const item of list) {
        try {
          if (item.type === 'READING_PROGRESS') {
            await supabase.from('reading_history').upsert(
              {
                user_id: item.payload.userId,
                comic_id: item.payload.comicId,
                chapter_id: item.payload.chapterId,
                progress_percentage: item.payload.percentage,
                updated_at: item.payload.updated_at || new Date().toISOString(),
              },
              { onConflict: 'user_id,comic_id,chapter_id' }
            );
          } else if (item.type === 'RATING') {
            await supabase.from('ratings').upsert(
              {
                user_id: item.payload.userId,
                comic_id: item.payload.comicId,
                score: item.payload.score,
                created_at: item.payload.created_at || new Date().toISOString(),
              },
              { onConflict: 'user_id,comic_id' }
            );
          } else if (item.type === 'LIBRARY_TOGGLE') {
            if (item.payload.add) {
              await supabase.from('user_library').upsert(
                {
                  user_id: item.payload.userId,
                  comic_id: item.payload.comicId,
                  created_at: new Date().toISOString(),
                },
                { onConflict: 'user_id,comic_id' }
              );
            } else {
              await supabase
                .from('user_library')
                .delete()
                .eq('user_id', item.payload.userId)
                .eq('comic_id', item.payload.comicId);
            }
          }
        } catch {
          // If execution still fails, keep in queue
          remaining.push(item);
        }
      }

      localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(remaining));
    } catch {}
  }

  /**
   * Initializes full real-time listeners for all public tables.
   */
  public static initRealtime() {
    if (this.isSubscribed || typeof window === 'undefined') return;

    try {
      this.realtimeChannel = supabase
        .channel('soga-editorial-realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'series' },
          (payload) => {
            this.handleSeriesChange(payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'chapters' },
          (payload) => {
            this.handleChapterChange(payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'comments' },
          (payload) => {
            this.handleCommentChange(payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'ratings' },
          () => {
            this.syncRatings();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'user_library' },
          () => {
            sogaStorage.notify();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'suggestions' },
          () => {
            this.syncSuggestions();
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            this.isSubscribed = true;
          }
        });
    } catch (err) {
      console.warn('[Supabase Realtime] Subscription notice:', err);
    }
  }

  /**
   * Performs full synchronization of all catalog and editorial entities
   */
  public static async syncAll(userId?: string): Promise<void> {
    await Promise.allSettled([
      this.syncSeries(),
      this.syncChapters(),
      this.syncComments(),
      this.syncRatings(),
      this.syncSuggestions(),
      userId ? this.syncUserReadingHistory(userId) : Promise.resolve(),
      userId ? this.syncUserLibrary(userId) : Promise.resolve(),
    ]);

    sogaStorage.notify();
  }

  /**
   * Syncs series from Supabase
   */
  public static async syncSeries(): Promise<void> {
    try {
      const { data, error } = await supabase
        .from('series')
        .select('*')
        .order('updated_at', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        const normalized = data.map((item: any) => ({
          ...item,
          description: item.description || item.synopsis || '',
          synopsis: item.synopsis || item.description || '',
          reading_direction: item.reading_direction || (item.type === 'MANGA' ? 'RTL' : (item.type === 'MANHWA' || item.type === 'WEBTOON' ? 'VERTICAL' : 'LTR')),
          reader_mode: item.reader_mode || (item.type === 'MANHWA' || item.type === 'WEBTOON' ? 'WEBTOON' : 'PAGE'),
          genres: Array.isArray(item.genres) ? item.genres : (typeof item.genres === 'string' ? item.genres.split(',') : ['Ação']),
          score: item.rating_avg || item.score || 5.0,
          rating_avg: item.rating_avg || item.score || 5.0,
        }));
        localStorage.setItem('soga_db_series', JSON.stringify(normalized));
        localStorage.setItem('soga_series_v2', JSON.stringify(normalized));
        sogaStorage.notify();
      }
    } catch {
      // Offline fallback
    }
  }

  /**
   * Syncs chapters from Supabase
   */
  public static async syncChapters(): Promise<void> {
    try {
      const { data, error } = await supabase
        .from('chapters')
        .select('*')
        .order('number', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        const normalized = data.map((item: any) => {
          let pages = [];
          if (Array.isArray(item.pages)) {
            pages = item.pages.map((p: any, idx: number) => ({
              id: p.id || `p-${item.id}-${idx + 1}`,
              chapter_id: item.id,
              page_number: p.page_number || idx + 1,
              image_url: p.image_url || (typeof p === 'string' ? p : ''),
              width: p.width || 1440,
              height: p.height || 2048,
              format: p.format || 'webp',
              file_size: p.file_size || 0,
              created_at: p.created_at || item.created_at || new Date().toISOString()
            }));
          }
          return {
            ...item,
            number: Number(item.number) || 1,
            title: item.title || `Capítulo ${item.number}`,
            page_count: pages.length || item.page_count || 0,
            pages,
          };
        });
        localStorage.setItem('soga_db_chapters', JSON.stringify(normalized));
        localStorage.setItem('soga_chapters_v2', JSON.stringify(normalized));
        sogaStorage.notify();
      }
    } catch {
      // Offline fallback
    }
  }

  /**
   * Syncs comments from Supabase
   */
  public static async syncComments(comicId?: string): Promise<void> {
    try {
      let query = supabase
        .from('comments')
        .select('*, profiles(username, full_name, avatar_url)')
        .order('created_at', { ascending: false });

      if (comicId) {
        query = query.eq('comic_id', comicId);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        // Merge comments into local storage
        const current = sogaStorage.getComments();
        const map = new Map<string, Comment>(current.map((c) => [c.id, c]));
        data.forEach((row: any) => {
          map.set(row.id, {
            id: row.id,
            series_id: row.comic_id,
            chapter_id: row.chapter_id || undefined,
            user_id: row.user_id,
            user_name: row.profiles?.full_name || row.profiles?.username || 'Leitor SÖGA',
            user_avatar: row.profiles?.avatar_url || '',
            text: row.content || row.text || '',
            is_spoiler: false,
            is_official: false,
            likes_count: row.likes_count || 0,
            moderation_status: 'APPROVED',
            created_at: row.created_at,
            updated_at: row.created_at,
          });
        });
        localStorage.setItem('soga_comments_v2', JSON.stringify(Array.from(map.values())));
        sogaStorage.notify();
      }
    } catch {
      // Safe fallback
    }
  }

  /**
   * Syncs ratings from Supabase
   */
  public static async syncRatings(): Promise<void> {
    try {
      const { data, error } = await supabase.from('ratings').select('*');
      if (!error && Array.isArray(data)) {
        localStorage.setItem('soga_ratings_v2', JSON.stringify(data));
        sogaStorage.notify();
      }
    } catch {}
  }

  /**
   * Syncs suggestions from Supabase
   */
  public static async syncSuggestions(): Promise<void> {
    try {
      const { data, error } = await supabase.from('suggestions').select('*');
      if (!error && Array.isArray(data)) {
        localStorage.setItem('soga_suggestions_v2', JSON.stringify(data));
        sogaStorage.notify();
      }
    } catch {}
  }

  /**
   * Syncs user reading history from Supabase
   */
  public static async syncUserReadingHistory(userId: string): Promise<void> {
    if (!userId) return;
    try {
      const { data, error } = await supabase
        .from('reading_history')
        .select('*')
        .eq('user_id', userId);

      if (!error && Array.isArray(data)) {
        data.forEach((row: any) => {
          sogaStorage.saveReadingProgress({
            series_id: row.comic_id,
            chapter_id: row.chapter_id,
            page: 1,
            totalPages: 1,
          });
        });
      }
    } catch {}
  }

  /**
   * Saves reading progress to Supabase reading_history table
   */
  public static async saveReadingProgress(
    userId: string,
    comicId: string,
    chapterId: string,
    percentage: number
  ): Promise<void> {
    if (!userId) return;
    const cleanPercentage = Math.min(100, Math.max(0, Math.round(percentage)));
    try {
      const { error } = await supabase.from('reading_history').upsert(
        {
          user_id: userId,
          comic_id: comicId,
          chapter_id: chapterId,
          progress_percentage: cleanPercentage,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,comic_id,chapter_id' }
      );
      if (error) {
        this.addToOutbox('READING_PROGRESS', { userId, comicId, chapterId, percentage: cleanPercentage });
      }
    } catch {
      this.addToOutbox('READING_PROGRESS', { userId, comicId, chapterId, percentage: cleanPercentage });
    }
  }

  /**
   * Syncs user library (bookmarks)
   */
  public static async syncUserLibrary(userId: string): Promise<void> {
    if (!userId) return;
    try {
      const { data, error } = await supabase
        .from('user_library')
        .select('*')
        .eq('user_id', userId);

      if (!error && Array.isArray(data)) {
        data.forEach((row: any) => {
          sogaStorage.setLibraryItem(row.comic_id, 'READING', true);
        });
      }
    } catch {}
  }

  /**
   * Toggles library item in Supabase
   */
  public static async toggleLibrary(userId: string, comicId: string, add: boolean): Promise<void> {
    if (!userId) return;
    try {
      if (add) {
        const { error } = await supabase.from('user_library').upsert(
          { user_id: userId, comic_id: comicId, created_at: new Date().toISOString() },
          { onConflict: 'user_id,comic_id' }
        );
        if (error) {
          this.addToOutbox('LIBRARY_TOGGLE', { userId, comicId, add: true });
        }
      } else {
        const { error } = await supabase
          .from('user_library')
          .delete()
          .eq('user_id', userId)
          .eq('comic_id', comicId);
        if (error) {
          this.addToOutbox('LIBRARY_TOGGLE', { userId, comicId, add: false });
        }
      }
    } catch {
      this.addToOutbox('LIBRARY_TOGGLE', { userId, comicId, add });
    }
  }

  /**
   * Posts comment to Supabase
   */
  public static async postComment(
    userId: string,
    comicId: string,
    chapterId: string | null,
    content: string
  ): Promise<any> {
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          user_id: userId,
          comic_id: comicId,
          chapter_id: chapterId,
          content,
          likes_count: 0,
        })
        .select()
        .single();

      if (!error && data) {
        await this.syncComments(comicId);
        return data;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Posts rating to Supabase
   */
  public static async postRating(userId: string, comicId: string, score: number): Promise<boolean> {
    try {
      const { error } = await supabase.from('ratings').upsert(
        {
          user_id: userId,
          comic_id: comicId,
          score,
          created_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,comic_id' }
      );
      if (error) {
        this.addToOutbox('RATING', { userId, comicId, score });
        return false;
      }
      return true;
    } catch {
      this.addToOutbox('RATING', { userId, comicId, score });
      return false;
    }
  }

  // --- Realtime handlers ---
  private static handleSeriesChange(payload: any) {
    const seriesList = sogaStorage.getSeries();
    if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
      const item = payload.new;
      const normalizedItem = {
        ...item,
        description: item.description || item.synopsis || '',
        synopsis: item.synopsis || item.description || '',
        reading_direction: item.reading_direction || (item.type === 'MANGA' ? 'RTL' : (item.type === 'MANHWA' || item.type === 'WEBTOON' ? 'VERTICAL' : 'LTR')),
        reader_mode: item.reader_mode || (item.type === 'MANHWA' || item.type === 'WEBTOON' ? 'WEBTOON' : 'PAGE'),
        genres: Array.isArray(item.genres) ? item.genres : (typeof item.genres === 'string' ? item.genres.split(',') : ['Ação']),
        score: item.rating_avg || item.score || 5.0,
        rating_avg: item.rating_avg || item.score || 5.0,
      };

      const idx = seriesList.findIndex((s) => s.id === item.id);
      if (idx >= 0) seriesList[idx] = { ...seriesList[idx], ...normalizedItem };
      else seriesList.unshift(normalizedItem);
    } else if (payload.eventType === 'DELETE') {
      const filtered = seriesList.filter((s) => s.id !== payload.old.id);
      localStorage.setItem('soga_db_series', JSON.stringify(filtered));
      localStorage.setItem('soga_series_v2', JSON.stringify(filtered));
      sogaStorage.notify();
      return;
    }
    localStorage.setItem('soga_db_series', JSON.stringify(seriesList));
    localStorage.setItem('soga_series_v2', JSON.stringify(seriesList));
    sogaStorage.notify();
  }

  private static handleChapterChange(payload: any) {
    const chapters = sogaStorage.getChapters();
    if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
      const item = payload.new;
      let pages = [];
      if (Array.isArray(item.pages)) {
        pages = item.pages.map((p: any, idx: number) => ({
          id: p.id || `p-${item.id}-${idx + 1}`,
          chapter_id: item.id,
          page_number: p.page_number || idx + 1,
          image_url: p.image_url || (typeof p === 'string' ? p : ''),
          width: p.width || 1440,
          height: p.height || 2048,
          format: p.format || 'webp',
          file_size: p.file_size || 0,
          created_at: p.created_at || item.created_at || new Date().toISOString()
        }));
      }
      const normalized = {
        ...item,
        number: Number(item.number) || 1,
        title: item.title || `Capítulo ${item.number}`,
        page_count: pages.length || item.page_count || 0,
        pages,
      };

      const idx = chapters.findIndex((c) => c.id === item.id);
      if (idx >= 0) chapters[idx] = { ...chapters[idx], ...normalized };
      else chapters.push(normalized);
    } else if (payload.eventType === 'DELETE') {
      const filtered = chapters.filter((c) => c.id !== payload.old.id);
      localStorage.setItem('soga_db_chapters', JSON.stringify(filtered));
      localStorage.setItem('soga_chapters_v2', JSON.stringify(filtered));
      sogaStorage.notify();
      return;
    }
    localStorage.setItem('soga_db_chapters', JSON.stringify(chapters));
    localStorage.setItem('soga_chapters_v2', JSON.stringify(chapters));
    sogaStorage.notify();
  }

  private static handleCommentChange(payload: any) {
    const comments = sogaStorage.getComments();
    if (payload.eventType === 'INSERT') {
      const exists = comments.some((c) => c.id === payload.new.id);
      if (!exists) comments.unshift(payload.new);
    } else if (payload.eventType === 'UPDATE') {
      const idx = comments.findIndex((c) => c.id === payload.new.id);
      if (idx >= 0) comments[idx] = { ...comments[idx], ...payload.new };
    } else if (payload.eventType === 'DELETE') {
      const filtered = comments.filter((c) => c.id !== payload.old.id);
      localStorage.setItem('soga_db_comments', JSON.stringify(filtered));
      localStorage.setItem('soga_comments_v2', JSON.stringify(filtered));
      sogaStorage.notify();
      return;
    }
    localStorage.setItem('soga_db_comments', JSON.stringify(comments));
    localStorage.setItem('soga_comments_v2', JSON.stringify(comments));
    sogaStorage.notify();
  }
}
