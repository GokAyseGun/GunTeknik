// Tapu Memuru: internet yokken de açılsın. ERP'nin önbelleğine dokunmaz.
// Sayfanın kendisi önce ağdan gelir; sürüm numaralı dosyalar hiç değişmediği için doğrudan önbellekten, anında açılır.
const CACHE = 'mono-v38';
const DOSYA = ['./', 'index.html', 'oyun.css?v=38', 'online.css?v=38', 'tombala.css?v=38', 'veri.js?v=38', 'mugla.js?v=38', 'piyon.js?v=38', 'zar3b.js?v=38', 'model3b.js?v=38', 'para3b.js?v=38', 'cark3b.js?v=38', 'tahta3b.js?v=38', 'sahne.js?v=38', 'motor.js?v=38', 'haber.js?v=38', 'kayit.js?v=38', 'baglanti.js?v=38', 'ekran.js?v=38', 'onay.js?v=38', 'elzar.js?v=38', 'torba3b.js?v=38', 'tombala.js?v=38', 'online.js?v=38', 'manifest.json', 'ikon-192.png', 'font/gabarito-latin.woff2', 'font/gabarito-latin-ext.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(DOSYA.map(d => new Request(d, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mono-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const sakla = r => { if (r && r.status === 200) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; };
  if (u.search.startsWith('?v=') || /\.(woff2|png|webp)$/.test(u.pathname)) { e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(sakla))); return; }
  // Ağ yoksa yalnız sayfa isteğine sayfa döner; başka dosyanın yerine sayfa konmaz
  e.respondWith(fetch(e.request).then(sakla).catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
