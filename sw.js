// Svingkast – lagrer spillet på telefonen så det virker uten nett.
// Bytt tallet under når du legger ut en ny versjon.
const VERSJON = 'svingkast-v1';
const FILER = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSJON).then(c => c.addAll(FILER)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSJON).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const egen = url.origin === self.location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!egen && !font) return;
  e.respondWith(
    caches.open(VERSJON).then(async cache => {
      const lagret = await cache.match(req, { ignoreSearch: egen });
      const nett = fetch(req).then(svar => {
        if (svar && (svar.ok || svar.type === 'opaque')) cache.put(req, svar.clone());
        return svar;
      }).catch(() => null);
      if (lagret) { e.waitUntil(nett); return lagret; }
      const svar = await nett;
      if (svar) return svar;
      if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
      return Response.error();
    })
  );
});
