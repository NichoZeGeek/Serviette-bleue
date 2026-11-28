// Service worker : l'app fonctionne hors connexion.
// Stratégie « réseau d'abord » : on voit toujours la dernière version déployée,
// et le cache prend le relais sans réseau.
const CACHE = 'serviette-bleue-v1';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'data/seed.json',
  'js/app.js', 'js/store.js', 'js/views.js', 'js/forms.js', 'js/components.js', 'js/utils.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && (new URL(e.request.url).origin === location.origin || e.request.url.includes('fonts.g'))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
