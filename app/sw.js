// Cachea la app para usarla sin conexión. Sube VERSION al cambiar archivos.
const VERSION = 'cogitator-v16';
const FILES = ['./', 'index.html', 'style.css', 'js/app.js', 'js/parser.js', 'js/translate.js', 'js/missions.js', 'js/stratagems.js', 'js/strat/astra-militarum.js', 'js/strat/aeldari.js', 'js/strat/leagues-of-votann.js', 'js/calc.js', 'js/sync.js', 'i18n/es.json', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Red primero (para recibir actualizaciones), caché si no hay conexión.
self.addEventListener('fetch', e => {
  // Solo los archivos de la app: las llamadas a Firebase van directas a la red
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
