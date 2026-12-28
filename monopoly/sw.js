// Tapu Memuru: internet yokken de açılsın. Önce ağ, olmazsa önbellek. ERP'nin önbelleğine dokunmaz.
const CACHE = 'mono-v7';
const DOSYA = ['./', 'index.html', 'oyun.css?v=7', 'veri.js?v=7', 'piyon.js?v=7', 'motor.js?v=7', 'kayit.js?v=7', 'baglanti.js?v=7', 'ekran.js?v=7', 'manifest.json', 'ikon-192.png', ...[0, 1, 2, 3, 4, 5, 6, 7].map(n => `piyon/${n}.webp`), 'font/gabarito-latin.woff2', 'font/gabarito-latin-ext.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(DOSYA.map(d => new Request(d, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mono-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r && r.status === 200) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('./'))));
});
