/**
 * SÖGA Offline Storage Engine using IndexedDB
 * 
 * Replaces localStorage for offline comic chapters to eliminate the 5MB browser quota limit.
 * IndexedDB provides gigabytes of persistent storage for high-resolution 1440px WebP pages.
 */

import { OfflineChapter, PageItem } from '../types';

const DB_NAME = 'soga_offline_db_v1';
const STORE_NAME = 'offline_chapters';
const DB_VERSION = 1;

let dbInstance: IDBDatabase | null = null;
const inMemoryChaptersCache = new Map<string, OfflineChapter>();
let isInitialized = false;

function openOfflineDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB não suportado neste navegador'));
      return;
    }

    if (dbInstance) {
      resolve(dbInstance);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('series_id', 'series_id', { unique: false });
        store.createIndex('downloaded_at', 'downloaded_at', { unique: false });
      }
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      resolve(dbInstance);
    };

    request.onerror = () => {
      reject(request.error || new Error('Falha ao abrir banco de dados offline IndexedDB'));
    };
  });
}

export class OfflineStorageService {
  /**
   * Initializes the IndexedDB cache and syncs in-memory references
   */
  public static async init(): Promise<void> {
    if (isInitialized || typeof window === 'undefined') return;
    try {
      const chapters = await this.getAllFromDB();
      chapters.forEach((chap) => {
        inMemoryChaptersCache.set(chap.id, chap);
      });
      isInitialized = true;
    } catch (err) {
      console.warn('[OfflineStorage] Inicialização em modo de contingência:', err);
    }
  }

  /**
   * Retrieves all chapters stored in IndexedDB
   */
  private static async getAllFromDB(): Promise<OfflineChapter[]> {
    try {
      const db = await openOfflineDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  }

  /**
   * Saves a chapter into IndexedDB (supports high-res pages & blobs)
   */
  public static async saveChapter(chapter: OfflineChapter): Promise<void> {
    inMemoryChaptersCache.set(chapter.id, chapter);
    try {
      const db = await openOfflineDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(chapter);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.warn('[OfflineStorage] Falha ao persistir no IndexedDB:', err);
    }
  }

  /**
   * Retrieves an offline chapter by ID (with full pages)
   */
  public static async getChapter(chapterId: string): Promise<OfflineChapter | null> {
    if (inMemoryChaptersCache.has(chapterId)) {
      return inMemoryChaptersCache.get(chapterId)!;
    }
    try {
      const db = await openOfflineDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(chapterId);
        req.onsuccess = () => {
          if (req.result) {
            inMemoryChaptersCache.set(chapterId, req.result);
            resolve(req.result);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  /**
   * Fast synchronous lookup from memory cache
   */
  public static getChapterSync(chapterId: string): OfflineChapter | undefined {
    return inMemoryChaptersCache.get(chapterId);
  }

  /**
   * Gets all offline chapters synchronously (from in-memory cache)
   */
  public static getAllSync(): OfflineChapter[] {
    return Array.from(inMemoryChaptersCache.values());
  }

  /**
   * Deletes a chapter from IndexedDB
   */
  public static async deleteChapter(chapterId: string): Promise<void> {
    inMemoryChaptersCache.delete(chapterId);
    try {
      const db = await openOfflineDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(chapterId);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.warn('[OfflineStorage] Falha ao excluir do IndexedDB:', err);
    }
  }

  /**
   * Deletes all chapters for a specific series
   */
  public static async deleteSeries(seriesId: string): Promise<void> {
    const chaptersToDelete = Array.from(inMemoryChaptersCache.values()).filter(
      (c) => c.series_id === seriesId
    );
    for (const chap of chaptersToDelete) {
      await this.deleteChapter(chap.id);
    }
  }

  /**
   * Clears the entire offline storage
   */
  public static async clearAll(): Promise<void> {
    inMemoryChaptersCache.clear();
    try {
      const db = await openOfflineDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.clear();
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.warn('[OfflineStorage] Falha ao limpar IndexedDB:', err);
    }
  }

  /**
   * Returns storage statistics calculated from IndexedDB
   */
  public static getStats() {
    const chapters = Array.from(inMemoryChaptersCache.values());
    const usedBytes = chapters.reduce((acc, c) => acc + (c.size_in_bytes || 0), 0);
    const quotaBytes = 2048 * 1024 * 1024; // 2.0 GB quota allocation
    const percentage = Math.min(100, Math.round((usedBytes / quotaBytes) * 1000) / 10);
    const seriesSet = new Set(chapters.map((c) => c.series_id));
    const formattedUsed = `${(usedBytes / (1024 * 1024)).toFixed(1)} MB`;

    return {
      usedBytes,
      quotaBytes,
      percentage,
      formattedUsed,
      usedFormatted: formattedUsed,
      formattedQuota: '2.0 GB',
      totalChapters: chapters.length,
      totalSeries: seriesSet.size,
    };
  }
}
