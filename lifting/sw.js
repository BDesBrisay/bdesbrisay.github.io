// Network first so updates arrive, but only for a moment: a gym basement gets the saved copy.
const CACHE = 'plate-a-day';
const FILES = ['./', './index.html', './app.css', './app.js', './core.js', './parse.js', './ai.js', './health.js', './charts.js', './manifest.json', './icons/icon.svg', './icons/180.png', './icons/192.png', './icons/512.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const fresh = fetch(e.request, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(url.pathname, r.clone());
    return r;
  });
  const saved = async () => (await caches.open(CACHE)).match(url.pathname);
  e.respondWith((async () => {
    const slow = new Promise((ok) => { setTimeout(ok, 1500); });
    const first = await Promise.race([fresh.catch(() => null), slow]);
    return first || (await saved()) || fresh;
  })());
  e.waitUntil(fresh.catch(() => {}));
});
