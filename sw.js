const CACHE = 'library-v7-r1';
const WIKI = 'library-wiki-v2';
const ASSETS = ['./', 'index.html', 'app.css', 'app.js', 'qrcode.js', 'manifest.webmanifest', 'icon.svg',
  'warm-cool-lava.css', 'ovi-style-badge.css', 'ovi-style-badge.js', 'about.js', 'shelves/index.json', 'shelves/romanians.json', 'ggi/ledger.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('library-') && k !== CACHE && k !== WIKI).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Wikipedia (any language): summaries and language links, fresh when online, the last copy when offline
  if (url.hostname.endsWith('.wikipedia.org') && (url.pathname.startsWith('/api/rest_v1/page/summary/') || url.pathname === '/w/api.php')) {
    e.respondWith(fetch(e.request).then(res => { const copy = res.clone(); caches.open(WIKI).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request)));
    return;
  }
  if (url.origin !== location.origin) return;
  // the app: always the newest from the network (no stale browser cache), the saved copy only when offline
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
    .catch(() => caches.match(e.request).then(hit => hit || caches.match('index.html'))));
});
