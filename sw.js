// Offline Service Worker v2 for Jazz Trumpet Sight-Reading Trainer (native multi-file ES modules).
// Uses relative paths so it works under GitHub Pages project subpaths (/<repo>/).

const CACHE_NAME = 'jazz-trumpet-sr-v3';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './src/styles/app.css',
  './src/modules/theory.js',
  './src/modules/patterns.js',
  './src/modules/grading.js',
  './src/modules/staffSvg.js',
  './src/modules/audio.js',
  './src/modules/storage.js',
  './src/modules/app.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const reqUrl = new URL(request.url);
  if (reqUrl.origin !== self.location.origin) return;

  const isNavigation =
    request.mode === 'navigate' ||
    /(?:^|\/)index\.html$/i.test(reqUrl.pathname) ||
    reqUrl.pathname.endsWith('/');

  const isCodeOrStyle = /\.(?:js|mjs|css|html)$/i.test(reqUrl.pathname);

  if (isNavigation || isCodeOrStyle) {
    // Network-first with Cache fallback so code/UI updates propagate immediately when online.
    event.respondWith(
      fetch(request)
        .then((networkResp) => {
          if (networkResp && networkResp.ok) {
            const copy = networkResp.clone();
            const cacheKey = isNavigation && reqUrl.pathname.endsWith('/') ? './index.html' : request;
            caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
          }
          return networkResp;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            if (isNavigation) {
              return caches.match('./index.html').then((idx) => idx || caches.match('./'));
            }
            return undefined;
          }),
        ),
    );
    return;
  }

  // Cache-first with Network fallback for static assets (icons, manifest)
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((networkResp) => {
        if (networkResp && networkResp.ok) {
          const copy = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkResp;
      });
    }),
  );
});
