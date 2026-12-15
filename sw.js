/* Service worker: permite abrir la app sin internet.
   - La página se pide primero a internet (así llegan las actualizaciones)
     y, si no hay señal, se usa la copia guardada.
   - Íconos y manifest se sirven de la copia guardada.
   Si cambias íconos o el manifest, sube el número de CACHE. */
const CACHE = 'tickets-v1';
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARCHIVOS); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(paginaRedPrimero(req));
  } else {
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (r) {
        return r || fetch(req);
      })
    );
  }
});

async function paginaRedPrimero(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, 4000); })
    ]);
    if (res.ok) cache.put('./index.html', res.clone());
    return res;
  } catch (err) {
    return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
  }
}
