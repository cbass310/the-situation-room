// Gridiron Mogul: Front Office & Owner RPG (v7.0.9) — Production Offline Service Worker
const CACHE_NAME = 'gridiron-mogul-shell-v7-0-9';
const CORE_SHELL_ASSETS = [
  '/manifest.json',
  '/icon.svg',
  '/assets/favicon-32x32.png',
  '/assets/apple-touch-icon-180x180.png',
  '/assets/pwa-icon-192x192.png',
  '/assets/pwa-icon-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_SHELL_ASSETS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('gridiron-mogul-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept cross-origin APIs, backend routes, or Vite dev-server module endpoints
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.endsWith('.ts') ||
    url.pathname.endsWith('.tsx') ||
    url.pathname.endsWith('.jsx') ||
    url.searchParams.has('t') ||
    url.searchParams.has('v') ||
    url.hostname.includes('supabase.co') ||
    url.hostname.includes('stripe.com')
  ) {
    return;
  }

  // Network-first for HTML navigations so fresh builds load immediately while preserving offline fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
          }
          return networkRes;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || caches.match('/')))
    );
    return;
  }

  // Dedicated cache-first strategy for /assets/*.webp executive scene illustrations & static media assets
  const isSceneWebpAsset = url.pathname.startsWith('/assets/') && url.pathname.endsWith('.webp');
  const isStaticMediaAsset =
    isSceneWebpAsset || /\.(png|jpe?g|webp|svg|ico|woff2?)$/i.test(url.pathname);
  if (isStaticMediaAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req)
          .then((networkRes) => {
            if (networkRes && networkRes.ok && networkRes.type === 'basic') {
              const copy = networkRes.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
            }
            return networkRes;
          })
          .catch(() => cached);
      })
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.ok && networkRes.type === 'basic') {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
        }
        return networkRes;
      })
      .catch(() => caches.match(req))
  );
});
