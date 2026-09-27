/**
 * SÖGA High-Performance Image Cache Strategy using IndexedDB
 * 
 * Caches manga & comic series cover posters in browser's IndexedDB storage
 * to eliminate re-downloads and visual flicker when switching between Home,
 * Explore, Library, and Series Detail views.
 */

const DB_NAME = 'soga_image_cache_v1';
const STORE_NAME = 'posters';
const DB_VERSION = 1;
const CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// In-memory object URL lookup to prevent creating multiple object URLs for the same asset
const objectUrlMemoryMap = new Map<string, string>();
const inFlightPromises = new Map<string, Promise<string>>();

/**
 * Initializes and returns the IndexedDB database instance
 */
function openCacheDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported in this environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'url' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error || new Error('Failed to open image cache database'));
    };
  });
}

/**
 * Retrieves a cached image blob as an ObjectURL from IndexedDB.
 */
export async function getCachedImageUrl(originalUrl: string): Promise<string | null> {
  if (!originalUrl || originalUrl.startsWith('data:')) {
    return originalUrl;
  }

  // Check in-memory map first
  if (objectUrlMemoryMap.has(originalUrl)) {
    return objectUrlMemoryMap.get(originalUrl)!;
  }

  try {
    const db = await openCacheDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(originalUrl);

      request.onsuccess = () => {
        const record = request.result;
        if (record && record.blob) {
          // Check expiration
          const now = Date.now();
          if (now - (record.timestamp || 0) < CACHE_MAX_AGE_MS) {
            const objectUrl = URL.createObjectURL(record.blob);
            objectUrlMemoryMap.set(originalUrl, objectUrl);
            resolve(objectUrl);
            return;
          }
        }
        resolve(null);
      };

      request.onerror = () => {
        resolve(null);
      };
    });
  } catch (err) {
    console.warn('[ImageCache] Could not read from IndexedDB:', err);
    return null;
  }
}

/**
 * Downloads and caches an image into IndexedDB, returning the ready-to-use ObjectURL.
 */
export async function cacheAndGetImageUrl(originalUrl: string): Promise<string> {
  if (!originalUrl || originalUrl.startsWith('data:')) {
    return originalUrl;
  }

  // In-memory hit
  if (objectUrlMemoryMap.has(originalUrl)) {
    return objectUrlMemoryMap.get(originalUrl)!;
  }

  // Already checking/downloading
  if (inFlightPromises.has(originalUrl)) {
    return inFlightPromises.get(originalUrl)!;
  }

  const promise = (async () => {
    // 1. Try reading from IndexedDB
    const existing = await getCachedImageUrl(originalUrl);
    if (existing) {
      return existing;
    }

    // 2. Fetch the image as blob
    try {
      const response = await fetch(originalUrl, {
        mode: 'cors',
        credentials: 'omit',
        cache: 'force-cache'
      });

      if (!response.ok) {
        return originalUrl; // Fallback to original URL
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      objectUrlMemoryMap.set(originalUrl, objectUrl);

      // 3. Store in IndexedDB
      try {
        const db = await openCacheDB();
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        store.put({
          url: originalUrl,
          blob,
          mimeType: blob.type || 'image/jpeg',
          timestamp: Date.now()
        });
      } catch (dbErr) {
        console.warn('[ImageCache] Failed to write blob to IndexedDB:', dbErr);
      }

      return objectUrl;
    } catch (fetchErr) {
      // If CORS or offline, fallback to standard URL
      return originalUrl;
    }
  })();

  inFlightPromises.set(originalUrl, promise);

  try {
    const result = await promise;
    return result;
  } finally {
    inFlightPromises.delete(originalUrl);
  }
}

/**
 * Proactively preloads and warms the IndexedDB cache for a list of poster URLs
 */
export function preloadPosters(urls: (string | undefined | null)[]): void {
  if (typeof window === 'undefined') return;

  const validUrls = Array.from(new Set(urls.filter((u): u is string => Boolean(u && !u.startsWith('data:')))));

  // Run in idle callback or background setTimeout so it never blocks UI rendering
  const scheduleTask = window.requestIdleCallback || ((cb: () => void) => setTimeout(cb, 100));

  scheduleTask(() => {
    validUrls.forEach((url) => {
      cacheAndGetImageUrl(url).catch(() => {});
    });
  });
}
