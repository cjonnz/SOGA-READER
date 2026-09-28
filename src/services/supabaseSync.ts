import { supabase } from '../lib/supabase';
import { sogaStorage } from './storage';
import { Series, Chapter, Comment, Rating, ReadingProgress } from '../types';

/**
 * Service for full bidirectional real-time synchronization between
 * SÖGA Comics and Supabase (connected with the external editorial system).
 */
export class SupabaseSyncService {
  private static realtimeChannel: any = null;
  private static isSubscribed = false;

  /**
   * Initializes full real-time listeners for all public tables.
   * When the external system inserts or modifies a series, chapter, or comment,
   * this reader app receives and renders the changes in real-time.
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
            console.log('[Supabase Realtime] Series updated:', payload.eventType);
            this.handleSeriesChange(payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'chapters' },
          (payload) => {
            console.log('[Supabase Realtime] Chapter updated:', payload.eventType);
            this.handleChapterChange(payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'comments' },
          (payload) => {
            console.log('[Supabase Realtime] Comment updated:', payload.eventType);
            this.handleCommentChange(payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'ratings' },
          (payload) => {
            console.log('[Supabase Realtime] Rating updated:', payload.eventType);
            this.syncRatings();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'user_library' },
          (payload) => {
            console.log('[Supabase Realtime] Library updated:', payload.eventType);
            sogaStorage.notify();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'suggestions' },
          (payload) => {
            console.log('[Supabase Realtime] Suggestion updated:', payload.eventType);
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
        localStorage.setItem('soga_series_v2', JSON.stringify(data));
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
        localStorage.setItem('soga_chapters_v2', JSON.stringify(data));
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
        const map = new Map(current.map((c) => [c.id, c]));
        data.forEach((row: any) => {
          map.set(row.id, {
            id: row.id,
            series_id: row.comic_id,
            chapter_id: row.chapter_id || undefined,
            user_id: row.user_id,
            user_name: row.profiles?.full_name || row.profiles?.username || 'Leitor SÖGA',
            user_avatar: row.profiles?.avatar_url || '',
            content: row.content,
            likes_count: row.likes_count || 0,
            dislikes_count: 0,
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
    try {
      await supabase.from('reading_history').upsert(
        {
          user_id: userId,
          comic_id: comicId,
          chapter_id: chapterId,
          progress_percentage: Math.min(100, Math.max(0, Math.round(percentage))),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,comic_id,chapter_id' }
      );
    } catch {
      // Offline fallback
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
          sogaStorage.addToLibrary(row.comic_id);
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
        await supabase.from('user_library').upsert(
          { user_id: userId, comic_id: comicId, created_at: new Date().toISOString() },
          { onConflict: 'user_id,comic_id' }
        );
      } else {
        await supabase
          .from('user_library')
          .delete()
          .eq('user_id', userId)
          .eq('comic_id', comicId);
      }
    } catch {}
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
      return !error;
    } catch {
      return false;
    }
  }

  // --- Realtime handlers ---
  private static handleSeriesChange(payload: any) {
    const seriesList = sogaStorage.getSeries();
    if (payload.eventType === 'INSERT') {
      const exists = seriesList.some((s) => s.id === payload.new.id);
      if (!exists) seriesList.unshift(payload.new);
    } else if (payload.eventType === 'UPDATE') {
      const idx = seriesList.findIndex((s) => s.id === payload.new.id);
      if (idx >= 0) seriesList[idx] = { ...seriesList[idx], ...payload.new };
      else seriesList.unshift(payload.new);
    } else if (payload.eventType === 'DELETE') {
      const filtered = seriesList.filter((s) => s.id !== payload.old.id);
      localStorage.setItem('soga_series_v2', JSON.stringify(filtered));
      sogaStorage.notify();
      return;
    }
    localStorage.setItem('soga_series_v2', JSON.stringify(seriesList));
    sogaStorage.notify();
  }

  private static handleChapterChange(payload: any) {
    const chapters = sogaStorage.getChapters();
    if (payload.eventType === 'INSERT') {
      const exists = chapters.some((c) => c.id === payload.new.id);
      if (!exists) chapters.push(payload.new);
    } else if (payload.eventType === 'UPDATE') {
      const idx = chapters.findIndex((c) => c.id === payload.new.id);
      if (idx >= 0) chapters[idx] = { ...chapters[idx], ...payload.new };
      else chapters.push(payload.new);
    } else if (payload.eventType === 'DELETE') {
      const filtered = chapters.filter((c) => c.id !== payload.old.id);
      localStorage.setItem('soga_chapters_v2', JSON.stringify(filtered));
      sogaStorage.notify();
      return;
    }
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
      localStorage.setItem('soga_comments_v2', JSON.stringify(filtered));
      sogaStorage.notify();
      return;
    }
    localStorage.setItem('soga_comments_v2', JSON.stringify(comments));
    sogaStorage.notify();
  }
}
