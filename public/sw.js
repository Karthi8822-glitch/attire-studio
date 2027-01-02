// WAREROOM Service Worker v2
// Caches ONLY public app shell and branding assets. NEVER caches private authenticated
// API responses, Supabase signed storage URLs, or personal wardrobe imagery.

const CACHE_NAME = 'wareroom-shell-v2';
const PUBLIC_SHELL = [
  '/',
  '/manifest.json',
  '/branding/logo.svg',
  '/branding/wordmark.svg',
  '/branding/logo-full.svg',
  '/branding/logo-light.svg',
  '/branding/logo-dark.svg',
  '/branding/app-icon.svg',
  '/branding/app-icon-light.svg',
  '/branding/favicon.svg',
  '/branding/apple-touch-icon-180x180.png',
  '/branding/icon-192x192.png',
  '/branding/icon-512x512.png',
  '/branding/maskable-icon-192x192.png',
  '/branding/maskable-icon-512x512.png',
  '/branding/og-image-1200x630.png',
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
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && (k.startsWith('attire-studio-') || k.startsWith('wareroom-')))
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    url.searchParams.has('token')
  ) {
    return;
  }

  if (url.pathname === '/manifest.json') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  if (
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/branding/') ||
    url.pathname === '/favicon.ico' ||
    url.pathname === '/apple-touch-icon.png'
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

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => {
        const cachedHome = await caches.match('/');
        if (cachedHome) return cachedHome;
        return new Response(
          '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WAREROOM — Offline</title><style>body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;background:#F8F5EF;color:#252A24;font-family:-apple-system,BlinkMacSystemFont,sans-serif;text-align:center;padding:24px}h1{font-weight:500;margin:16px 0 8px}p{color:#666C61;font-size:14px;max-width:340px;margin:0 auto}</style></head><body><div><img src="/branding/logo.svg" alt="WAREROOM" width="84" height="48"><h1>You are offline</h1><p>WAREROOM needs a connection to sync your wardrobe and reach WareRoom AI. Reconnect and refresh to continue.</p></div></body></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      })
    );
  }
});

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = {
    title: 'WAREROOM Daily Edit',
    body: 'Your daily outfit suggestion is ready.',
    href: '/notifications',
  };
  try {
    const parsed = event.data.json();
    payload = {
      title: String(parsed.title || payload.title).slice(0, 80),
      body: String(parsed.body || payload.body).slice(0, 180),
      href: typeof parsed.href === 'string' && parsed.href.startsWith('/') ? parsed.href : '/notifications',
    };
  } catch {
    // keep safe defaults
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/branding/icon-192x192.png',
      badge: '/branding/icon-192x192.png',
      data: { href: payload.href },
      tag: 'wareroom-daily-outfit',
      renotify: false,
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.href) || '/notifications';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(target).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
    })
  );
});
