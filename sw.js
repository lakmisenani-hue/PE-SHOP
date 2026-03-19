// ============================================================
//  Polonnaruwa Express — Service Worker v1.0
//  Offline support + Cache management
// ============================================================
const CACHE_NAME = 'pe-shop-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  'https://fonts.googleapis.com/css2?family=Noto+Sans+Sinhala:wght@400;600;700&family=Nunito:wght@400;700;800;900&display=swap'
];

// INSTALL — cache all assets
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[SW] Caching app shell');
      return cache.addAll(ASSETS.filter(u => !u.startsWith('http')));
    }).then(() => self.skipWaiting())
  );
});

// ACTIVATE — clean old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// FETCH — cache first, network fallback
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('notify.lk')) return; // Don't cache API calls

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(resp => {
        if (!resp || resp.status !== 200 || resp.type !== 'basic') return resp;
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        return resp;
      }).catch(() => {
        // Offline fallback
        if (e.request.destination === 'document') {
          return caches.match('/index.html');
        }
      });
    })
  );
});

// BACKGROUND SYNC — notify when back online
self.addEventListener('sync', e => {
  if (e.tag === 'sync-orders') {
    console.log('[SW] Background sync: orders');
  }
});

// PUSH NOTIFICATIONS (future use)
self.addEventListener('push', e => {
  const data = e.data ? e.data.json() : { title: 'නව ඇණවුමක්!', body: 'Polonnaruwa Express' };
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-72x72.png',
      vibrate: [200, 100, 200],
      tag: 'pe-order',
      renotify: true,
      actions: [
        { action: 'accept', title: '✓ භාරගන්න' },
        { action: 'view',   title: '👁 බලන්න' }
      ]
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.openWindow('/'));
});
