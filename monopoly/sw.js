// Tapu Memuru: internet yokken de açılsın. Önce ağ, olmazsa önbellek. ERP'nin önbelleğine dokunmaz.
const CACHE = 'mono-v1';
const DOSYA = ['./', 'index.html', 'oyun.css?v=1', 'veri.js?v=1', 'motor.js?v=1', 'kayit.js?v=1', 'ekran.js?v=1', 'manifest.json', 'ikon-192.png', 'font/gabarito-latin.woff2', 'font/gabarito-latin-ext.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(DOSYA.map(d => new Request(d, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mono-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r && r.status === 200) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('./'))));
});
