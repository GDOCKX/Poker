// Keeps a copy of the game on the device. With internet you always get the newest files; without it, the last copy.
const CACHE = 'holdem', FILES = ['./', 'offline.js', 'three.min.js', 'engine.js', 'club.js', 'looks.js', 'career.js', 'lines.js', 'sound.js', 'scene.js', 'game.js',
  'style-classic.jpg', 'style-voxel.jpg', 'style-noir.jpg', 'style-sea.jpg', 'style-print.jpg',
  'rokkitt-latin-500-normal.woff2', 'rokkitt-latin-700-normal.woff2', 'figtree-latin-500-normal.woff2', 'figtree-latin-700-normal.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' }))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, url = new URL(q.url); if (q.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const key = q.mode === 'navigate' ? './' : q;
  const fresh = fetch(q.url, { cache: 'no-cache' }).then(async r => { if (r.ok) { const copy = r.clone(); await (await caches.open(CACHE)).put(key, copy); } return r; });
  e.waitUntil(fresh.catch(() => { }));
  e.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(key, { ignoreSearch: true }); if (!saved) return fresh;
    return Promise.race([fresh.then(r => r.ok ? r : saved, () => saved), new Promise(d => setTimeout(() => d(saved), 3000))]); // a weak connection does not keep you waiting
  })());
});
