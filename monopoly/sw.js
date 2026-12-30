// Tapu Memuru: internet yokken de açılsın. ERP'nin önbelleğine dokunmaz.
// Sayfanın kendisi önce ağdan gelir; sürüm numaralı dosyalar hiç değişmediği için doğrudan önbellekten, anında açılır.
const CACHE = 'mono-v33';
const DOSYA = ['./', 'index.html', 'oyun.css?v=33', 'online.css?v=33', 'veri.js?v=33', 'mugla.js?v=33', 'piyon.js?v=33', 'zar3b.js?v=33', 'model3b.js?v=33', 'para3b.js?v=33', 'cark3b.js?v=33', 'tahta3b.js?v=33', 'sahne.js?v=33', 'motor.js?v=33', 'haber.js?v=33', 'kayit.js?v=33', 'baglanti.js?v=33', 'ekran.js?v=33', 'onay.js?v=33', 'elzar.js?v=33', 'online.js?v=33', 'manifest.json', 'ikon-192.png', 'font/gabarito-latin.woff2', 'font/gabarito-latin-ext.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(DOSYA.map(d => new Request(d, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mono-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const sakla = r => { if (r && r.status === 200) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; };
  if (u.search.startsWith('?v=') || /\.(woff2|png|webp)$/.test(u.pathname)) { e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(sakla))); return; }
  // Ağ yoksa yalnız sayfa isteğine sayfa döner; başka dosyanın yerine sayfa konmaz
  e.respondWith(fetch(e.request).then(sakla).catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
