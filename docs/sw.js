/* Hors connexion : le site du club reste consultable sans réseau (après une 1re visite en https).
   Changer CACHE à chaque mise à jour du site pour que les téléphones prennent la nouvelle version. */
const CACHE = 'lhvc-site-v3.4-1';
const FILES = ['./', 'index.html', 'base.css', 'site.css', 'app.js', 'manifest.webmanifest',
  'data/regles.js', 'data/geo.js', 'data/scoring.js', 'data/fiches.js', 'data/exposants.js', 'data/monde.js', 'data/savoirs.js',
  'vendor/jsQR.js', 'img/logo.jpg', 'img/favicon.png', 'img/icon-192.png', 'img/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
/* Réseau d'abord (pour avoir la dernière version), cache si pas de réseau */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
