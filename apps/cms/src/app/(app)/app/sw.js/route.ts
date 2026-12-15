/**
 * Service worker for the app (scope /app/). Keeps the app's own screens and code available offline,
 * so it opens instantly and survives a bad connection. Content (/api) always comes fresh from the
 * server and is never cached; unsaved edits are kept by the editor on the device itself.
 */
const VERSION = 'cms-app-v1'

const sw = `
const CACHE = '${VERSION}';
const SHELL = ['/app', '/app/pages', '/app/photos', '/app/account', '/app/login'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // build files never change for a given name: cache first
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
        return res;
      })),
    );
    return;
  }

  // app screens: always try the network first, fall back to the last copy when offline
  if (req.mode === 'navigate' && url.pathname.startsWith('/app')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put(url.pathname, res.clone()));
          return res;
        })
        .catch(() => caches.match(url.pathname).then((hit) => hit || caches.match('/app'))),
    );
  }
});
`

export function GET() {
  return new Response(sw, {
    headers: {
      'content-type': 'text/javascript; charset=utf-8',
      'cache-control': 'no-cache',
      'service-worker-allowed': '/app/',
    },
  })
}
