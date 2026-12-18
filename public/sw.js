// YOMI Service Worker - Offline Resilience & Safe Shell Caching
const CACHE_NAME = 'yomi-shell-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/assets/brand/favicon/favicon.svg',
  '/assets/brand/icons/yomi-icon-192.png',
  '/assets/brand/icons/yomi-icon-512.png',
  '/assets/brand/hero/yomi-hero.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {});
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Never intercept Firebase Auth handlers, Firestore/Storage APIs, Google APIs, or local API endpoints
  if (
    url.pathname.startsWith('/__/auth') ||
    url.pathname.startsWith('/api/') ||
    url.origin.includes('googleapis.com') ||
    url.origin.includes('firebaseio.com') ||
    url.origin.includes('firebasestorage.app') ||
    url.origin.includes('identitytoolkit') ||
    url.origin.includes('securetoken') ||
    url.protocol.startsWith('chrome-extension')
  ) {
    return;
  }

  // Only cache same-origin static assets and HTML shell
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
