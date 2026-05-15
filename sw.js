const CACHE_NAME = 'uw-tracker-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './app.js',
  './manifest.json',
  // Add icon paths if you have them:
  // './icons/icon-192x192.png',
  // './icons/icon-512x512.png',
];

// Install event – cache all essential files
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('Caching essential assets');
      return cache.addAll(ASSETS_TO_CACHE);
    }).catch(err => console.warn('Cache install failed:', err))
  );
  // Activate immediately
  self.skipWaiting();
});

// Activate event – clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch strategy: Network first, fallback to cache (stale-while-revalidate style)
self.addEventListener('fetch', event => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      // Return cached version immediately, but update cache in background
      const fetchPromise = fetch(event.request).then(networkResponse => {
        // Update cache with fresh response
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
        }
        return networkResponse;
      }).catch(() => cachedResponse); // If network fails, use cached

      return cachedResponse || fetchPromise;
    })
  );
});