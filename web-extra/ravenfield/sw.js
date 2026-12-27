// newest files when online, the last ones seen when not
const C = 'ravenfield';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(k => k.put(u.origin + u.pathname, c))); } return r; })
    .catch(() => caches.match(u.origin + u.pathname).then(r => r || Response.error())));
});
