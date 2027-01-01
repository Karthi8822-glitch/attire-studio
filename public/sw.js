// Attire Studio Service Worker
// Caches ONLY public app shell assets. NEVER caches private authenticated API responses,
// Supabase signed storage URLs, or personal wardrobe imagery.

const CACHE_NAME = 'attire-studio-shell-v3';
const PUBLIC_SHELL = [
  '/',
  '/manifest.json',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/images/hero-editorial.jpg',
  '/images/flatlay-western.jpg',
  '/images/flatlay-indian.jpg',
  '/images/color-atelier.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PUBLIC_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache cross-origin, Supabase, API routes, or authenticated dynamic data
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    url.searchParams.has('token')
  ) {
    return;
  }

  // Static public images & icons: stale-while-revalidate
  if (
    url.pathname.startsWith('/images/') ||
    url.pathname === '/icon.svg' ||
    url.pathname === '/manifest.json'
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetched = fetch(req)
          .then((res) => {
            if (res.ok && res.headers.get('cache-control')?.includes('private') !== true) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, clone));
            }
            return res;
          })
          .catch(() => cached || Response.error());
        return cached || fetched;
      })
    );
    return;
  }

  // Navigation requests: network-first, fall back to cached public landing only
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('/'))
    );
  }
});
