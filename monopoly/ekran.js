// Ekranlar. Oyunun durumu S; her hamleden önce kopyası H'ye konur (geri al).
(function () {
  'use strict';
  const { KARE, KART, GRUP, OZELLIK, HABER, RENK, KEFALET } = VERI, M = MOTOR, tl = M.tl, K = KAYIT;
  const $ = s => document.querySelector(s), uyg = $('#uyg'), panel = $('#panel'), mesaj = $('#mesaj');
  const kacis = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const az = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const bekle = ms => new Promise(r => setTimeout(r, ms));

  let S = null, Z = null, H = [], P = null, AR = null, donuyor = false;
  // Görev: 'kasa' oyunu yönetir, 'zar' masanın ortasında durup kasaya bağlı zar atar
  // zarli: kasa zarı da kendi ekranında atar (tek telefon). Değilse zar ayrı telefondadır, kasa üstteki bardan izler
  let gorev = null, zarli = true, donme = false;
  const ayar = Object.assign({ ses: true, adlar: [], para: 1500 }, K.oku('mono_ayar', {}));
  // Sıradaki koltukların piyonları (isim satırı sırasıyla), hepsi farklı
  if (!Array.isArray(ayar.piyon) || ayar.piyon.length !== 6 || new Set(ayar.piyon).size !== 6 || !ayar.piyon.every(n => PIYON[n])) ayar.piyon = [0, 1, 2, 3, 4, 5];
  if (!(Number.isInteger(ayar.kasaci) && ayar.kasaci >= 0 && ayar.kasaci < 6)) ayar.kasaci = null; // kasayı tutan kişinin isim satırı
  ayar.kural = Object.assign({}, M.KURAL0, ayar.kural);
  // Oyun başında açılıp kapanan ek kurallar: [anahtar, ad, etkisi, açıklama]. Etkiler oyun motoruyla oynatılan binlerce oyunda ölçüldü
  const KISA = 'kısaltır', UZUN = 'uzatır';
  const KURALLAR = [
    ['tapu', 'Başlangıçta tapu dağıtılır', KISA, 'Herkese karışık ikişer tapu düşer, parası baştan kasaya ödenir.'],
    ['otel3', '3 evden sonra otel', KISA, 'Otel için 4 yerine 3 ev yeter.'],
    ['sure', 'Süreli oyun', KISA, 'Süre dolunca o tur tamamlanır, en varlıklı oyuncu kazanır. Süre yalnız oynarken işler.'],
    ['hedef', 'Servet hedefi', KISA, 'Biri bu varlığa ulaşınca bir tur daha oynanır, en varlıklı oyuncu kazanır.'],
    ['ilkiflas', 'İlk iflasta oyun biter', KISA, 'Biri batınca oyun biter, kalanların en varlıklısı kazanır.'],
    ['piyon', 'Piyon Özellikleri', 'biraz uzatır', 'Her piyonun kendine göre bir artısı, bir eksisi olur. En az üç oyuncu gerekir.'],
    ['setsiz', 'Takım olmadan ev kurulur', 'çok kısaltır', 'Tek tapuya da ev ve otel yapılır. Kapalıysa renk takımının tamamı gerekir.'],
    ['otopark', 'Otoparkta biriken alınır', 'biraz kısaltır', 'Vergi ve cezalar otoparkta birikir, Ücretsiz Otopark’a gelen hepsini alır. Kapalıysa bu paralar kasaya gider.'],
    ['ciftmaas', 'Başlangıç’a tam basana çift maaş', 'biraz kısaltır', 'Tam Başlangıç karesinde duran ₺200 yerine ₺400 alır.'],
    ['cift1', 'Çift 1 ikramiyesi', 'biraz kısaltır', 'İki zar da 1 gelirse kasa ₺100 verir. Çift attığı için yine tekrar oynar.'],
    ['hizzar', 'Hız zarı', 'biraz uzatır', 'İlk turdan sonra arada bir, beklenmedik anda üçüncü zar gelir. Herkese her 4 sırasında bir kez düşer. 1, 2, 3 toplama eklenir. Otobüs: zarlardan biri ya da toplam kadar gidilir. Tapu: hamleden sonra sıradaki boş tapuya, hepsi satıldıysa kira ödenecek ilk yere geçilir. Dur: hareket yok, sıra geçer.'],
    ['yardim', 'Sosyal devlet yardımı', 'biraz uzatır', 'Başlangıçtan geçen, o anda varlığı en az olan kişiyse maaşına ₺200 eklenir.'],
    ['cark', 'Çarkıfelek', 'biraz uzatır', 'Her 3 turda bir, sıra ilk başlayana gelince açılır. Çarktan çıkan kişi ₺0 ile ₺500 arası kazanır.'],
    ['zarf', 'Kapalı zarf açık artırma', 'biraz uzatır', 'Teklifler zar telefonunda sırayla gizlice yazılır, en yüksek yazan alır. Tapuyu almayan ya da alamayan katılamaz. İki kişi kalınca teklif en az liste fiyatının yarısı olur.'],
    ['hapiskira', 'Kodesteyken kira yok', UZUN, 'Kodesteki oyuncunun yerlerine gelen kira ödemez.'],
    ['esit', 'Yapılar aynı fiyata geri satılır', UZUN, 'Ev ve otel kasaya alış fiyatına satılır. Kapalıysa yarı fiyatına.'],
    ['haber', 'Şehir haberleri', UZUN, 'Yazdığın tur sayısında bir haber çıkar. Derbi, lodos, inşaat yasağı, deprem gibi 16 haber var, hangisinin geleceği belli olmaz. Etkisi bir sonraki habere kadar sürer.']
  ];
  globalThis.EKRAN = { KURALLAR, KISA };
  const acikSay = () => KURALLAR.filter(([k]) => ayar.kural[k]).length, acikYazi = () => acikSay() ? `${acikSay()} kural açık` : 'Hepsi kapalı';
  // Hız zarı üçüncü zardır: 1, 2, 3 toplama girer; 4 otobüs, 5 tapu, 6 dur
  const topla = z => z[0] + (z[1] || 0) + (z[2] < 4 ? z[2] : 0);
  const toplaY = z => z[2] === 6 ? '' : topla(z); // dur gelince gidilecek sayı yok
  // Hız zarının bu atışta ne yaptığı, tek cümle. D: atıştan sonraki durum
  function hizYazi(D) {
    const z = D && D.zar, h = D && D.hz || {}; if (z && h.gaz && z.length !== 3) return `Araba hakkını kullandı: ${topla(z) + 1} kare gidiyor.`; if (!z || z.length !== 3) return ''; const [a, b, n] = z, t = a + b;
    if (n === 6) return 'Dur: hareket yok, sıra geçiyor.'; if (h.kodes) return 'Üst üste üçüncü çift, kodese gidiyor. Hız zarı sayılmadı.';
    if (n < 4) return `Hız zarı ${n}: toplama eklendi${h.gaz ? ', araba 1 kare ekledi' : ''}, ${topla(z) + (h.gaz ? 1 : 0)} kare gidiyor.`;
    if (n === 4) return h.oto ? `Otobüs: ${h.oto} kare gitmeyi seçti.` : `Otobüs: ${a === b ? '' : `${Math.min(a, b)}, `}${Math.max(a, b)} ya da ${t} kare gidebilir, kendi seçer.`;
    if (h.olmaz) return 'Tapu: kodese girdiği için boş tapuya geçemedi.'; if (h.yok) return 'Tapu: gidecek yer kalmadı.';
    if (h.git !== undefined) return h.bos ? `Tapu: sıradaki boş tapuya geçti, ${KARE[h.git].ad}.` : `Tapu: boş tapu kalmadı, kira ödeyeceği ilk yere geçti, ${KARE[h.git].ad}.`;
    return `Tapu: ${t} kare gider, orada işi bitince ${KARE.some((k, i) => k.fiyat && !D.m[i]) ? 'sıradaki boş tapuya' : 'kira ödeyeceği ilk yere'} geçer.`;
  }
  // ── Piyon özellikleri: L = [[ad, piyon, renk]]. kisa: kısa yazılar
  const ozH = (g, kisa) => `<p class="arti">${kisa ? g.ka : g.a}</p><p class="eksi">${kisa ? g.ke : g.e}</p>`;
  const ozListe = (L, kisa) => L.map(([a, n, r]) => `<section class="ozK">${a === null ? piyonResim(n) : pulCiz(n, r, 1)}<div><h3>${a === null ? '' : `${kacis(a)}, `}${PIYON[n].ad}</h3>${ozH(OZELLIK[n], kisa)}</div></section>`).join('');
  const ozHepsi = () => ozListe(PIYON.map((_, n) => [null, n, 0]));
  // Sırası gelenin adının altındaki hatırlatma: [artısı, eksisi]
  function ozSira(i) {
    if (!M.kr(S).piyon) return null; const o = S.o[i], g = OZELLIK[piyonu(o, i)];
    return [o.gazK ? `Hakkını kullandı, ${o.gazK > 1 ? 'Başlangıç’tan geçince' : 'Başlangıç’tan iki kez geçince'} yenilenir` : g.ka, g.ke];
  }
  const ozSatir = q => Array.isArray(q) ? `<div class="ozY"><p class="arti">${yaziAl(q[0], 80)}</p><p class="eksi">${yaziAl(q[1], 80)}</p></div>` : '';
  const hizNot = y => y ? `<p class="hzNot">${kacis(String(y).slice(0, 140))}</p>` : '';
  // Üstte ince şerit: kalan süre, son tur ve etkisi süren haberler
  const yerler_ = L => L.map(p => KARE[p].ad).join(', ').replace(/, ([^,]*)$/, ' ve $1');
  const haberDol = (h, y) => y.replace('{yer}', h.grup ? yerler_(M.grupKare(h.grup)) : h.poz !== undefined ? KARE[h.poz].ad : '').replace('{kim}', h.kim !== undefined ? S.o[h.kim].ad : '');
  function seritler() {
    const L = []; if (!S || S.asama === 'bitti' || turda()) return L;
    if (S.sure) { const k = M.kalanSure(S); L.push(k > 0 ? `Kalan süre ${Math.ceil(k / 60000)} dk` : 'Süre doldu, bu tur son'); }
    if (S.sonTur) L.push(S.tur >= S.sonTur ? 'Son tur' : 'Hedefe ulaşıldı, sonraki tur son');
    if (S.haber && S.asama !== 'haber') for (const h of S.haber.ak) if (HABER[h.k].s) L.push(haberDol(h, HABER[h.k].s));
    return L;
  }
  const seritHtml = L => L && L.length ? `<ul class="hSerit">${L.slice(0, 4).map(x => `<li>${kacis(String(x).slice(0, 90))}</li>`).join('')}</ul>` : '';
  const kaydet = () => K.yaz('mono_oyun', S ? { S, H: H.slice(-12) } : null);
  const ayarKaydet = () => K.yaz('mono_ayar', ayar);

  const ye = ad => kacis(M.ye(ad));
  const piyonu = (o, i) => PIYON[o.piyon] ? o.piyon : i % PIYON.length;
  const pulCiz = (n, r, kucuk) => `<span class="pul${kucuk ? ' kucuk' : ''}" style="--r:${RENK[r]}" aria-hidden="true">${piyonResim(n)}</span>`;
  const pul = (i, kucuk) => pulCiz(piyonu(S.o[i], i), S.o[i].renk, kucuk);
  // Büyük isim: ekrana sığacak en büyük boyda, üstünde piyonuyla
  const isim = (ad, n) => `<div class="isim" style="--n:${Math.max(4, ad.length)}">${PIYON[n] ? piyonResim(n) : ''}<h1>${kacis(ad)}</h1></div>`;
  const ad = i => kacis(S.o[i].ad);
  const renk = poz => KARE[poz].grup ? GRUP[KARE[poz].grup].renk : '#fff';

  const IK = {
    geri: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 3.5 9.5 8 14"/><path d="M4 9.5h10a6 6 0 0 1 0 12h-4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    zar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 15h.01M12 12h.01" stroke-width="3"/></svg>',
    yenile: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.300 6.300"/><path d="M20 4.500V11h-6.500"/></svg>',
    kasa: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="17" height="14.500" rx="2.500"/><circle cx="12" cy="11.200" r="3.300"/><path d="M12 7.900v1.700M12 12.800v1.700M8.700 11.200h1.700M13.600 11.200h1.700M7 18.500V21M17 18.500V21"/></svg>',
    kapat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>'
  };
  const NOKTA = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const mini = (n, c) => ZAR3.var && ZAR3.resim(n) ? `<img class="mini gercek ${c || ''}" src="${ZAR3.resim(n)}" alt="Zar ${n}" decoding="sync" draggable="false">` : `<svg class="mini ${c || ''}" viewBox="0 0 44 44" role="img" aria-label="Zar ${n}"><rect x="1.5" y="1.5" width="41" height="41" rx="10" fill="#fff" stroke="#1F2E63" stroke-width="3"/>${NOKTA[n].map(k => `<circle cx="${12 + ((k - 1) % 3) * 10}" cy="${12 + Math.floor((k - 1) / 3) * 10}" r="4" fill="#1F2E63"/>`).join('')}</svg>`;
  // Zarın atıldığı alan. Zarların kendisi ciz() sonrası alanKur() ile tuvale çizilir
  const miniH = (n, c) => { const y = n < 4 ? `Hız zarı ${n}` : n === 4 ? 'Hız zarı, otobüs' : n === 5 ? 'Hız zarı, tapu' : 'Hız zarı, dur', r = ZAR3.var && ZAR3.resim(n, 1); return r ? `<img class="mini gercek ${c || ''}" src="${r}" alt="${y}" decoding="sync" draggable="false">` : `<span class="mini miniH ${c || ''}">${n < 4 ? n : n === 4 ? 'Oto' : n === 5 ? 'Tapu' : 'Dur'}</span>`; };
  const miniler = (z, vt) => z.map((n, i) => (i === 2 ? miniH : mini)(n, vt ? 'vt' + (i + 1) : '')).join('');
  const bosZ = n => [6, 5, 2].slice(0, n);
  const alanHtml = (is, z, bit, yazi) => `<button class="alan" data-is="${is}" data-z="${z.join()}" data-n="${z.length}"${bit ? ' data-bit="1"' : ''} aria-label="Zar at"><span class="tuvalYeri"></span><span class="toplam" id="toplam"></span><span class="ipucu">${yazi}</span></button>`;

  function soyle(m) {
    if (!m) return; mesaj.textContent = m;
    if (mesaj.showPopover) { if (mesaj.matches(':popover-open')) mesaj.hidePopover(); mesaj.showPopover(); clearTimeout(soyle.t); soyle.t = setTimeout(() => mesaj.matches(':popover-open') && mesaj.hidePopover(), 2600); }
  }

  // ── Ses, ekranı açık tutma
  let ac = null;
  function tik(t, guc, f) {
    const n = Math.floor(ac.sampleRate * .035), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5);
    const s = ac.createBufferSource(), y = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; y.type = 'bandpass'; y.frequency.value = f; y.Q.value = 1.4; g.gain.value = guc;
    s.connect(y).connect(g).connect(ac.destination); s.start(ac.currentTime + t);
  }
  // vur: fizikten gelen [saniye, şiddet] çarpma anları; ses zarın masaya değdiği anda olur
  function sesZar(vur) {
    if (!ayar.ses) return;
    if (vur) { try { ac = ac || new AudioContext(); ac.resume(); for (let t = 0; t < .2; t += .035 + Math.random() * .02) tik(t, .35, 2600 + Math.random() * 900); vur.forEach(([t, g]) => { tik(t, .5 + g * 2.2, 420 + Math.random() * 160); tik(t + .004, .25 + g * .9, 1900 + Math.random() * 700); }); } catch (e) {} return; }
    try { ac = ac || new AudioContext(); ac.resume(); let t = 0; while (t < .82) { tik(t, 1.1 - t * .5, 1500 + Math.random() * 1600); t += .05 + t * .1 + Math.random() * .03; } tik(.95, 2.2, 620); tik(1.04, 2, 720); } catch (e) {}
  }
  // Metal piyonun tahtaya değişi
  function piyonSes(son) {
    if (!ayar.ses) return;
    try { ac = ac || new AudioContext(); ac.resume(); tik(0, son ? 1.5 : .8, 760 + Math.random() * 120); tik(.003, son ? .5 : .28, 3100 + Math.random() * 500); } catch (e) {}
  }
  function sesPara() {
    if (!ayar.ses) return;
    try { ac = ac || new AudioContext(); [1180, 1570].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .08; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .26); }); } catch (e) {}
  }
  let kilit = null;
  async function uyanik() { try { if ((Z || gorev === 'zar' || S && S.asama !== 'bitti') && navigator.wakeLock && document.visibilityState === 'visible' && (!kilit || kilit.released)) kilit = await navigator.wakeLock.request('screen'); } catch (e) {} }

  // ── Hamleyi uygula
  function yap(fn, ses) {
    M.zaman(S); const once = JSON.stringify(S), e = fn();
    if (e) { soyle(e); return false; }
    H.push(once); if (H.length > 40) H.shift();
    if (S.asama === 'bitti') bittiKaydet();
    kaydet(); if (ses) sesPara(); return true;
  }
  function bittiKaydet() {
    H = [];
    K.ekle({
      id: S.id, basladi: new Date(S.basla).toISOString(), bitti: new Date(S.bitis).toISOString(), hamle: S.hamle, kazanan: S.o[S.sonuc[0].i].ad, gitti: false,
      oyuncular: S.sonuc.map((r, n) => { const o = S.o[r.i]; return { ad: o.ad, sira: n + 1, servet: r.servet, para: o.para, tapu: M.mulkler(S, r.i).length, kiraAl: o.kiraAl, kiraVer: o.kiraVer, gecis: o.gecis, kodes: o.kodesSay, iflas: o.iflas }; })
    });
    K.gonder().catch(() => {});
  }
  // Her şey tek ekrana sığsın: taşan ekranın tamamı oranlı küçülür. Kasada düğmeler çok ufalmasın diye alt sınır var
  function sigdir() {
    const m = uyg.querySelector('main'); if (!m) return; m.style.setProperty('--z', 1);
    const tam = m.classList.contains('tam'); if (!tam && !m.classList.contains('hamle')) return;
    const tasar = () => tam ? m.scrollHeight > m.clientHeight + 1 : document.documentElement.scrollHeight > innerHeight + 1;
    m.classList.add('olc'); // zar tuvalinin gölge payı taşma sayılmasın
    for (let z = .97, en = tam ? .4 : .78; tasar() && z >= en; z -= .03) m.style.setProperty('--z', z.toFixed(2));
    m.classList.remove('olc');
  }
  function ciz() {
    const hardal = gorev !== 'kasa' || !S || S.asama === 'bitti' || zarli && S.asama !== 'hamle';
    document.body.classList.toggle('hardal', hardal);
    document.querySelector('meta[name=theme-color]').content = hardal ? '#E0AE2E' : '#E4EEF6';
    uyg.innerHTML = gorev === 'kasa' && donme ? donenBar() : gorev === 'zar' ? tEkran() : !gorev ? gorevEkrani() : Z ? zarKismi() : !S ? giris() : S.asama === 'bitti' ? sonuc() : S.asama === 'hamle' ? hamle() : S.asama === 'haber' ? haberEkrani() : S.asama === 'cark' ? zarli ? carkEkrani() : carkBekle() : zarli ? zarEkrani() : kasaBekle();
    if (gorev === 'kasa') { if (!Z && !S) masaCiz(); yayin(); }
    sigdir(); alanKur(); carkKur(); if (gorev === 'zar') dagitKur().catch(e => console.warn('dağıtım', e));
    if (P) panelCiz();
    kasaPenCiz(); uyanik(); haritaHazirla(); if (GZ) GZ.tazele();
  }

  // ── Giriş
  function giris() {
    const L = ayar.adlar;
    return `<main class="ekran giris"><h1>Tapu Memuru</h1><p>Zarı, kasayı ve tapuları telefon tutar. Tahta ve piyonlar masada kalır.</p>
      ${zarli ? '' : `<button class="zarBag" data-is="p-bag">${IK.zar}<span>Zar telefonunun kodu <b>${kodYaz(kod())}</b></span><i class="nokta"></i></button>`}
      <div class="masa" id="masa" aria-hidden="true"></div>
      <p class="not" style="margin-bottom:8px"><span id="pyNot">${pyNot()}</span> Kasayı tutacak kişinin yanındaki kasa simgesini seç.</p><ol class="isimler">${Array.from({ length: 6 }, (_, i) => `<li><button class="pySec" data-is="py-ac" data-v="${i}" aria-label="${i + 1}. oyuncunun piyonu">${pulCiz(ayar.piyon[i], i)}</button><input data-ad="${i}" value="${kacis(L[i] || '')}" maxlength="14" placeholder="${i ? 'Soldaki komşusu' : 'İlk oyuncu'}" aria-label="${i + 1}. oyuncunun adı" autocomplete="off" autocapitalize="words" enterkeyhint="next"><button class="kasaSec" data-is="ks-sec" data-v="${i}" aria-pressed="${ayar.kasaci === i}" ${ayar.kasaci !== null && ayar.kasaci !== i ? 'disabled' : ''} aria-label="${i + 1}. oyuncu kasayı tutsun">${IK.kasa}</button></li>`).join('')}</ol>
      <label class="ayar">Başlangıç parası <input class="alan1" id="para" inputmode="numeric" value="${ayar.para}" maxlength="5"></label>
      <button class="ekK" data-is="p-ek"><b>Ek Kurallar</b><span id="ekSay">${acikYazi()}</span></button>
      <button class="dugme" data-is="basla">Başlayanı zarla seç</button>
      ${zarli ? `<button class="dugme ikinci" style="margin-top:10px" data-is="z-basla">Kasasız zar</button>
      <p class="not" style="margin-top:8px">Kasasız zarda bu telefonla sadece sırayla zar atılır, para ve tapu tutulmaz.</p>` : ''}
      <button class="bag" data-is="p-gecmis">Geçmiş oyunlar</button><button class="bag" data-is="g-degis">Görevi değiştir</button></main>`;
  }
  const pyNot = () => ayar.kural.piyon && ayar.kural.piyonOto ? 'Piyonları oyun başlarken sistem dağıtacak.' : 'Piyonu değiştirmek için resmine dokun.';
  const girisAdlar = () => [...uyg.querySelectorAll('[data-ad]')].map(x => x.value.trim().replace(/\s+/g, ' '));
  function masaCiz() {
    const el = $('#masa'); if (!el) return;
    const L = girisAdlar().map((a, i) => [a, i]).filter(x => x[0]), n = L.length;
    el.innerHTML = `<div class="tabla">${n < 2 ? 'İsimleri oturma sırasıyla, saat yönünde yazın' : `${n} kişi, saat yönünde`}</div>` + L.map(([a, sat], s) => {
      const u = -Math.PI / 2 + s * 2 * Math.PI / n;
      return `<div class="koltuk" style="left:${50 + Math.cos(u) * 38}%;top:${50 + Math.sin(u) * 38}%">${pulCiz(ayar.piyon[sat], s)}<span>${kacis(a)}</span></div>`;
    }).join('');
  }
  function adlariAl() {
    const L = girisAdlar().filter(Boolean);
    if (L.length < 2) return soyle('En az iki isim yaz');
    if (new Set(L.map(x => x.toLocaleLowerCase('tr-TR'))).size < L.length) return soyle('Aynı isim iki kez yazılmış');
    // Piyonlar da isimlerle birlikte boş satırsız sıraya dizilir
    const dolu = girisAdlar().map((a, i) => a ? i : -1).filter(i => i >= 0);
    ayar.piyon = dolu.concat([0, 1, 2, 3, 4, 5].filter(i => !dolu.includes(i))).map(i => ayar.piyon[i]);
    ayar.kasaci = dolu.includes(ayar.kasaci) ? dolu.indexOf(ayar.kasaci) : null;
    ayar.adlar = L; return L;
  }
  function basla() {
    const L = adlariAl(), para = parseInt($('#para').value.replace(/\D/g, ''), 10);
    if (!L) return;
    if (!(para >= 100 && para <= 50000)) return soyle('Başlangıç parası 100 ile 50.000 arasında olsun');
    const kr = ayar.kural;
    if (kr.piyon && L.length < 3) return soyle('Piyon Özellikleri en az üç oyuncuyla oynanır. İsim ekle ya da kuralı kapat');
    if (kr.tapu && para < 800) return soyle('Tapu dağıtımı için başlangıç parası en az ₺800 olsun');
    if (kr.sure && !(kr.sureDk >= 10 && kr.sureDk <= 600)) return soyle('Oyun süresi 10 ile 600 dakika arasında olsun');
    if (kr.haber && !(kr.haberTur >= 1 && kr.haberTur <= 20)) return soyle('Haberler 1 ile 20 tur arasında bir çıksın');
    if (kr.hedef && !(kr.hedefTl >= para + 500)) return soyle(`Servet hedefi en az ${tl(para + 500)} olsun`);
    ayar.para = para; ayarKaydet();
    // Oto: sekiz piyon karılıp dağıtılır. Man: isim ekranında seçilenler
    const D = PIYON.map((_, n) => [crypto.getRandomValues(new Uint32Array(1))[0], n]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    S = M.yeni(L, para, [...crypto.getRandomValues(new Uint32Array(4))], crypto.randomUUID(), ayar.kasaci, ayar.kural, (kr.piyon && kr.piyonOto ? D : ayar.piyon).slice(0, L.length)); H = []; kaydet(); ciz(); scrollTo(0, 0);
  }

  // ── Zar kısmı: sadece sırayla zar. Z = {o: [{ad, renk}], sira, cift: üst üste çift sayısı, zar, bitti: bu kişinin atışı tamam}
  const zKaydet = () => K.yaz('mono_zar', Z);
  const zPul = o => pulCiz(piyonu(o, o.renk), o.renk, 1);
  function zarKismi() {
    const p = Z.o[Z.sira], tek = Z.o.length === 1;
    const durum = !Z.zar ? 'Zar atıyor' : Z.cift === 3 ? 'Üst üste üçüncü çift, kodese gidiyor' : Z.cift === 2 ? 'İkinci çift, zara tekrar dokun' : Z.cift === 1 ? 'Çift geldi, zara tekrar dokun' : 'Sıradaki için ekrana dokun';
    return `<main class="ekran tam zarK sik" data-is="z-at"><div class="ustcubuk"><button class="bag koyu" data-is="z-cik">Ana sayfa</button><button class="bag koyu" data-is="z-ses">Ses: ${ayar.ses ? 'açık' : 'kapalı'}</button></div>
      <header class="kimde" aria-live="polite">${isim(p.ad, piyonu(p, p.renk))}<p class="${Z.cift === 3 ? 'kodesUyari' : Z.cift ? 'ciftY' : ''}">${durum}</p></header>
      ${alanHtml('z-at', Z.zar || [6, 5], !!Z.zar, Z.zar ? '' : 'Zara dokun')}
      <ul class="kisiler" data-is="">${Z.o.map((o, i) => `<li class="${i === Z.sira ? 'simdi' : ''}">${zPul(o)}<span>${kacis(o.ad)}</span>${tek ? '' : `<button data-is="z-sil" data-v="${i}" aria-label="${kacis(o.ad)} oyundan çıktı">${IK.kapat}</button>`}</li>`).join('')}</ul>
      <button class="dugme sonra" data-is="z-sonraki">Sıra: ${kacis(Z.o[(Z.sira + 1) % Z.o.length].ad)}</button></main>`;
  }
  function guvenliZar() { const b = new Uint8Array(1); do crypto.getRandomValues(b); while (b[0] >= 252); return b[0] % 6 + 1; }
  async function zAt() {
    if (donuyor || performance.now() < isimBitis) return;
    if (Z.bitti) return zSira(Z.sira + 1);
    donuyor = true;
    try {
      const z = [guvenliZar(), guvenliZar()], cift = z[0] === z[1];
      Z.zar = z; Z.cift = cift ? Z.cift + 1 : 0; Z.bitti = !cift || Z.cift === 3; zKaydet();
      await zarAnim(z, 450); ciz();
    } finally { donuyor = false; }
  }
  function zSira(i) { Z.sira = i % Z.o.length; Z.zar = null; Z.cift = 0; Z.bitti = false; zKaydet(); ciz(); isimGoster(); }
  // Yeni sıradaki: isim ekranın ortasında büyük görünür, yarım saniyede yukarıdaki yerine çıkar
  let isimBitis = 0;
  function isimGoster(buyu) {
    if (az) return;
    const h = uyg.querySelector('.isim'), k = h.getBoundingClientRect(), sure = 750, zm = +getComputedStyle(h.closest('main')).getPropertyValue('--z') || 1;
    const orta = `translate(${(innerWidth / 2 - k.left - k.width / 2) / zm}px, ${(innerHeight / 2 - k.top - k.height / 2) / zm}px) scale(${Math.min(1.9, (Math.min(innerWidth, 520) - 32) / k.width)})`;
    isimBitis = performance.now() + sure;
    h.animate([{ transform: orta, easing: 'linear' }, { transform: orta, offset: 1 / 3, easing: 'cubic-bezier(.4,0,.2,1)' }, { transform: 'none' }], { duration: sure });
    uyg.querySelectorAll(buyu ? '.kimde p' : '.alan, .kimde p').forEach(x => x.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: sure }));
    // Alttaki küçük zarlar büyüyüp yerine döner
    if (buyu) uyg.querySelector('.alan').animate([{ transform: `translateY(${innerHeight * .3}px) scale(.35)` }, { transform: `translateY(${innerHeight * .3}px) scale(.35)`, offset: .3, easing: 'cubic-bezier(.4,0,.2,1)' }, { transform: 'none' }], { duration: sure });
  }
  function zSil(i) {
    const o = Z.o[i];
    ac_('onay', { bas: 'Oyuncuyu çıkar', soru: `${kacis(o.ad)} listeden silinecek, zar sırası gelmeyecek.`, evet: 'Listeden sil', kotu: 1, fn() {
      Z.o.splice(i, 1);
      if (i === Z.sira) return zSira(i);
      if (i < Z.sira) Z.sira--; zKaydet(); ciz();
    } });
  }

  // ── Zar ekranı
  const bagDugme = () => `<button class="simge bagSimge" data-is="p-bag" aria-label="Zar telefonu">${IK.zar}<i class="nokta"></i></button>`;
  const ustCubuk = () => `<div class="ustcubuk"><button class="simge" data-is="geri" aria-label="Geri al" ${H.length ? '' : 'disabled'} style="margin-right:auto">${IK.geri}</button><button class="kimdeD" data-is="p-masa">Kimde ne var</button>${zarli ? '' : bagDugme()}<button class="simge" data-is="p-menu" aria-label="Menü">${IK.menu}</button></div>`;
  const zarAlani = () => alanHtml('zar', S.zar || bosZ(M.zarSay(S)), false, 'Zara dokun');
  const konum = (a, r) => `<p class="konum"><i style="--c:${r}"></i>${a}</p>`;
  // Kodesteki oyuncunun sırası: kart, para ya da zar. Seçilmeden zar açılmaz
  const hak = p => 3 - p.deneme;
  const kodesYazi = p => [
    ['Kartı kullan', p.kart.length ? 'Kart kasaya döner, sonra zar atıp ilerler.' : 'Elinde çıkış kartı yok.'],
    [`${tl(KEFALET)} öde`, p.para < KEFALET ? `${tl(KEFALET - p.para)} eksik.` : `Para ${M.kr(S).otopark ? 'otoparka' : 'kasaya'} gider, sonra zar atıp ilerler.`],
    ['Zar at', hak(p) === 1 ? `Son hakkı. Çift gelirse çıkar, gelmezse ${tl(KEFALET)} ödeyip çıkar. İki durumda da attığı kadar ilerler.` : `Çift gelirse çıkar ve attığı kadar ilerler. Gelmezse bir hakkı gider, ${hak(p)} hakkı var.`]
  ];
  function kodesSecim() {
    const p = S.o[S.sira], Y = kodesYazi(p), kapali = [!p.kart.length, p.para < KEFALET, false], is = ['cikisKarti', 'kefalet', 'kodesZar'];
    return `<section class="kodesSec"><h2>Kodesten nasıl çıkacak?</h2>${Y.map((y, i) => `<button data-is="${is[i]}" ${kapali[i] ? 'disabled' : ''}><b>${y[0]}</b><span>${y[1]}</span></button>`).join('')}</section>`;
  }
  // Zar turu: oyunun başında başlayanı, sonunda kazananı belirler
  const turda = () => S.asama === 'ilk' || S.asama === 'final';
  const turYazi = () => S.asama === 'final' ? { bit: 'En yükseği attı, oyunu kazandı', at: 'Kazananı zar belirliyor, en yüksek kazanır', dugme: '<button class="dugme" data-is="bitirSon">Sonuçları gör</button>' } : { bit: 'En yükseği attı, oyuna başlıyor', at: 'Başlamak için atıyor, en yüksek başlar', dugme: '<button class="dugme" data-is="baslat">Oyuna başla</button>' };
  const turDon = () => S.asama === 'final' && !S.final.i && !S.final.esit && H.length ? '<button class="bag koyu" data-is="geri">Vazgeç, oyuna dön</button>' : '';
  function zarEkrani() {
    if (turda()) {
      const I = S[S.asama], Y = turYazi(), bitti = I.kazanan !== null, kim = bitti ? I.kazanan : I.aday[I.i];
      return `<main class="ekran tam">${ustCubuk()}<header class="kimde">${isim(S.o[kim].ad, piyonu(S.o[kim], kim))}<p>${bitti ? Y.bit : I.esit ? 'Eşitlik var, yeniden atıyor' : Y.at}</p></header>
        ${bitti ? '<div style="flex:1"></div>' : zarAlani()}
        <ul class="ilkler">${I.aday.filter(i => I.sonuc[i]).map(i => `<li>${pul(i, 1)}${ad(i)}<b>${I.sonuc[i]}</b></li>`).join('')}</ul>
        ${bitti ? Y.dugme : turDon()}</main>`;
    }
    const p = S.o[S.sira], sec = p.kodes && !S.kodesZar;
    return `<main class="ekran tam sik">${ustCubuk()}${seritHtml(seritler())}<header class="kimde">${isim(p.ad, piyonu(p, S.sira))}${S.cift && !p.kodes ? '<p class="ciftY">Çift geldi, tekrar atıyor</p>' : M.zarSay(S) === 3 ? '<p class="hzVar">Hız zarı geldi</p>' : ''}${p.kodes ? `<p>${sec ? 'Kodeste' : `Çift atarsa çıkar, ${hak(p)} hakkı var`}</p>` : konum(KARE[p.poz].ad, renk(p.poz))}<p><b class="para">${tl(p.para)}</b></p>${sec ? '' : ozSatir(ozSira(S.sira))}</header>
      ${sec ? kodesSecim() + '<div style="flex:1"></div>' : zarAlani()}
      <div class="sira2"><button class="dugme ikinci dar" data-is="p-tapu">Ev, otel, ipotek</button><button class="dugme ikinci dar" data-is="p-takas">Takas</button></div></main>`;
  }

  // ── Zarların tuvale çizilmesi ve atılması
  const YAN = 16, DIK = 72; // tuval alanın dışına taşar: gölge kesilmez, zar alttan bütün olarak girer
  let sonAtis = null;
  function alanOlcu(al) {
    const n = +al.dataset.n || 2, w = al.clientWidth + 2 * YAN, H_ = al.clientHeight, pay = n === 3 ? 84 : 0, h = H_ - pay, b =  // üç zarda altta hız zarının açıklamasına yer kalır
      n === 3 ? Math.max(38, Math.min(w * .29, h * .255, 150)) : Math.max(40, Math.min(w * .335, h * .285, 165));
    const u = Math.min(n === 3 ? 1.3 : 1.25, (w / 2 - b * .80) / b), v = Math.max(.2, Math.min(n === 3 ? 1.5 : 1.45, (h / 2 - b * .74) / b));
    al.style.setProperty('--t', (n === 1 ? Math.min(w * .3, h * .27, 150) : n === 3 ? Math.min(w * .32, h * .25, 160) : Math.min(w * .44, h * .36, 210)) + 'px');
    const k = pay / 2 / b; al.style.setProperty('--ka', pay / 2 + 'px');
    return { w, h: H_, b, hedef: n === 1 ? [[0, v * .55]] : n === 3 ? [[-u, v + k], [u, v + k], [0, k - v]] : [[-u, v], [u, -v]] };
  }
  const bosDurus = (n = 2) => n === 1 ? [ZAR3.durus(6, 0, 0, .24)] : n === 3 ? [ZAR3.durus(6, -.72, .58, .24), ZAR3.durus(5, .74, .62, -.33), ZAR3.durus(2, .02, -.72, .12, 1)] : [ZAR3.durus(6, -.68, -.02, .24), ZAR3.durus(5, .68, .02, -.33)];
  function alanKur() {
    const al = uyg.querySelector('.alan'); if (!al || !al.clientHeight) return;
    const o = alanOlcu(al), z = al.dataset.z.split(',').map(Number), bit = !!al.dataset.bit, yer = al.querySelector('.tuvalYeri');
    if (ZAR3.var) {
      yer.replaceChildren(ZAR3.tuval); ZAR3.tuval.style.visibility = ''; ZAR3.boyut(o.w, o.h + 2 * DIK, o.b);
      ZAR3.ciz(!bit ? bosDurus(z.length) : sonAtis && sonAtis.z.join() === z.join() && sonAtis.h === o.h ? sonAtis.L : z.map((n, i) => ZAR3.durus(n, ...o.hedef[i], [.24, -.3, .1][i], i === 2)));
    } else yer.innerHTML = z.map((n, i) => { const [u, v] = bit || z.length !== 2 ? o.hedef[i] : [i ? .68 : -.68, 0]; return `<span class="duzZar" style="width:${o.b}px;height:${o.b}px;left:${o.w / 2 + (u - .5) * o.b}px;top:${o.h / 2 + DIK - (v + .5) * o.b}px">${(i === 2 ? miniH : mini)(n)}</span>`; }).join('');
    if (bit) toplamYaz(z, true); else if (ZAR3.var && !az) ZAR3.hazirla(o.hedef, bosta);
  }
  function toplamYaz(z, dur) { const t = $('#toplam'); t.textContent = toplaY(z); t.style.animation = dur ? 'none' : ''; t.classList.add('var'); }
  // Ekranın kendi kare saati döner: hareket kareler arasında eşit aralıkla ilerler
  const kareBekle = () => new Promise(r => { const s = setTimeout(() => r(performance.now()), 120); requestAnimationFrame(t => { clearTimeout(s); r(t); }); });
  // Kare aralıklarının ortancası: tek bir takılma görüntü kalitesini düşürmez, sürekli yavaşlık düşürür
  function hizOlc(sinir, dusur) { let L = [], once = 0; return t => { if (once && t > once) L.push(t - once); once = t; if (L.length === 14) { const o = L.sort((a, b) => a - b)[7]; L = []; if (o > sinir) { dusur(); once = 0; } } }; }
  async function zarAnim(z, dur = 1000, sessiz, not) {
    const al = uyg.querySelector('.alan'); if (!al) return;
    al.querySelector('.ipucu').textContent = ''; $('#toplam').classList.remove('var'); $('#toplam').style.animation = '';
    al.dataset.n = z.length; const o = alanOlcu(al), at = ZAR3.var && !az ? ZAR3.at(z, o.hedef) : null;
    if (at) {
      const eld = ZAR3.ciz.son(), bas = eld && eld.length === z.length ? eld : bosDurus(z.length), alt = ZAR3.masa(0, -(o.h / 2 + DIK) / o.b - .75)[2], AL = .2; // önce eldeki zarlar toplanır, sonra alttan atılır
      let t0 = 0; while (t0 < at.sure && at.kare(t0).every(d => d.p[2] > alt)) t0 += .015;
      const son = at.sure - t0 + AL, ara = [];
      // ses ve tuval hareket başlamadan hazırlanır; iki kare beklenir ki hareket takılmadan başlasın
      if (!sessiz) sesZar(at.vur.filter(v => v[0] >= t0).map(v => [v[0] - t0 + AL + .03, v[1]]));
      ZAR3.oynat(true); ZAR3.ciz(bas); await kareBekle(); let onceki = await kareBekle(); const ilk = onceki;
      for (let s = ilk; (s - ilk) / 1000 < son; s = await kareBekle()) {
        const t = Math.max(0, (s - ilk) / 1000); if (s > onceki) ara.push(s - onceki); onceki = s;
        if (t < AL) { const k = (t / AL) ** 2; ZAR3.ciz(bas.map(d => ({ p: [d.p[0] * (1 - k * .5), d.p[1] + k * 1.4, d.p[2] + (alt + 1.2 - d.p[2]) * k], r: d.r }))); } else ZAR3.ciz(at.kare(t - AL + t0));
      }
      const L = at.kare(at.sure); ZAR3.oynat(false); ZAR3.ciz(L); ZAR3.ogren(ara); sonAtis = { z: z.slice(), L, h: o.h };
    } else { al.dataset.z = z.join(); al.dataset.bit = '1'; if (!sessiz) sesZar(); await bekle(az ? 60 : 350); alanKur(); }
    toplamYaz(z); $('#toplam').classList.add('vtt');
    if (not) al.querySelector('.ipucu').innerHTML = hizNot(not);
    await bekle(az ? 60 : not ? Math.max(dur, 4200) : dur); // açıklama okunacak kadar kalsın
  }
  // Zarlar küçülüp yerine giderken ayrı parçalar olarak taşınır; geçişten hemen önce kesilir
  function gecis() {
    const y = uyg.querySelector('.tuvalYeri');
    if (y && ZAR3.var) { const k = (ZAR3.ciz.son() || []).map((_, i) => ZAR3.kes(i)); if (k.length && k.every(Boolean)) { k.forEach((e, i) => { e.className = 'vt' + (i + 1); y.append(e); }); ZAR3.tuval.style.visibility = 'hidden'; } }
    else if (y) y.querySelectorAll('.duzZar').forEach((e, i) => e.classList.add('vt' + (i + 1)));
    const v = document.startViewTransition(ciz); v.finished.catch(() => {}); v.ready.catch(() => {}); return v.updateCallbackDone;
  }

  // ── Harita: zardan ya da karttan sonra piyonun 3B tahtadaki yolculuğu
  // Tahtanın özeti: p oyuncular [piyon, kare, kodeste mi, çıktı mı], e karelerdeki evler, k sıradaki, n hamle no, y bu hamlede uğranan kareler
  const harOz = () => { const e = Array(40).fill(0); for (const x in S.m) e[x] = S.m[x].ev; return { p: S.o.map((o, i) => [piyonu(o, i), o.poz, o.kodes ? 1 : 0, o.iflas ? 1 : 0]), e: e.join(''), k: S.sira, n: S.hamle, y: S.yol.slice(-8) }; };
  const harAl = h => { const t = (x, n) => Number.isInteger(x) && x >= 0 && x < n; return h && Array.isArray(h.p) && h.p.length > 0 && h.p.length < 7 && h.p.every(q => Array.isArray(q) && t(q[0], PIYON.length) && t(q[1], 40)) && t(h.k, h.p.length) && /^[0-5]{40}$/.test(h.e) && Array.isArray(h.y) && h.y.length < 9 && h.y.every(x => t(x, 40)) && Number.isInteger(h.n) ? h : null; };
  // İki özet arasında sıradaki oyuncunun gittiği parçalar; geri alma ve sıra değişimi hareket sayılmaz
  function bacak(a, b) {
    if (az || !a || !b || a.k !== b.k || b.n < a.n || b.n === a.n && a.y.some((x, i) => x !== b.y[i])) return null;
    const L = []; for (let i = b.n === a.n ? Math.max(0, a.y.length - 1) : 0; i < b.y.length - 1; i++) if (b.y[i] !== b.y[i + 1]) L.push([b.y[i], b.y[i + 1]]);
    return L.length ? L : null;
  }
  let TH = null, thKur = null, acele = false;
  const sakinken = async () => { if (acele) return; do await new Promise(r => bosta(r)); while ((donuyor || T.mesgul || performance.now() < isimBitis) && !acele); };
  function haritaKur() {
    if (thKur) return thKur;
    return thKur = (async () => {
      try {
        if (!g3.TAHTA || !g3.MODEL) { thKur = null; return null; }
        await Promise.all([600, 700, 800].map(w => document.fonts.load(`${w} 40px Gabarito`, 'Aşğİ₺')));
        const c = document.createElement('canvas'); c.width = c.height = 64; const s = await g3.TAHTA.kur(c, sakinken); if (!s) return null;
        c.addEventListener('webglcontextlost', () => { TH = null; thKur = null; }); return TH = { c, s };
      } catch (e) { console.warn('harita', e); return null; }
    })();
  }
  const g3 = globalThis, bosta = f => (window.requestIdleCallback || (x => setTimeout(x, 900)))(f, { timeout: 4000 });
  function haritaHazirla() { if (!thKur && !az && (gorev === 'zar' && T.bagli || gorev === 'kasa' && zarli && S)) bosta(haritaKur); }
  // Çözünürlük: görüntü dururken ekranın kendi çözünürlüğü, hareket ederken telefon yetişemezse biraz altı. Her sahne kendi hızını ölçer
  const OL = { harita: 1, cark: 1, dagit: 1, goz: 1 };
  const cozum = (W, H, tam, ol) => Math.min(Math.min(devicePixelRatio || 1, 3) * (tam ? 1 : ol), Math.sqrt((tam ? 4e6 : 2.8e6) / (W * H)));
  const boyutla = (c, W, H, o) => { const w = Math.round(W * o), y = Math.round(H * o); if (c.width !== w || c.height !== y) { c.width = w; c.height = y; } };
  // a: önceki özet, b: yeni özet, L: parçalar, z: ortada duracak zarlar, yeni: zar şimdi mi atıldı
  async function harita(a, b, L, z, adi, yeni, not) {
    if (kasaPenEl.open) { penIc = ''; kasaPenEl.close(); }
    acele = true; const h = await haritaKur(); acele = false; if (!h) return false;
    const el = document.createElement('div'); el.className = 'harita'; el.innerHTML = `<div class="hTuval"></div><div class="hAlt" style="--n:${Math.max(4, adi.length)}"><h1>${kacis(adi)}</h1><div class="hBilgi">${yeni && zarMi(z) ? `<b>${topla(z)}</b>${z[2] ? miniH(z[2]) : ''}` : ''}<span class="hYer"></span></div>${hizNot(not)}</div>`;
    const W = innerWidth, H = innerHeight, alt = Math.round(Math.min(170, H * .2)) + (not ? 48 : 0), ch = H - alt + 36, yer = el.querySelector('.hTuval'), hAd = el.querySelector('h1'), yaz = el.querySelector('.hYer');
    const boyut = tam => boyutla(h.c, W, ch, cozum(W, ch, tam, OL.harita)); OL.harita = Math.min(1, OL.harita * 1.25);
    yer.style.height = ch + 'px'; el.querySelector('.hAlt').style.height = alt + 'px'; boyut(1); yer.append(h.c);
    // sayfadaki zarlar ve isim haritadaki yerlerine süzülür
    const tuv = uyg.querySelector('.tuvalYeri'), kes = [], isR = uyg.querySelector('.isim h1');
    if (yeni && tuv && ZAR3.var) for (const i of (ZAR3.ciz.son() || []).keys()) { const k = ZAR3.kes(i); if (!k) continue; tuv.append(k); kes.push([k, k.getBoundingClientRect(), i]); }
    const nR = isR && isR.getBoundingClientRect(); document.body.append(el);
    const ES = { duration: 520, easing: 'cubic-bezier(.35,0,.2,1)', fill: 'both' }, birim = W / (2 * Math.tan(h.s.FOV / 2) * h.s.uzak() * Math.min(1, W / ch));
    kes.forEach(([k, q, i]) => { k.style.cssText = `position:absolute;z-index:2;left:${q.left}px;top:${q.top}px;width:${q.width}px;height:${q.height}px`; el.append(k);
      const [zx, zy] = h.s.zarYer[i] || [0, .6], o = h.s.zarBoy * birim * 1.42 / q.width; k.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .8 }, { transform: `translate(${W / 2 + zx * birim - q.left - q.width / 2}px,${ch / 2 + zy * birim - q.top - q.height / 2}px) scale(${o})`, opacity: 0 }], ES); });
    const mR = hAd.getBoundingClientRect(); if (nR && nR.width) hAd.animate([{ transform: `translate(${nR.left + nR.width / 2 - mR.left - mR.width / 2}px,${nR.top + nR.height / 2 - mR.top - mR.height / 2}px) scale(${nR.height / mR.height})` }, { transform: 'none' }], ES);
    yer.animate([{ opacity: 0 }, { opacity: 0, offset: .15 }, { opacity: 1 }], ES);
    let gecildi = false; const basla = performance.now(); el.addEventListener('click', e => { e.stopPropagation(); if (performance.now() - basla > 350) gecildi = true; });
    const canli = b.p.map((q, i) => i).filter(i => !b.p[i][3]), kim = canli.indexOf(b.k), evler = [...b.e].map(Number); let kodes = a.p[b.k] ? a.p[b.k][2] : 0;
    // zarla çıkan oyuncu kodesten yola çıkar
    let yerler = canli.map(i => ({ m: b.p[i][0], poz: b.p[i][1], kodes: b.p[i][2] }));
    try {
      for (let j = 0; j < L.length && !gecildi && TH === h; j++) {
        const [x, y] = L[j], son = j === L.length - 1, iceri = son && y === 10 && !!b.p[b.k][2], gr = KARE[y].grup && GRUP[KARE[y].grup]; yaz.innerHTML = konum(iceri ? 'Kodes' : KARE[y].ad, gr ? gr.renk : '#C6DBC9'); // gideceği yer baştan yazar, gerçek piyon da yola çıksın
        yerler = yerler.map((q, i) => i === kim ? { ...q, poz: x, kodes: j ? 0 : kodes } : q);
        const oy = h.s.oyun({ piyonlar: yerler, kim, yeni: { poz: y, kodes: iceri ? 1 : 0 }, kay: iceri, geri: (y - x + 40) % 40 === 37, yakin: j > 0, ara: !son, evler, zar: zarMi(z) ? z.slice(0, 2) : null, zarGec: kes.length ? 400 : 0 });
        const t0 = await kareBekle(); let v = 0; const olc = hizOlc(36, () => { if (OL.harita > .55) OL.harita *= .85; });
        for (let s = t0; ; s = await kareBekle()) {
          const t = Math.max(0, s - t0); if (gecildi || TH !== h) break; const durgun = t < oy.bas || t > oy.bit + 60; if (!durgun) olc(s); boyut(durgun); oy.kare(Math.min(t, oy.sure));
          for (; v < oy.vurus.length && t >= oy.vurus[v]; v++) piyonSes(v === oy.vurus.length - 1);
          if (t >= oy.sure) break;
        }
      }
    } catch (e) { console.warn('harita', e); }
    return () => el.remove();
  }
  // ── Çarkıfelek. Durum: { adim: 0 isim, 1 tutar, 2 bitti; L: dilimler [[ad, renk, piyon]], kim, tutar, hedef: sıradaki çevirmenin sonucu, say }
  function carkDurum() {
    const C = S.cark, adim = C.n1 === null ? 0 : C.n2 === null ? 1 : 2, d = { adim, L: C.aday.map(i => [S.o[i].ad, S.o[i].renk, piyonu(S.o[i], i)]), kim: C.n1, n2: C.n2, say: S.tur || 0 };
    if (adim < 2) { const D = JSON.parse(JSON.stringify(S)); M.carkCevir(D); d.hedef = adim ? D.cark.n2 : D.cark.n1; } return d;
  }
  // Başka telefondan gelen durumun denetimi
  const carkAl = c => { const t = (x, n) => Number.isInteger(x) && x >= 0 && x < n; return c && t(c.adim, 3) && Array.isArray(c.L) && c.L.length > 0 && c.L.length < 7 && c.L.every(q => Array.isArray(q) && t(q[1], 6) && t(q[2], PIYON.length)) && (c.adim === 0 || t(c.kim, c.L.length)) && (c.adim < 2 ? t(c.hedef, c.adim ? M.CARK.length : c.L.length) : t(c.n2, M.CARK.length)) && Number.isInteger(c.say) ? c : null; };
  let ckVeri = null; const ckOn = {};
  function carkGovde(c, is, dokun) {
    ckVeri = c; const k = c.adim ? c.L[c.kim] : null, t = c.adim === 2 ? M.CARK[c.n2] : 0;
    return `<header class="kimde ckBas" aria-live="polite">${k ? isim(String(k[0]).slice(0, 20), k[2]) : '<div class="isim" style="--n:10"><h1>Çarkıfelek</h1></div>'}${c.adim === 2 ? `<p class="ciftY">${t ? `${tl(t)} kazandı` : 'Bu sefer boş çıktı'}</p>` : `<p>${c.adim ? 'Kaç lira kazanacağını çark belirliyor' : 'Para kime çıkacak?'}</p>`}</header>
      <button class="carkAlan" data-is="${is}" aria-label="Çarkı çevir"><span class="ckTuval"></span><span class="ipucu">${dokun ? 'Çarka dokun' : ''}</span></button>`;
  }
  const carkEkrani = () => { const c = carkDurum(); return `<main class="ekran tam sik">${ustCubuk()}${carkGovde(c, 'cark', c.adim < 2)}</main>`; };
  // Dilimler: az kişide isimler eşit sayıda tekrarlanır, herkesin şansı aynı kalır
  async function ckResim(c) {
    const tutar = c.adim > 0, key = tutar ? 't' : JSON.stringify(c.L); if (ckOn[key]) return ckOn[key];
    await document.fonts.load('900 40px Gabarito', 'Aşğİ₺0').catch(() => {}); let L;
    if (tutar) L = M.CARK.map(t => ({ y: tl(t), r: g3.CARK3.RT[t] }));
    else { const im = await Promise.all(c.L.map(async q => { const d = document.createElement('div'); d.innerHTML = piyonResim(q[2]); const m = d.firstChild; await m.decode().catch(() => {}); return m; })), k = c.L.length < 4 ? Math.ceil(6 / c.L.length) : c.L.length === 4 ? 2 : 1; L = []; for (let i = 0; i < k; i++) c.L.forEach((q, j) => L.push({ y: String(q[0]).slice(0, 14), r: RENK[q[1]], im: im[j] })); }
    return ckOn[key] = { resim: g3.CARK3.resim(L), n: L.length };
  }
  const ckYer = (c, n, hedef) => g3.CARK3.acisi(n, c.adim === 0 ? hedef + c.L.length * (c.say % (n / c.L.length)) : hedef, ((c.say * 7 + hedef * 3) % 9 - 4) * .08);
  // Çizici: 3B sahne, açılamazsa düz resim
  async function ckCizer(al, c, hizli) {
    const q = await ckResim(c); if (!hizli) await bekle(0); acele = !!hizli; const h = az ? null : await haritaKur(); acele = false; if (!al.isConnected) return null;
    const yer = al.querySelector('.ckTuval');
    if (h) { const W = al.clientWidth + 32, H = al.clientHeight, b = tam => boyutla(h.c, W, H, cozum(W, H, tam, OL.cark)); if (hizli) OL.cark = Math.min(1, OL.cark * 1.25); b(!hizli); if (h.c.parentNode !== yer) yer.replaceChildren(h.c); return { n: q.n, boyut: b, ciz: (aci, sap, vurgu) => { if (TH === h) h.s.cark({ resim: q.resim, n: q.n, aci, sap, vurgu }); } }; }
    yer.classList.add('duz'); const R = q.resim; yer.replaceChildren(R); return { n: q.n, boyut() {}, ciz: aci => { R.style.transform = `translate(-50%,-50%) rotate(${aci}rad)`; } };
  }
  let ckAci = 0;
  function carkKur() {
    const al = uyg.querySelector('.carkAlan'); if (!al || !ckVeri) return; const c = ckVeri;
    ckCizer(al, c).then(z => { if (!z || ckVeri !== c || donuyor || T.mesgul) return; const aci = c.adim === 2 ? ckYer({ ...c, adim: 1 }, z.n, c.n2) : g3.CARK3.acisi(z.n, 0, 0); ckAci = aci; z.ciz(aci, 0, c.adim === 2 ? 1 : 0); }).catch(e => console.warn('çark', e));
  }
  // Çevirme: döner, durur, çıkan dilim parlar ve iki saniye kalır
  async function carkAnim(c) {
    const al = uyg.querySelector('.carkAlan'); if (!al) return; al.querySelector('.ipucu').textContent = '';
    const z = await ckCizer(al, c, 1); if (!z) return; const son = ckYer(c, z.n, c.hedef); if (az) { z.ciz(son, 0, 1); return bekle(1200); }
    const d = g3.CARK3.donus(z.n, g3.CARK3.acisi(z.n, 0, 0), son), olc = hizOlc(36, () => { if (OL.cark > .55) { OL.cark *= .85; z.boyut(); } }), t0 = await kareBekle(); let civi = d.civi(0), sonTik = 0;
    for (let s = t0; s - t0 < d.sure; s = await kareBekle()) { const t = Math.max(0, s - t0); olc(s); z.ciz(d.aci(t), d.sap(t), 0); const k = d.civi(t); if (k !== civi) { civi = k; if (s - sonTik > 45) { sonTik = s; carkTik(); } } }
    const b = c.adim ? tl(M.CARK[c.hedef]) : c.L[c.hedef][0], ip = al.querySelector('.ipucu'); ip.textContent = b; if (!c.adim || M.CARK[c.hedef]) sesPara();
    const t1 = await kareBekle(); for (let s = t1; s - t1 < 420; s = await kareBekle()) z.ciz(son, 0, (s - t1) / 420); z.boyut(1); z.ciz(son, 0, 1); await bekle(1900);
  }
  function carkTik() { if (!ayar.ses) return; try { ac = ac || new AudioContext(); ac.resume(); tik(0, .9, 2300 + Math.random() * 300); tik(.002, .5, 900); } catch (e) {} }
  // ── Oyun başında para dağıtımı: ortadaki desteden banknotlar sırayla oyuncuların önüne uçar, bitince toplanıp baştan başlar
  const dagitAl = g => g && Array.isArray(g.L) && g.L.length > 1 && g.L.length < 7 && g.L.every(q => Array.isArray(q) && PIYON[q[1]]) && Number.isInteger(g.para) && g.para > 0 ? g : null;
  let dgVeri = null;
  function dagitGovde(g) {
    dgVeri = g; return `<header class="kimde dgBas" aria-live="polite"><h1>Paralar dağıtılıyor</h1><p>Kasa herkese ${tl(g.para)} veriyor</p></header><div class="paraAlan"><span class="ckTuval"></span>${g.L.map(q => `<b class="dgAd">${yaziAl(q[0], 14)}</b>`).join('')}</div>`;
  }
  async function dagitKur() {
    const al = uyg.querySelector('.paraAlan'), g = dgVeri; if (!al || !g || az) return;
    await document.fonts.load('900 40px Gabarito', '₺0').catch(() => {}); acele = true; const h = await haritaKur(); acele = false; if (!h || !al.isConnected || !g3.PARA3) return;
    const bn = []; for (const [b, n] of ilkBn(g.para)) for (let i = 0; i < n; i++) bn.push(g3.PARA3.DEGER.indexOf(b)); while (bn.length > 16) bn.splice(Math.floor(bn.length / 2), 1);
    const W = al.clientWidth + 32, H = al.clientHeight, boyut = () => boyutla(h.c, W, H, cozum(W, H, 0, OL.dagit)); boyut(); al.querySelector('.ckTuval').replaceChildren(h.c);
    const D = h.s.dagitim({ piyonlar: g.L.map(q => q[1]), banknot: bn, resim: g3.PARA3.resim() }), ad_ = [...al.querySelectorAll('.dgAd')], olc = hizOlc(36, () => { if (OL.dagit > .55) { OL.dagit *= .85; boyut(); } }), t0 = await kareBekle(); let say = -1, ilk = true;
    for (let s = t0; al.isConnected && TH === h && h.c.parentNode && al.contains(h.c); s = await kareBekle()) {
      const t = Math.max(0, s - t0); olc(s); D.kare(t);
      if (ilk) { ilk = false; ad_.forEach((e, i) => { const [x, y] = D.yazi(i); e.style.left = x * W - 16 + 'px'; e.style.top = y * H + 'px'; e.style.opacity = 1; }); }
      const n = D.sayac(t); if (n !== say) { say = n; if (n >= 0 && t < D.dongu) paraSes(); } // ses yalnız ilk dağıtımda
    }
  }
  function paraSes() { if (!ayar.ses || !ac || ac.state !== 'running') return; try { tik(0, .28, 3400 + Math.random() * 900); tik(.03, .16, 1500); } catch (e) {} }
  // ── Haritaya göz at: tahta tepeden; parmakla kaydırılır, iki parmakla ya da düğmelerle yakınlaşılır
  let GZ = null;
  async function gozAt() {
    if (GZ || !S) return; const d = document.createElement('dialog'); d.className = 'goz'; d.setAttribute('aria-label', 'Harita');
    d.innerHTML = `<div class="gozY" tabindex="-1" autofocus><p>Harita hazırlanıyor</p></div><button class="simge gozK" data-g="kapat" aria-label="Kapat">${IK.kapat}</button><div class="gozD"><button data-g="uzak" aria-label="Uzaklaş">−</button><button data-g="don">Döndür</button><button data-g="yakin" aria-label="Yakınlaş">+</button></div>`;
    GZ = { tazele() {} }; document.body.append(d); d.showModal(); d.addEventListener('close', () => { GZ = null; d.remove(); carkKur(); });
    d.addEventListener('click', e => { const b = e.target.closest('[data-g]'); e.stopPropagation(); if (b && b.dataset.g === 'kapat') d.close(); });
    await bekle(60); acele = true; const h = await haritaKur(); acele = false; if (!GZ || !d.isConnected) return;
    const yer = d.querySelector('.gozY'); if (!h) { yer.innerHTML = '<p>Bu telefonda harita açılamadı.</p>'; return; }
    const W = innerWidth, H = innerHeight, tf = Math.tan(h.s.FOV / 2), dur = Math.min(devicePixelRatio || 1, 3), kalite = o => { const w = Math.round(W * o), y = Math.round(H * o); if (h.c.width !== w || h.c.height !== y) { h.c.width = w; h.c.height = y; } };
    kalite(dur); yer.replaceChildren(h.c); const EN = h.s.uzak() * 1.01, k = { hx: 0, hz: 0, uzak: EN, yon: 0 }; let kirli = false, sonHar = 0, zam = 0;
    const birim = () => 2 * tf * k.uzak / H, sag = () => [Math.cos(k.yon), Math.sin(k.yon)];
    const sinirla = () => { k.uzak = Math.min(EN, Math.max(5.2, k.uzak)); const b = birim(), [c, s] = sag(), kis = (v, yari) => { const m = Math.max(0, 6.6 - yari); return Math.min(m, Math.max(-m, v)); }; const a = kis(k.hx * c + k.hz * s, b * W / 2), y = kis(-k.hx * s + k.hz * c, b * H / 2); k.hx = a * c - y * s; k.hz = a * s + y * c; };
    const cizHar = () => { if (!S || TH !== h) return d.close(); const L = S.o.map((o, i) => ({ m: piyonu(o, i), poz: o.poz, kodes: o.kodes, yok: o.iflas })).filter(o => !o.yok), e = Array(40).fill(0); for (const x in S.m) e[x] = S.m[x].ev; h.s.bakis(k, L, e); };
    // hareket sürerken hafif, durunca keskin çizilir
    const iste = hareket => { if (hareket) sonHar = performance.now(); if (kirli) return; kirli = true; requestAnimationFrame(() => { kirli = false; if (!GZ) return; const h2 = performance.now() - sonHar < 140; kalite(cozum(W, H, !h2, .8)); sinirla(); cizHar(); clearTimeout(zam); if (h2) zam = setTimeout(() => iste(), 170); }); };
    const kaydir = (dx, dy) => { const b = birim(), [c, s] = sag(); k.hx -= (dx * c - dy * s) * b; k.hz -= (dx * s + dy * c) * b; };
    const olcekle = (o, x, y) => { const [c, s] = sag(), b0 = birim(); k.uzak = Math.min(EN, Math.max(5.2, k.uzak / o)); const f = b0 - birim(), dx = x - W / 2, dy = y - H / 2; k.hx += (dx * c - dy * s) * f; k.hz += (dx * s + dy * c) * f; };
    const yumusak = (fn, ms = 260) => { const t0 = performance.now(); let once = 0; const a = () => { if (!GZ) return; const t = Math.min(1, (performance.now() - t0) / ms), e = 1 - (1 - t) ** 3; fn(e - once); once = e; iste(1); if (t < 1) requestAnimationFrame(a); }; a(); };
    const adim = (kat, x = W / 2, y = H / 2) => yumusak(p => olcekle(kat ** p, x, y));
    d.addEventListener('click', e => { const b = e.target.closest('[data-g]'), g = b && b.dataset.g; if (g === 'yakin') adim(1.7); else if (g === 'uzak') adim(1 / 1.7); else if (g === 'don') { const s = k.yon + Math.PI / 2; yumusak(p => { k.yon += p * Math.PI / 2; }, 380); setTimeout(() => { if (Math.abs(k.yon - s) < .01) k.yon = s; }, 420); } });
    const PR = new Map(); let sonDok = null, oynadi = 0;
    yer.addEventListener('pointerdown', e => { yer.setPointerCapture(e.pointerId); PR.set(e.pointerId, [e.clientX, e.clientY]); if (PR.size === 1) oynadi = 0; });
    yer.addEventListener('pointermove', e => {
      const o = PR.get(e.pointerId); if (!o) return; const y = [e.clientX, e.clientY];
      if (PR.size === 1) kaydir(y[0] - o[0], y[1] - o[1]);
      else if (PR.size === 2) { const q = [...PR].find(([i]) => i !== e.pointerId)[1], u0 = Math.hypot(o[0] - q[0], o[1] - q[1]), u1 = Math.hypot(y[0] - q[0], y[1] - q[1]); kaydir((y[0] - o[0]) / 2, (y[1] - o[1]) / 2); if (u0 > 10) olcekle(u1 / u0, (y[0] + q[0]) / 2, (y[1] + q[1]) / 2); }
      oynadi += Math.hypot(y[0] - o[0], y[1] - o[1]); PR.set(e.pointerId, y); iste(1);
    });
    const birak = e => { if (!PR.delete(e.pointerId) || e.type !== 'pointerup' || PR.size || oynadi > 12) { if (oynadi > 12) sonDok = null; return; } const t = performance.now(); if (sonDok && t - sonDok[0] < 320 && Math.hypot(e.clientX - sonDok[1], e.clientY - sonDok[2]) < 40) { sonDok = null; adim(k.uzak < EN * .6 ? 1 / 4 : 2.6, e.clientX, e.clientY); } else sonDok = [t, e.clientX, e.clientY]; };
    yer.addEventListener('pointerup', birak); yer.addEventListener('pointercancel', birak);
    yer.addEventListener('wheel', e => { e.preventDefault(); olcekle(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); iste(1); }, { passive: false });
    GZ = { tazele: () => iste(), k }; iste();
  }
  // Haritadan sonuca yumuşak geçiş
  function haritadanCik(kapat) { const f = () => { kapat(); ciz(); }; if (!document.startViewTransition) return f(); const v = document.startViewTransition(f); v.finished.catch(() => {}); v.ready.catch(() => {}); return v.updateCallbackDone; }
  async function zarAt(fn, sessiz) {
    if (donuyor) return; donuyor = true; const once = harOz();
    try {
      if (!yap(fn)) return;
      yayin();
      // Zar ayrı telefondaysa burada animasyon yok: kasa sonucu hemen görür, ödemeleri hazırlar
      if (!zarli) { AR = null; ciz(); return; }
      await zarAnim(S.zar, S.asama === 'hamle' && S.yol.length > 1 ? ZAR_BEKLE : 1000, sessiz, hizYazi(S));
      AR = null; const b = harOz(), L = S.asama === 'hamle' && bacak(once, b), k = L && await harita(once, b, L, S.zar, S.o[S.sira].ad, true, hizYazi(S));
      if (k) await haritadanCik(k);
      else if (document.startViewTransition && !az && S.asama === 'hamle') await gecis(); else ciz();
      scrollTo(0, 0);
    } finally { donuyor = false; kasaPenCiz(); }
  }

  // ── Hamle ekranı
  function yolu() {
    const Y = S.yol; if (!Y.length) return '';
    return `<ol class="yol">${Y.map((p, n) => `<li style="--c:${renk(p)}">${p === 10 && n === Y.length - 1 && S.o[S.sira].kodes ? 'Kodes' : KARE[p].ad}</li>`).join('')}</ol>`;
  }
  const tapuBas = poz => { const k = KARE[poz], g = k.grup ? GRUP[k.grup] : { renk: '#1F2E63', yazi: '#fff' }; return `<div class="serit" style="--c:${g.renk};--y:${g.yazi}">${k.ad}</div>`; };
  function kiraTablo(poz) {
    const k = KARE[poz];
    if (k.tip === 'arsa') return `<div class="kiralar">${['Arsa', '1 ev', '2 ev', '3 ev', '4 ev', 'Otel'].map((a, i) => i === 4 && M.kr(S).otel3 ? '' : `<span>${a}<b>${k.kira[i].toLocaleString('tr-TR')}</b></span>`).join('')}</div><p class="not">Takım tamamsa boş arsa kirası iki katı. Ev ya da otel: ${tl(k.ev)}</p>`;
    if (k.tip === 'ist') return `<div class="kiralar" style="grid-template-columns:repeat(4,1fr)">${[25, 50, 100, 200].map((x, i) => `<span>${i + 1} istasyon<b>${x}</b></span>`).join('')}</div>`;
    return '<p class="not">Kira, atılan zarın 4 katı. İki idare de sendeyse 10 katı.</p>';
  }
  const idareSay = s => M.tamSet(S, s, 'kamu') ? `${M.nin(S.o[s].ad)} iki idaresi de var, kira zarın 10 katı.` : `${M.nin(S.o[s].ad)} tek idaresi var, kira zarın 4 katı.`;
  function kiraNeden(i) {
    const n = kiraNeden0(i), h = i.neden === 'Kira' && i.poz !== undefined && S.m[i.poz] ? M.haberKat(S, i.poz) : 1;
    const y = h === 1 ? n : `${n.replace(/\.$/, '')}. Haber yüzünden kira ${h > 1 ? 'iki katı' : 'yarı yarıya'}.`, o = ozNeden(i); return o ? `${y.replace(/\.$/, '')}. ${o}` : y;
  }
  // Piyon özelliği tutarı değiştirdiyse nedeni
  const katY = k => k === 2 ? 'iki kat' : 'bir buçuk kat';
  function ozNeden(i) {
    if (!M.kr(S).piyon || i.poz === undefined) return ''; const p = PIYON[S.o[i.kim].piyon], L = [];
    if (KARE[i.poz].tip === 'vergi') return M.oz(S, i.kim).vergi > 100 ? `${p.ad} vergiyi bir buçuk kat öder.` : '';
    if (i.neden !== 'Kira' || !S.m[i.poz]) return ''; const a = M.alirKat(S, i.poz), o = M.oderKat(S, i.kim, i.poz);
    if (a !== 1) L.push(`${PIYON[S.o[S.m[i.poz].s].piyon].ad} burada ${katY(a)} kira alır.`); if (o !== 1) L.push(`${p.ad} burada ${katY(o)} kira öder.`);
    return L.join(' ');
  }
  function kiraNeden0(i) {
    const k = KARE[i.poz], m = S.m[i.poz]; if (!m || i.neden !== 'Kira') return i.neden;
    if (k.tip === 'arsa') return m.ev === 5 ? 'Otel kirası' : m.ev ? `${m.ev} ev kirası` : M.tamSet(S, m.s, k.grup) ? 'Boş arsa kirası, takım tamam olduğu için iki kat' : 'Boş arsa kirası';
    if (k.tip === 'ist') { const n = M.grupKare('ist').filter(p => M.kimin(S, p) === m.s).length, t = 25 * Math.pow(2, n - 1); return `${n} istasyonu var, kirası ${tl(t)}${i.kart ? '. Kart gereği iki kat' : ''}`; }
    const g = i.zar[0] + i.zar[1]; return `${idareSay(m.s)} Kira için atılan zar ${i.zar[0]} ve ${i.zar[1]}: ${g} × ${i.kat} = ${tl(g * i.kat)}.`;
  }
  function eksikYazi(i) { const p = S.o[i.kim], e = M.borc(i) - p.para; return e <= 0 ? '' : `${tl(e)} eksik. ${M.enCok(S, i.kim) < M.borc(i) ? 'Takasla kurtulamazsa batıyor.' : 'Ev satıp ipotek ederek ödeyebilir.'}`; }
  // Çıkanın nesi kime geçiyor: onaydan önce gösterilen özet
  function cikisOzet(P) {
    const yapi = [P.ev ? `${P.ev} ev` : '', P.otel ? `${P.otel} otel` : ''].filter(Boolean).join(', '), kime = P.yol === 'kisi' ? M.ye(S.o[P.alan].ad) : '';
    const L = [
      ['Parası', tl(P.para), P.yol === 'kisi' ? `${kime} geçer.` : P.yol === 'hepsi' ? 'Diğer oyunculara eşit paylaştırılır.' : P.otopark ? 'Otoparka gider.' : 'Kasaya gider.'],
      P.tapu.length && ['Tapuları', P.tapu.map(x => KARE[x].ad).join(', '), P.yol === 'kisi' ? `${P.disi.length ? `${P.disi.map(x => KARE[x].ad).join(', ')} açık artırmaya çıkar, çünkü ${PIYON[S.o[P.alan].piyon].ad.toLocaleLowerCase('tr-TR')} alamaz. Kalanı` : 'Hepsi'} ipotekli olarak ${kime} geçer.` : P.yol === 'hepsi' ? 'Kasaya döner, üstüne gelen yeniden satın alabilir.' : 'İpotekleri silinir, sırayla açık artırmaya çıkar.'],
      P.ipotek && ['İpotek parası', tl(P.ipotek), `Kasadan ${kime} ödenir: ${bnBol(P.ipotek).map(([b, n]) => `${n}×${b}`).join(', ')}.`],
      P.satilan && ['Sattığı yapıların parası', tl(P.satilan), 'Kasaya döner.'],
      yapi && ['Yapıları', yapi, 'Kasaya döner, karşılığında para verilmez.'],
      P.kart && ['Kodesten çıkış kartı', P.kart, P.yol === 'kisi' ? `${kime} geçer.` : 'Destenin altına döner.']
    ].filter(Boolean);
    return `<dl class="cikis">${L.map(x => `<div><dt>${x[0]}</dt><dd><b>${kacis(String(x[1]))}</b><span>${kacis(x[2])}</span></dd></div>`).join('')}</dl>`;
  }
  function odeMetni(i) {
    const t = M.borc(i), tek = i.kalem.length === 1 ? i.kalem[0].kime : null;
    const nereye = typeof tek === 'number' ? M.ye(S.o[tek].ad) : tek === 'otopark' ? 'otopark kasasına' : tek === 'banka' ? 'kasaya' : `her oyuncuya ${tl(i.kalem[0].tutar)}, toplam`;
    return `${S.o[i.kim].ad}, ${nereye} ${tl(t)} ödeyecek`;
  }
  // ── Kasa pencereleri: her para hareketi bir pencerede, kim kime ne kadar verecek ve hangi banknotlarla
  const BN = [500, 100, 50, 20, 10, 5, 1], BNR = { 500: '#EBC25B', 100: '#EFE0B4', 50: '#CDB9E3', 20: '#CBE2B9', 10: '#B9DDEA', 5: '#F0C6CC', 1: '#ECEAE4' };
  const bnBol = t => { const L = []; for (const b of BN) { const n = Math.floor(t / b); if (n) { L.push([b, n]); t -= n * b; } } return L; };
  const ilkBn = para => para === 1500 ? [[500, 2], [100, 4], [50, 1], [20, 1], [10, 2], [5, 1], [1, 5]] : bnBol(para); // 1500 kural kitabındaki dağılım
  const bnYaz = L => `<ul class="notlar">${L.map(([b, n]) => `<li><b>${n}</b> × <i style="--b:${BNR[b]}">${b}</i></li>`).join('')}</ul>`;
  // Elinde tam para yoksa: vereceği daha büyük para ve üstü
  function paraUstu(t) {
    const L = [...new Set([5, 10, 20, 50, 100, 500].filter(b => b >= t / 2).map(b => Math.ceil(t / b) * b))].filter(v => v > t).sort((a, b) => a - b).slice(0, 2);
    return L.length ? `<p class="ustu">${L.map(v => `${tl(v)} verirse üstü <b>${tl(v - t)}</b>`).join('<br>')}</p>` : '';
  }
  // kimden, kime: oyuncu numarası, 'kasa' ya da 'otopark'
  function eylem(a, b, t) {
    if (b === 'banka') b = 'kasa';
    const H_ = S.kasaci, x = `<b>${tl(t)}</b>`, k = i => S.o[i].ad;
    if (a === 'kasa') return b === H_ ? `Kasadan kendine ${x} al.` : `Kasadan ${ye(k(b))} ${x} ver.`;
    if (a === 'otopark') return b === H_ ? `Otoparktaki ${x} senin, al.` : `Otoparktaki ${x} ${ye(k(b))} ver.`;
    if (b === 'kasa' || b === 'otopark') { const yer = b === 'kasa' ? 'kasaya' : 'otoparka'; return a === H_ ? `Kendi parandan ${yer} ${x} koy.` : `${kacis(M.den(k(a)))} ${x} al, ${yer} koy.`; }
    return a === H_ ? `Kendi parandan ${ye(k(b))} ${x} ver.` : b === H_ ? `${kacis(M.den(k(a)))} ${x} al, kendine koy.` : `${kacis(k(a))}, ${ye(k(b))} ${x} verecek.`;
  }
  const hareket = (a, b, t, bn) => `<div class="har"><p>${eylem(a, b, t)}</p>${bnYaz(bn || bnBol(t))}${typeof a === 'number' ? paraUstu(t) : ''}</div>`;
  const yapilacak = L => L.length ? `<ul class="yapi">${L.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
  const pen = (b, r, y, ic, dug, alt) => `<div class="kpBas" style="--c:${r};--y:${y}"><h2>${b}</h2>${S.kasaci !== null && S.kasaci !== undefined && S.o[S.kasaci] ? `<span>${IK.kasa}${ad(S.kasaci)}</span>` : ''}</div><div class="kpIc">${ic}</div><div class="kpDug">${dug}</div>${alt ? `<div class="kpAlt"><button class="bag" data-is="geri" ${H.length ? '' : 'disabled'}>Geri al</button><button class="bag" data-is="p-masa">Kimde ne var</button><button class="bag" data-is="p-menu">Menü</button></div>` : ''}`;
  // Pencere başlığında yerin adı, altında sahibi ya da Boş
  const yerBas = poz => `${KARE[poz].ad}${KARE[poz].fiyat ? `<small>${M.kimin(S, poz) === null ? 'Boş' : ad(M.kimin(S, poz))}</small>` : ''}`;
  const kareRenk = poz => { const g = KARE[poz].grup && GRUP[KARE[poz].grup]; return g ? [g.renk, g.yazi] : ['#1F2E63', '#fff']; };
  const tamamD = (is, yazi) => `<button class="dugme" data-is="${is}">${yazi || 'Tamam'}</button>`;
  // Kartın kasaya söylediği işler
  function kartIs(c) {
    const b = S.sira, dig = M.kalan(S).filter(x => x !== b), kisi = ad(b), L = []; let h = '';
    if (c.al) h = hareket('kasa', b, c.al);
    if (c.ode) h = hareket(b, M.havuz(S), c.ode);
    if (c.herkese) h = dig.map(x => hareket(b, x, c.herkese)).join('');
    if (c.herkesten) h = dig.map(x => hareket(x, b, c.herkesten)).join('');
    if (c.onarim) { let ev = 0, otel = 0; for (const x of M.mulkler(S, b)) { const n = S.m[x].ev; if (n === 5) otel++; else ev += n; } const t = ev * c.onarim[0] + otel * c.onarim[1]; L.push(`${kisi}: ${ev} ev × ${tl(c.onarim[0])}, ${otel} otel × ${tl(c.onarim[1])}`); if (t) h = hareket(b, M.havuz(S), t); else L.push('Yapısı yok, ödeme çıkmıyor'); }
    if (c.git !== undefined) L.push(`${kacis(M.nin(S.o[b].ad))} piyonu ${KARE[c.git].ad} karesine gidecek`);
    if (c.geri) L.push(`${kacis(M.nin(S.o[b].ad))} piyonu ${c.geri} kare geri gidecek`);
    if (c.yakin) { let n = 1; while (KARE[(S.o[b].poz + n) % 40].tip !== c.yakin) n++; L.push(`${kacis(M.nin(S.o[b].ad))} piyonu ${KARE[(S.o[b].poz + n) % 40].ad} karesine gidecek`); }
    if (c.kodes) L.push(`${kacis(M.nin(S.o[b].ad))} piyonu kodese gidecek`);
    if (c.sakla) L.push(`Kart ${kacis(M.nin(S.o[b].ad))} adına saklanacak`);
    return h + yapilacak(L);
  }
  // Sosyal yardım açıkken maaşın neden bu kadar olduğu
  function yardimYazi(i) {
    const ek = `${i.zam ? ' Maaş zammı haberi var, ₺100 fazla alıyor.' : ''}${i.tam ? ' Tam üstüne bastığı için ₺200 fazla alıyor.' : ''}${i.py ? i.py > 0 ? ` Ördek ${tl(i.py)} fazla alıyor.` : ` Araba ${tl(-i.py)} eksik alıyor.` : ''}`;
    if (!i.hesap) return ek; return ek + yardimYazi0(i);
  }
  function yardimYazi0(i) {
    const [a, b] = i.hesap;
    if (i.yar) return ' Varlığı en az olan o, maaşına ₺200 ekleniyor.';
    return b && a[1] === b[1] ? ' En az varlıkta eşitlik var, normal maaş alıyor.' : ` Varlığı en az olan ${ad(a[0])}, normal maaş alıyor.`;
  }
  function carkPen() {
    const C = S.cark; if (!C || C.n2 === null) return ''; const k = C.aday[C.n1], t = M.CARK[C.n2];
    return pen('Çarkıfelek', '#6B3FA0', '#fff', t ? hareket('kasa', k, t) + `<p class="not">Çarkta ${ad(k)} ve ${tl(t)} çıktı.</p>` : `<p class="buyuk">Çarkta ${ad(k)} çıktı ama tutar ₺0 geldi. Kasadan para çıkmıyor.</p>`, tamamD('carkTamam'), 1);
  }
  function dagitPen() {
    if (S.dagit === 'piyon') return pen('Piyonlar ve özellikleri', '#1F2E63', '#fff', `<p class="buyuk">${M.kr(S).piyonOto ? 'Sistem dağıttı. Herkese piyonunu ver.' : 'Herkes kendi piyonunun özelliğini okusun.'}</p>${ozListe(S.o.map((o, i) => [o.ad, piyonu(o, i), i]))}`, tamamD('dagit', 'Herkes gördü, devam'), 1);
    if (S.dagit === 'tapu') return pen('Başlangıç tapuları', '#1F2E63', '#fff', `<p class="buyuk">Tapuları dağıt, paralarını kasaya al.</p>${S.tapuD.map((L, i) => `<section class="tapuVer"><h3>${pul(i, 1)}${ad(i)}<span>${tl(L.reduce((t, p) => t + KARE[p].fiyat, 0))}</span></h3><div class="secim">${L.map(p => `<span class="mulk" style="--c:${renk(p)};min-height:0">${KARE[p].ad}, ${tl(KARE[p].fiyat)}</span>`).join('')}</div></section>`).join('')}`, tamamD('dagit', 'Dağıttım, tamam'), 1);
    const L = ilkBn(S.ilkPara);
    return pen('Başlangıç paraları', '#1F2E63', '#fff', `<div class="har"><p>Kasadan herkese <b>${tl(S.ilkPara)}</b> ver.</p>${bnYaz(L)}</div>${yapilacak([`${S.o.map((_, i) => ad(i)).join(', ')}: ${S.o.length} kişi`, `Kasadan toplam ${tl(S.ilkPara * S.o.length)} çıkacak`])}`, tamamD('dagit', 'Dağıttım, tamam'));
  }
  function islemPen() {
    const i = S.is[0]; if (!i) return '';
    const kr = i.poz !== undefined ? kareRenk(i.poz) : ['#1F2E63', '#fff'];
    if (i.tip === 'kasa') return i.tur === 'maas' ? pen(i.yar ? 'Sosyal devlet yardımı' : 'Başlangıç maaşı', '#C22A33', '#fff', hareket('kasa', i.kim, i.tutar) + `<p class="not">${ad(i.kim)} ${S.o[i.kim].poz === 0 ? 'Başlangıç’a geldi' : 'Başlangıç’tan geçti'}.${yardimYazi(i)}</p>${i.hesap ? `<ul class="hesap">${i.hesap.map(([x, t]) => `<li class="${x === i.kim ? 'ben' : ''}">${pul(x, 1)}<span>${ad(x)}</span><b>${tl(t)}</b></li>`).join('')}</ul>` : ''}`, tamamD('kasaTamam'), 1)
      : i.tur === 'cift1' ? pen('Çift 1 ikramiyesi', '#6B3FA0', '#fff', hareket('kasa', i.kim, i.tutar) + `<p class="not">${ad(i.kim)} iki zarda da 1 attı.</p>`, tamamD('kasaTamam'), 1)
      : pen('Ücretsiz Otopark', '#C22A33', '#fff', hareket('otopark', i.kim, i.tutar) + `<p class="not">${ad(i.kim)} otoparka geldi, birikenlerin hepsini alıyor.</p>`, tamamD('kasaTamam'), 1);
    if (i.tip === 'al') {
      const f = M.tapuFiyat(S, S.sira, i.poz), eksik = f - S.o[S.sira].para, pyAd = M.kr(S).piyon && PIYON[S.o[S.sira].piyon].ad;
      if (M.alamaz(S, S.sira, i.poz)) return pen(yerBas(i.poz), ...kr, `<p class="buyuk">${ad(S.sira)} burayı alamaz.</p><p class="not">${OZELLIK[S.o[S.sira].piyon].e}</p>`, `<button class="dugme" data-is="almadi">${M.kr(S).zarf ? 'Kapalı zarfa' : 'Artırmaya'} çıkar</button>`, 1);
      return pen(yerBas(i.poz), ...kr, `<p class="buyuk">${ad(S.sira)} burayı alıyor mu?</p>${eksik > 0 ? `<p class="uyari">Fiyatı ${tl(f)}, ${tl(eksik)} eksik. İpotek ya da takasla tamamlayabilir.</p><div class="sira2"><button class="dugme ikinci dar" data-is="p-tapu">Ev sat, ipotek et</button><button class="dugme ikinci dar" data-is="p-takas">Takas yap</button></div>` : `<p class="alirsa">Alırsa:</p>` + hareket(S.sira, 'kasa', f) + (f < KARE[i.poz].fiyat ? `<p class="not">${pyAd} yüzde 10 ucuza alıyor, liste fiyatı ${tl(KARE[i.poz].fiyat)}.</p>` : '') + yapilacak([S.sira === S.kasaci ? 'Tapuyu kendine al' : `Tapuyu ${ye(S.o[S.sira].ad)} ver`])}${kiraTablo(i.poz)}`,
        `<button class="dugme" data-is="al" ${eksik > 0 ? 'disabled' : ''}>Aldı, para tamam</button><button class="dugme ikinci" data-is="almadi">Almadı, ${M.kr(S).zarf ? 'kapalı zarfa' : 'artırmaya'} çıkar</button>`, 1);
    }
    if (i.tip === 'gaz') { const p = S.o[S.sira]; return pen('Arabanın hakkı var', '#1F2E63', '#fff', `<p class="buyuk">${ad(S.sira)} 1 kare fazla gitsin mi?</p><div class="kodesSec yolSec">${[0, 1].map(e => { const y = (p.poz + i.n + e) % 40; return `<button data-is="gaz" data-v="${e}"><b>${i.n + e} kare: ${KARE[y].ad}</b><span>${e ? 'Hakkını kullanır. ' : 'Hakkı durur. '}${kareDurum(y)}</span></button>`; }).join('')}</div>`, '', 1); }
    if (i.tip === 'ez') return pen('Dinozor bir evi yıktı', '#B02A24', '#fff', yapilacak([`${KARE[i.poz].ad} arsasından 1 ev al, kasaya koy`]) + `<p class="not">Orada ${S.m[i.poz].ev - 1 ? `${S.m[i.poz].ev - 1} ev kalıyor` : 'ev kalmıyor'}. ${kacis(M.nin(S.o[S.m[i.poz].s].ad))} evi yıkıldı, karşılığında para verilmez.</p>`, tamamD('ezTamam'), 1);
    if (i.tip === 'otobus') { const p = S.o[S.sira]; return pen('Otobüs geldi', '#1F2E63', '#fff', `<p class="buyuk">${ad(S.sira)} nerede insin?</p><div class="kodesSec yolSec">${i.sec.map(n => `<button data-is="otobus" data-v="${n}"><b>${n} kare: ${KARE[(p.poz + n) % 40].ad}</b><span>${kareDurum((p.poz + n) % 40)}</span></button>`).join('')}</div>`, '', 1); }
    if (i.tip === 'ulasim') { const y = (i.poz + 10) % 40; return pen('Bedava ulaşım', '#1F2E63', '#fff', `<p class="buyuk">${ad(S.sira)} ne yapsın?</p><div class="kodesSec yolSec"><button data-is="ulasim" data-v="0"><b>${KARE[i.poz].ad}, burada kal</b><span>${kareDurum(i.poz)}</span></button><button data-is="ulasim" data-v="1"><b>${KARE[y].ad}, oraya geç</b><span>${kareDurum(y)}${y < i.poz ? ' Başlangıç’tan geçer, maaşını alır.' : ''}</span></button></div>`, '', 1); }
    if (i.tip === 'zarf') return zarfPen(i, kr);
    if (i.tip === 'artirma') {
      AR = AR && AR.poz === i.poz ? AR : { poz: i.poz, kim: null, f: 0 };
      return pen(yerBas(i.poz), ...kr, `<p class="buyuk">Açık artırma</p><p class="not">Teklifleri masada verin, ₺10 ile başlar. Liste fiyatı ${tl(KARE[i.poz].fiyat)}. Kazananı ve fiyatı gir.</p>
        <div class="secim">${M.kalan(S).map(x => `<button class="sec" data-is="ar-kim" data-v="${x}" aria-pressed="${AR.kim === x}" ${M.alamaz(S, x, i.poz) ? 'disabled' : ''}>${pul(x, 1)}${ad(x)} <span class="para">${M.alamaz(S, x, i.poz) ? 'piyonu alamaz' : tl(S.o[x].para)}</span></button>`).join('')}</div>
        <div class="teklif"><input class="alan1" id="arf" inputmode="numeric" maxlength="6" aria-label="Kazanan fiyat" placeholder="Fiyat" value="${AR.f || ''}">${[10, 50, 100].map(x => `<button data-is="ar-ekle" data-v="${x}">+${x}</button>`).join('')}</div>`,
        `<button class="dugme" data-is="ar-sat">Kazananı onayla</button><button class="dugme ikinci" data-is="ar-yok">Kimse almadı</button>`, 1);
    }
    if (i.tip === 'kart') {
      const c = KART[i.deste][i.no], sn = i.deste === 'sans', t = c.ode || c.herkese && c.herkese * (M.kalan(S).length - 1) || 0, eksik = t - S.o[S.sira].para;
      return pen(sn ? 'Şans' : 'Kamu Fonu', sn ? '#DD7A22' : '#2C5FB8', sn ? '#1F1408' : '#fff', `<p class="buyuk">${c.y}</p>${kartIs(c)}${eksik > 0 ? `<p class="uyari">${tl(eksik)} eksik, sonraki pencerede tamamlanacak.</p>` : ''}`, tamamD('kart'), 1);
    }
    if (i.tip === 'kamuZar') return pen(yerBas(i.poz), ...kr, `<p class="buyuk">Sahibi ${ad(M.kimin(S, i.poz))}. Kira için zar atılacak, toplamın ${i.kat} katı ödenecek.</p>${zarli ? '' : '<p class="not">Zar telefonundan atılıyor.</p>'}`, `<button class="dugme${zarli ? '' : ' ikinci'}" data-is="kamuZar">${zarli ? 'Zar at' : 'Buradan at'}</button>`, 1);
    if (i.tip === 'ode') {
      const t = M.borc(i), p = S.o[i.kim], eksik = t - p.para, bas = i.poz !== undefined ? yerBas(i.poz) : i.neden.split(' (')[0];
      if (eksik > 0) {
        const en = M.enCok(S, i.kim), batti = en < t, varlik = en > p.para;
        return pen(bas, ...kr, `<p class="buyuk">${kacis(odeMetni(i))}</p><p class="not">${kacis(kiraNeden(i))}</p><p class="uyari">${tl(eksik)} eksik. ${!varlik ? 'Satacak ya da ipotek edecek bir şeyi kalmadı.' : batti ? `Her şeyini satıp ipotek etse eline ${tl(en)} geçer, borca yetmiyor.` : `Ev satıp ipotek ederse eline en çok ${tl(en)} geçer, borcu ödeyebilir.`}</p>`,
          `<div class="sira2">${varlik ? '<button class="dugme ikinci dar" data-is="p-tapu">Ev sat, ipotek et</button>' : ''}<button class="dugme ikinci dar" data-is="p-takas">Takas yap</button></div>${batti ? '<button class="dugme tehlike dar" data-is="p-iflas">İflas et</button>' : ''}`, 1);
      }
      return pen(bas, ...kr, i.kalem.map(k => hareket(i.kim, k.kime, k.tutar)).join('') + `<p class="not">${kacis(kiraNeden(i))}</p>`, tamamD('ode'), 1);
    }
    return '';
  }
  // Bir kareye gelmenin sonucu, tek cümle
  function kareDurum(p) {
    const k = KARE[p], m = S.m[p]; if (!k.fiyat) return k.tip === 'vergi' ? M.oz(S, S.sira).vergi === 0 ? 'Kedi vergi ödemez.' : `Vergi ${tl(k.tutar * (M.oz(S, S.sira).vergi || 100) / 100)}.` : k.tip === 'kart' ? 'Kart çekilir.' : k.tip === 'kodeseGir' ? 'Kodese girer.' : k.tip === 'otopark' ? S.otopark ? `Biriken ${tl(S.otopark)} onun olur.` : 'İşlem yok.' : p === 0 ? 'Maaş alınır.' : 'İşlem yok.';
    if (!m) return M.alamaz(S, S.sira, p) ? 'Boş ama piyonu alamaz, artırmaya çıkar.' : `Boş, fiyatı ${tl(M.tapuFiyat(S, S.sira, p))}.`; if (m.s === S.sira) return 'Kendi yeri, ödeme yok.'; if (m.ip) return 'İpotekli, kira yok.';
    if (M.kr(S).hapiskira && S.o[m.s].kodes) return `${ad(m.s)} kodeste, kira yok.`; if (!M.haberKat(S, p)) return 'Haber yüzünden kira yok.'; if (!M.oderKat(S, S.sira, p)) return `${ad(m.s)} sahibi, gemi kira ödemez.`;
    return `${ad(m.s)} sahibi, kira ${k.tip === 'kamu' ? `zarın ${(M.tamSet(S, m.s, 'kamu') ? 10 : 4) * M.oderKat(S, S.sira, p)} katı` : tl(M.kiraOde(S, S.sira, p, 0))}.`;
  }

  // ── Kapalı zarf: teklifler sırayla gizlice yazılır. ZF: yazılmakta olan { key, v }, bura: kasa kendi telefonundan yazıyor
  let ZF = { key: '', v: '', bura: false };
  const zfKey = i => `${S.hamle}-${i.poz}-${i.tur}-${i.i}`;
  // o: { ad, piyon, para, yer, f, esit, n, top }. Hem kasa penceresinde hem zar telefonunda aynı tuş takımı
  function zarfGovde(o, buyuk) {
    if (ZF.key !== o.key) { ZF.key = o.key; ZF.v = ''; }
    return `${buyuk ? '' : `<p class="buyuk">${kacis(o.ad)} teklifini yazsın</p>`}<p class="zfBilgi">${o.esit ? `En yüksek teklif eşit çıktı: ${tl(o.esit)}. Yalnız eşit kalanlar yeniden yazıyor. ` : ''}Liste fiyatı ${tl(o.f)}, ${o.en > 10 ? `tek katılan olduğu için en az ${tl(o.en)} yazabilir, ` : ''}elinde ${tl(o.para)} var.</p>
      <output class="zfV" aria-live="polite">${ZF.v ? tl(+ZF.v) : '₺'}</output>
      <div class="zfT">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-is="zf-t" data-v="${n}">${n}</button>`).join('')}<button data-is="zf-sil" class="zfS">Sil</button><button data-is="zf-t" data-v="0">0</button><button data-is="zf-tamam" class="zfO">Tamam</button></div>
      <button class="dugme ikinci dar" data-is="zf-yok">Teklif vermiyorum</button>`;
  }
  const zfVeri = i => { const k = i.aday[i.i]; return { key: zfKey(i), ad: S.o[k].ad, para: S.o[k].para, f: KARE[i.poz].fiyat, esit: i.esit || 0, en: M.zarfEn(i) }; };
  const zfListe = i => i.herkes.slice().sort((a, b) => i.t[b] - i.t[a]).map(x => [S.o[x].ad, piyonu(S.o[x], x), i.t[x], x === i.son.kim ? 1 : 0, S.o[x].renk]);
  const zfListeH = L => `<ul class="zfL">${L.map(q => `<li class="${q[3] ? 'aldi' : ''}">${pulCiz(q[1], q[4], 1)}<span>${yaziAl(q[0], 20)}</span><b>${+q[2] ? tl(+q[2]) : 'yok'}</b></li>`).join('')}</ul>`;
  function zarfPen(i, kr) {
    if (i.son) { const k = i.son.kim; return pen(yerBas(i.poz), ...kr, (k === null ? '<p class="buyuk">Kimse teklif vermedi, tapu kasada kalıyor.</p>' : hareket(k, 'kasa', i.son.tutar) + yapilacak([k === S.kasaci ? 'Tapuyu kendine al' : `Tapuyu ${ye(S.o[k].ad)} ver`])) + (i.son.kura ? '<p class="not">Teklifler hep eşit çıktı, kura çekildi.</p>' : '') + zfListeH(zfListe(i)), tamamD('zarfTamam'), 1); }
    if (zarli || ZF.bura) return pen(`${KARE[i.poz].ad}<small>Kapalı zarf</small>`, ...kr, zarfGovde(zfVeri(i)), '', 1);
    return pen(`${KARE[i.poz].ad}<small>Kapalı zarf</small>`, ...kr, `<p class="buyuk">${ad(i.aday[i.i])} teklifini zar telefonunda yazıyor.</p>${i.esit ? `<p class="not">En yüksek teklif eşit çıktı: ${tl(i.esit)}. Yalnız eşit kalanlar yeniden yazıyor.</p>` : ''}<ul class="zfL">${i.aday.map((x, n) => `<li>${pul(x, 1)}<span>${ad(x)}</span><b>${n < i.i ? 'yazdı' : n === i.i ? 'yazıyor' : 'sırada'}</b></li>`).join('')}</ul>`, '<button class="dugme ikinci" data-is="zf-bura">Teklifleri buradan yaz</button>', 1);
  }
  const zfGoster = () => document.querySelectorAll('.zfV').forEach(e => { e.textContent = ZF.v ? tl(+ZF.v) : '₺'; });
  function zfGonder(t) {
    if (gorev === 'zar') return tZarf(t); const e = M.zarfYaz(kopya(S), t); if (e) return soyle(e); git(() => M.zarfYaz(S, t));
  }

  // ── Şehir haberi: önce son dakika ekranı, sonra kasanın yapacağı işler
  let HG = null, hbSes = null; // HG: tek telefonda okunup geçilen haberin sırası
  const bitenVar = () => !!(S.haber.biten && S.haber.biten.length); // önce sona erenler, sonra yeni haber
  const haberVeri = () => bitenVar() ? S.haber.biten.map(h => ({ k: h.k, b: HABER[h.k].bb, m: haberDol(h, HABER[h.k].bm) })) : S.haber.ak.map(h => ({ k: h.k, b: HABER[h.k].b, m: haberDol(h, HABER[h.k].m) }));
  const haberIsi = () => S.haber.ak.some(h => ['deprem', 'emlak', 'bayram'].includes(h.k) || h.k === 'ipotek' && h.L.length || h.k === 'af' && h.L.length);
  const haberAl = L => Array.isArray(L) && L.length > 0 && L.length < 3 && L.every(h => h && HABERC.var(h.k)) ? L : null;
  function haberGovde(L, key, bt) {
    if (hbSes !== key) { hbSes = key; setTimeout(() => haberSes(!bt && L.some(h => h.k === 'deprem'), bt), 60); }
    const kayan = L.map(h => yaziAl(h.b, 60)).join(' <i></i> ');
    return `<div class="hbKutu${bt ? ' bitti' : ''}${L.length > 1 ? ' iki' : ''}${L.some(h => h.k === 'deprem') ? ' sars' : ''}" aria-live="assertive"><header class="hbBas"><b>${bt ? 'Sona erdi' : 'Son dakika'}</b><span>Şehir haberleri</span></header>
      ${L.map(h => `<article class="hbH"><div class="hbR">${HABERC.resim(h.k)}</div><h1>${yaziAl(h.b, 60)}</h1><p>${yaziAl(h.m, 220)}</p></article>`).join('')}
      <div class="hbKay" aria-hidden="true"><p>${Array(4).fill(kayan).join(' <i></i> ')}</p></div></div>`;
  }
  function haberSes(sert, bt) {
    if (!ayar.ses) return;
    try { ac = ac || new AudioContext(); ac.resume(); const t = ac.currentTime;
      if (sert) for (let i = 0; i < 26; i++) tik(i * .055, 2.4 * (1 - i / 30), 70 + Math.random() * 60);
      (bt ? [[1047, 0], [784, .2]] : [[784, 0], [784, .16], [1047, .32]]).forEach(([f, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + d); g.gain.linearRampToValueAtTime(.05, t + d + .01); g.gain.exponentialRampToValueAtTime(.001, t + d + (d > .3 ? .5 : .13)); o.connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + .52); });
    } catch (e) {}
  }
  const haberKey = () => `${S.id}-${S.haber.say}${bitenVar() ? 'b' : ''}`;
  const haberEkrani = () => zarli ? `<main class="ekran tam hbE">${ustCubuk()}${haberGovde(haberVeri(), haberKey(), bitenVar())}<button class="dugme" data-is="haberGec">Devam</button></main>`
    : `<main class="ekran hamle">${ustCubuk()}<h1>${bitenVar() ? 'Sona erdi' : 'Şehir haberi'}</h1>${haberVeri().map(h => `<p><b>${h.b}.</b> ${kacis(h.m)}</p>`).join('')}${masaListe()}</main>`;
  function haberPen() {
    if (zarli && (bitenVar() || HG !== S.haber.say)) return '';
    if (bitenVar()) return pen('Sona erdi', '#1A6F40', '#fff', haberVeri().map(v => `<p class="buyuk">${v.b}</p><p>${kacis(v.m)}</p>`).join('<hr class="hbAra">') + '<p class="not">Tamam’a basınca yeni haber çıkacak.</p>', tamamD('haberTamam'), 1);
    const L = S.haber.ak.map((h, n) => {
      const v = haberVeri()[n]; let ic = '';
      if (h.k === 'deprem') ic = yapilacak(['Tahtadaki bütün evleri ve otelleri kasaya topla', `Kasaya ${h.ev} ev ve ${h.otel} otel dönüyor`]);
      else if (h.k === 'emlak') ic = `<p class="alirsa">Herkesten al, ${M.kr(S).otopark ? 'otoparka' : 'kasaya'} koy:</p><ul class="zfL">${h.L.map(([i, t]) => `<li>${pul(i, 1)}<span>${ad(i)}${S.o[i].para < t ? ' (parası yetmiyor, sonra tamamlanacak)' : ''}</span><b>${tl(t)}</b></li>`).join('')}</ul><p class="not">Toplam ${tl(h.L.filter(([i, t]) => S.o[i].para >= t).reduce((a, x) => a + x[1], 0))}</p>`;
      else if (h.k === 'bayram') { const D = M.kalan(S).filter(x => x !== h.kim); ic = S.o[h.kim].para < 50 * D.length ? `<p class="uyari">${ad(h.kim)} toplam ${tl(50 * D.length)} verecek, parası yetmiyor. Sonraki pencerede tamamlanacak.</p>` : D.map(x => hareket(h.kim, x, 50, [[50, 1]])).join(''); }
      else if (h.k === 'ipotek' && h.L.length) ic = `<p class="alirsa">Bu tapuları düz çevir, para alma:</p><div class="secim">${h.L.map(p => `<span class="mulk" style="--c:${renk(p)};min-height:0">${KARE[p].ad} (${ad(S.m[p].s)})</span>`).join('')}</div>`;
      else if (h.k === 'af' && h.L.length) ic = yapilacak([`${h.L.map(ad).join(', ')} kodesten bedava çıkıyor`]);
      else if (h.k === 'muzayede') ic = '<p class="not">Tamam’a basınca teklifler sırayla yazılacak.</p>'; else ic = '<p class="not">Bir sonraki habere kadar geçerli, hesabı uygulama yapar.</p>';
      return `<p class="buyuk">${v.b}</p><p>${kacis(v.m)}</p>${ic}`;
    });
    return pen('Son dakika', '#C22A33', '#fff', L.join('<hr class="hbAra">'), tamamD('haberTamam'), 1);
  }
  const haberBitir = () => { if (git(() => M.haberTamam(S)) && zarli && S.asama === 'zar') isimGoster(); };

  // KO: kendi başlatılan işlemin (ev, ipotek, takas, kefalet, artırma) kasa onayı: { ic, fn }
  const kasaPenEl = $('#kasaPen'), onayPenEl = $('#onayPen'); let KO = null, penIc = '', penZaman = 0;
  function kasaPenCiz() {
    const ic = gorev === 'kasa' && S && !Z && !donuyor ? S.dagit && S.asama === 'ilk' ? dagitPen() : S.asama === 'hamle' ? islemPen() : S.asama === 'haber' ? haberPen() : S.asama === 'cark' ? carkPen() : '' : '';
    if (!ic) { penIc = ''; if (kasaPenEl.open) kasaPenEl.close(); return; }
    if (ic !== penIc) { const od = document.activeElement && document.activeElement.id === 'arf'; kasaPenEl.innerHTML = ic; penIc = ic; penZaman = performance.now(); kasaPenEl.scrollTop = 0; if (od && $('#arf')) $('#arf').focus(); }
    if (!kasaPenEl.open) { kasaPenEl.showModal(); kasaPenEl.focus(); if (P && panel.open) { panel.close(); panel.showModal(); } }
  }
  function sor(b, r, ic, fn, tamam) {
    KO = { fn }; onayPenEl.innerHTML = pen(b, r[0], r[1], ic, `${tamamD('ko-tamam', tamam)}<button class="dugme ikinci" data-is="ko-vaz">Vazgeç</button>`); penZaman = performance.now();
    if (!onayPenEl.open) onayPenEl.showModal(); onayPenEl.focus(); onayPenEl.scrollTop = 0;
  }
  function koKapat() { KO = null; if (onayPenEl.open) onayPenEl.close(); }
  onayPenEl.addEventListener('close', () => { if (!onayPenEl.open) { KO = null; onayPenEl.innerHTML = ''; } });
  // Kasa penceresi geri tuşuyla kapanmaz; tarayıcı kapatırsa yeniden açılır
  kasaPenEl.addEventListener('cancel', e => e.preventDefault());
  kasaPenEl.addEventListener('close', () => { if (!kasaPenEl.open && !donuyor) kasaPenCiz(); });
  // Yeni açılan pencereye aynı dokunuşla yanlışlıkla basılmasın
  for (const e of [kasaPenEl, onayPenEl]) e.addEventListener('click', o => { if (o.isTrusted && performance.now() - penZaman < 450) o.stopPropagation(); }, true);
  // Ev, otel, ipotek değişikliğinin kasa özeti: önceki S, taslak D
  function yapiSor(D, kim, fn) {
    const L = [], fark = D.o[kim].para - S.o[kim].para; let evV = 0, otV = 0;
    for (const x of M.mulkler(S, kim)) { const a = S.m[x], b = D.m[x]; if (!b) continue; const e = (n, k) => (n === 5 ? 0 : n) - (k === 5 ? 0 : k), o = (n, k) => (n === 5) - (k === 5); evV += e(b.ev, a.ev); otV += o(b.ev, a.ev);
      if (a.ev !== b.ev) L.push(`${KARE[x].ad}: ${a.ev === 5 ? 'otel' : a.ev ? a.ev + ' ev' : 'boş'} → ${b.ev === 5 ? 'otel' : b.ev ? b.ev + ' ev' : 'boş'}`);
      if (a.ip !== b.ip) L.push(`${KARE[x].ad} tapusunu ${b.ip ? 'ters çevir, ipotekli' : 'düz çevir, ipotek kalktı'}`); }
    const ver = [evV > 0 && `${evV} ev`, otV > 0 && `${otV} otel`].filter(Boolean), al = [evV < 0 && `${-evV} ev`, otV < 0 && `${-otV} otel`].filter(Boolean);
    if (ver.length) L.push(`Kasadan ${ver.join(', ')} ver`); if (al.length) L.push(`Kasaya ${al.join(', ')} geri al`);
    sor('Ev, otel, ipotek', ['#1F2E63', '#fff'], (fark > 0 ? hareket('kasa', kim, fark) : fark < 0 ? hareket(kim, 'kasa', -fark) : '<p class="buyuk">Para alışverişi yok.</p>') + yapilacak(L), fn);
  }
  function takasSor(t, fn) {
    const L = [], yol = (d, a, b) => d.forEach(x => L.push(`${KARE[x].ad} tapusu: ${kacis(M.den(S.o[a].ad))} ${ye(S.o[b].ad)}${S.m[x].ip ? ', ipotekli' : ''}`)), fz = d => d.reduce((s, x) => s + (S.m[x].ip ? M.ipotekFaiz(x) : 0), 0), net = t.ap - t.bp;
    yol(t.am, t.a, t.b); yol(t.bm, t.b, t.a); if (t.ak) L.push(`Kodesten çıkış kartı ${ye(S.o[t.b].ad)}`); if (t.bk) L.push(`Kodesten çıkış kartı ${ye(S.o[t.a].ad)}`);
    const fa = fz(t.bm), fb = fz(t.am);
    sor('Takas', ['#1F2E63', '#fff'], (net > 0 ? hareket(t.a, t.b, net) : net < 0 ? hareket(t.b, t.a, -net) : '') + (fa ? hareket(t.a, 'kasa', fa) : '') + (fb ? hareket(t.b, 'kasa', fb) : '') + (net || fa || fb ? '' : '<p class="buyuk">Para alışverişi yok.</p>') + yapilacak(L) + (fa || fb ? '<p class="not">Kasaya ödenen, devralınan ipoteğin yüzde 10 faizi.</p>' : ''), fn);
  }
  // Nakdin yanında toplam varlık: nakit, tapular ve yapılar (sosyal yardımda bakılan tutar)
  const varlik_ = i => `<small class="varlik">(${tl(M.servet(S, i))})</small>`;
  const masaListe = () => `<ul class="masaListe">${S.o.map((o, i) => `<li>${pul(i, 1)}<span class="ad${o.iflas ? ' cikti' : ''}">${ad(i)}${i === S.kasaci ? `<em class="kasaIm" aria-label="kasayı tutuyor">${IK.kasa}</em>` : ''}</span><span class="para">${o.iflas ? 'çıktı' : tl(o.para) + ' ' + varlik_(i)}</span></li>`).join('')}</ul>`;
  const cikti = o => o.ayrildi ? 'Oyundan ayrıldı' : 'İflas etti';
  function hamle() {
    const p = S.o[S.sira], bos = !S.is.length, i0 = S.is[0], yetmiyor = i0 && i0.tip === 'ode' && S.o[i0.kim].para < M.borc(i0), s = (S.tekrar || S.don) && !p.iflas ? S.sira : M.siradaki(S);
    return `<main class="ekran hamle">${ustCubuk()}${kasaBar()}${seritHtml(seritler())}
      <header class="kisi">${pul(S.sira)}<h1>${ad(S.sira)}</h1><span class="para">${tl(p.para)}</span></header>
      ${S.tekrar ? '<p class="ciftY sol">Çift geldi, tekrar atacak</p>' : p.iflas ? `<p class="ciftY sol battiY">${cikti(p)}</p>` : ''}
      ${hizNot(hizYazi(S))}${yolu()}
      ${S.olay.length ? `<ul class="olay" aria-live="polite">${S.olay.slice(-5).map(o => `<li>${kacis(o)}</li>`).join('')}</ul>` : ''}
      ${yetmiyor || S.o[M.aktif(S)].iflas ? '' : '<div class="sira2"><button class="dugme ikinci dar" data-is="p-tapu">Ev, otel, ipotek</button><button class="dugme ikinci dar" data-is="p-takas">Takas</button></div>'}
      ${masaListe()}
      ${S.otopark ? `<p class="not">Otoparkta biriken: ${tl(S.otopark)}</p>` : ''}
      </main><div class="alt"><button class="dugme" data-is="sonraki" ${bos ? '' : 'disabled'}>${S.don ? `${ad(s)} zar atacak` : S.tekrar ? `Çift geldi, ${ad(s)} tekrar atıyor` : `Sıra: ${ad(s)}`}</button></div>`;
  }

  // ── Zar ayrı telefondayken kasa: üstte atan, zar ve sıradaki
  function kasaBar() {
    const ilk = turda(), I = S[S.asama], bit = ilk && I.kazanan !== null;
    const atan = ilk ? bit ? I.kazanan : I.aday[I.i] : S.sira, son = ilk ? bit ? null : I.aday[I.i + 1] : S.asama === 'hamle' && (S.tekrar || S.don) ? S.sira : M.siradaki(S);
    const kisi = (b, i) => `<div><small>${b}</small>${i === null || i === undefined ? '<b>–</b>' : `${pul(i)}<b>${ad(i)}</b>`}</div>`;
    const z = S.asama === 'hamle' && S.zar;
    return `<section class="kbar">${kisi(bit ? S.asama === 'final' ? 'Kazanan' : 'Başlıyor' : 'Atan', atan)}<div class="kz"><small>Zar</small>${z ? `<span class="${z.length > 2 ? 'uc' : ''}">${miniler(z, zarli)}</span><b class="kt${zarli ? ' vtt' : ''}">${toplaY(z) || '–'}</b>` : `<b class="kb">${bit || S.asama === 'hamle' ? '–' : S.asama === 'zar' && S.o[S.sira].kodes && !S.kodesZar ? 'Önce seçim' : zarBagli() ? 'Bekleniyor' : 'Telefon bağlı değil'}</b>`}</div>${kisi('Sıradaki', son)}</section>`;
  }
  function donenBar() {
    const D = JSON.parse(H[H.length - 1]), I = D.asama === 'ilk' || D.asama === 'final' ? D[D.asama] : null, kim = I ? I.aday[I.i] : D.sira;
    return `<main class="ekran hamle">${ustCubuk()}<section class="kbar"><div><small>Atan</small>${pul(kim)}<b>${ad(kim)}</b></div><div class="kz"><small>Zar</small><b class="kb">Dönüyor</b></div><div></div></section>${masaListe()}</main>`;
  }
  // Zar ayrı telefondayken kasa: çark orada döner, sonuç burada hemen görünür
  function carkBekle() {
    const c = carkDurum(), k = c.adim ? S.cark.aday[c.kim] : null;
    return `<main class="ekran hamle">${ustCubuk()}<h1>Çarkıfelek</h1><p>${c.adim === 0 ? 'Üç tur bitti. Önce kişi çarkı çevrilecek.' : c.adim === 1 ? 'Şimdi tutar çarkı çevrilecek.' : 'Çark bitti.'}</p>${k === null ? '' : `<header class="kisi">${pul(k)}<h1>${ad(k)}</h1>${c.adim === 2 ? `<span class="para">${tl(M.CARK[c.n2])}</span>` : ''}</header>`}${masaListe()}</main>
      <div class="alt"><button class="dugme sakin gozB" data-is="gozat">Haritaya göz at</button>${c.adim < 2 ? '<button class="dugme sakin" data-is="cark">Çarkı buradan çevir</button>' : ''}</div>`;
  }
  async function carkCevir() {
    if (donuyor) return; const c = carkDurum(); if (c.adim > 1) return;
    if (!zarli) return void git(() => M.carkCevir(S));
    donuyor = true; try { if (yap(() => M.carkCevir(S))) { await carkAnim(c); ciz(); } } finally { donuyor = false; kasaPenCiz(); carkKur(); }
  }
  function kasaBekle() {
    if (donme) return donenBar();
    const ilk = turda(), I = S[S.asama], bit = ilk && I.kazanan !== null, kim = ilk ? bit ? I.kazanan : I.aday[I.i] : S.sira, p = S.o[kim];
    return `<main class="ekran hamle">${ustCubuk()}${kasaBar()}${seritHtml(seritler())}
      <header class="kisi">${pul(kim)}<h1>${ad(kim)}</h1><span class="para">${tl(p.para)}</span></header>
      ${ilk ? `<p>${bit ? turYazi().bit : I.esit ? 'Eşitlik var, yeniden atıyor' : turYazi().at}.</p><ul class="ilkler">${I.aday.filter(i => I.sonuc[i]).map(i => `<li>${pul(i, 1)}${ad(i)}<b>${I.sonuc[i]}</b></li>`).join('')}</ul>`
        : `${S.cift && !p.kodes ? '<p class="ciftY sol">Çift geldi, tekrar atıyor</p>' : ''}<p>${p.kodes ? S.kodesZar ? `Kodeste. Çift atarsa çıkar, ${hak(p)} hakkı var.` : 'Kodeste' : `Şu an yeri: <b>${KARE[p.poz].ad}</b>`}</p>${p.kodes && !S.kodesZar ? kodesSecim() : ''}<div class="sira2"><button class="dugme ikinci dar" data-is="p-tapu">Ev, otel, ipotek</button><button class="dugme ikinci dar" data-is="p-takas">Takas</button></div>${masaListe()}${S.otopark ? `<p class="not">Otoparkta biriken: ${tl(S.otopark)}</p>` : ''}`}
      </main><div class="alt">${bit ? turYazi().dugme : `${ilk ? '' : '<button class="dugme sakin gozB" data-is="gozat">Haritaya göz at</button>'}${!ilk && p.kodes && !S.kodesZar ? '' : '<button class="dugme sakin" data-is="zar">Zarı buradan at</button>'}`}${turDon()}</div>`;
  }

  // ── Pencereler
  const pBas = b => `<div class="pbas"><h2>${b}</h2><button class="simge" data-is="kapat" aria-label="Kapat">${IK.kapat}</button></div>`;
  function ac_(ad_, ek) { P = Object.assign({ ad: ad_ }, ek); panelCiz(); if (!panel.open) panel.showModal(); panel.focus(); panel.scrollTop = 0; }
  function kapat() { if (P && P.isler && P.isler.length) soyle('Onaylanmadı, değişiklik yapılmadı'); P = null; if (panel.open) panel.close(); }
  panel.addEventListener('close', () => { if (!panel.open) { if (P && P.isler && P.isler.length) soyle('Onaylanmadı, değişiklik yapılmadı'); P = null; panel.innerHTML = ''; } }); // olay gecikmeli gelir, yeni pencere açılmış olabilir
  panel.addEventListener('click', e => { if (e.target === panel) kapat(); });
  function panelCiz() { const y = panel.scrollTop; panel.innerHTML = PN[P.ad](); panel.scrollTop = y; }

  const kr_ = () => M.kr(S || { kural: ayar.kural });
  const PN = {
    // Seçimler önce taslakta birikir (P.isler), para ve tapular ancak Onayla ile değişir
    tapu() {
      const D = taslak(), kim = P.kim, T = M.mulkler(D, kim), y = M.yapi(D), para = D.o[kim].para, odeme = S.is[0] && S.is[0].tip === 'ode' && S.is[0].kim === kim ? M.borc(S.is[0]) : 0;
      const G = Object.keys(GRUP).filter(g => T.some(p => KARE[p].grup === g)), evAd = n => n === 5 ? 'Otel' : `${n} ev`;
      const deg = T.filter(p => S.m[p].ev !== D.m[p].ev || S.m[p].ip !== D.m[p].ip), fark = para - S.o[kim].para;
      return pBas('Ev, otel, ipotek') + `<div class="pic"><h3 class="kimS">${pul(kim, 1)}${ad(kim)}</h3><p><b class="para" style="font-size:24px">${tl(S.o[kim].para)}</b>${odeme ? ` <span class="${para < odeme ? 'uyari' : ''}">Borcu ${tl(odeme)}</span>` : ''}<br><span class="not">Kasada ${y.ev} ev ve ${y.otel} otel var. Kasaya satış ${M.kr(S).esit ? 'alış' : 'yarı'} fiyatına.</span></p>
        ${G.length ? '' : '<p>Henüz tapu yok.</p>'}
        ${G.map(g => {
          const hepsi = M.grupKare(g), benim = hepsi.filter(p => T.includes(p)), tam = benim.length === hepsi.length, arsa = KARE[hepsi[0]].tip === 'arsa', f = M.evFiyat(S, benim[0]), setsiz = M.kr(S).setsiz, yap_ = arsa && (tam || setsiz), dik = benim.filter(p => !D.m[p].ip);
          const yapili = yap_ && benim.some(p => D.m[p].ev), engel = yap_ ? benim.map(p => M.koyEngel(D, p)) : [];
          const eksik = hepsi.filter(p => !benim.includes(p)).map(p => { const s = M.kimin(S, p); return `${KARE[p].ad}${s === null ? ' (sahibi yok)' : ` (${ad(s)})`}`; });
          const enAz = yap_ && dik.length ? Math.min(...dik.map(p => D.m[p].ev)) : 0, birer = dik.filter(p => D.m[p].ev === enAz);
          return `<section class="grup" style="--c:${GRUP[g].renk}">${benim.map(p => {
            const m = D.m[p], o = S.m[p], ie = M.ipotekEngel(D, p), d1 = o.ev !== m.ev, d2 = o.ip !== m.ip;
            return `<div class="satir${d1 || d2 ? ' degisti' : ''}"><span class="ad">${KARE[p].ad}<small>${d1 ? `${evAd(o.ev)} yerine ${evAd(m.ev)}` : d2 ? m.ip ? 'İpotek edilecek' : 'İpotek kalkacak' : m.ip ? 'İpotekli, kira almaz' : arsa ? `Kirası ${tl(M.kira(D, p, 0))}` : ''}</small></span>
              ${yap_ ? `<span class="adim"><button data-is="sok" data-v="${p}" aria-label="${KARE[p].ad} yapı azalt" ${M.sokEngel(D, p) ? 'disabled' : ''}>−</button><output>${evAd(m.ev)}</output><button data-is="koy" data-v="${p}" aria-label="${KARE[p].ad} yapı ekle" ${M.koyEngel(D, p) ? 'disabled' : ''}>+</button></span>` : ''}
              ${(setsiz ? m.ev : yapili) ? '' : `<button class="bag" data-is="ipotek" data-v="${p}" ${ie ? 'disabled' : ''}>${d2 ? 'Geri al' : m.ip ? `İpoteği kaldır, ${tl(M.kaldirBedel(D, p))}` : `İpotek et, ${tl(M.ipotekDeger(p))}`}</button>`}</div>`;
          }).join('')}
          ${yap_ ? `<div class="satir"><span class="not" style="flex:1 1 40%">Alış ${tl(f)}, satış ${tl(M.satis(S, hepsi[0]))}${engel.every(Boolean) && enAz < 5 ? `. ${engel.find(e => e && !e.startsWith('Önce takımın') && !e.startsWith('Otel var')) || ''}` : ''}</span>${enAz < 5 && birer.length > 1 && !birerKoy(kopya(D), g, kim) ? `<button class="bag" data-is="birer" data-v="${g}">Hepsine birer ${enAz === M.esik(S) ? 'otel' : 'ev'}</button>` : ''}${yapili ? `<button class="bag" data-is="bosalt" data-v="${g}">Hepsini sat</button>` : ''}</div>` : ''}
          ${!tam && arsa ? `<p class="not">${setsiz ? 'Takım' : 'Ev'} için eksik: ${eksik.join(', ')}</p>` : ''}</section>`;
        }).join('')}</div>${deg.length ? `<div class="onayCubuk"><p><b>${fark < 0 ? `${tl(-fark)} ödeyecek` : fark > 0 ? `${tl(fark)} alacak` : 'Para değişmeyecek'}</b>, elinde ${tl(para)} kalacak.<br><span class="not">${deg.map(p => `${KARE[p].ad}: ${S.m[p].ev !== D.m[p].ev ? evAd(D.m[p].ev) : D.m[p].ip ? 'ipotek' : 'ipotek kalkar'}`).join(', ')}</span></p><div class="sira2"><button class="dugme ikinci" data-is="tp-vaz">Vazgeç</button><button class="dugme" data-is="tp-onay">Onayla</button></div></div>` : ''}`;
    },
    takas() {
      const t = P.t, yan = (k, o) => {
        const i = t[k], m = t[k + 'm'], T = M.mulkler(S, i);
        return `<section class="taraf"><h3>${pul(i, 1)}${ad(i)} veriyor</h3>
          ${T.length ? `<div class="secim">${T.map(p => `<button class="mulk" style="--c:${renk(p)}" data-is="tk-mulk" data-k="${k}" data-v="${p}" aria-pressed="${m.includes(p)}" ${M.takasUygun(S, p) ? '' : 'disabled'}>${KARE[p].ad}${S.m[p].ip ? ' (ipotekli)' : ''}</button>`).join('')}</div>` : '<p class="not">Tapusu yok.</p>'}
          <label class="tutar">Para, en çok ${tl(S.o[i].para)}<input class="alan1" data-tutar="${k}p" inputmode="numeric" maxlength="6" placeholder="0" value="${t[k + 'p'] || ''}"></label>
          ${S.o[i].kart.length ? `<button class="sec" style="justify-self:start;padding-left:14px" data-is="tk-kart" data-k="${k}" aria-pressed="${!!t[k + 'k']}">Kodesten çıkış kartı</button>` : ''}</section>`;
      };
      const diger = M.kalan(S).filter(x => x !== t.a);
      return pBas('Takas') + `<div class="pic"><h3 class="kimS">${pul(t.a, 1)}${ad(t.a)}</h3><p><b>Kiminle?</b></p><div class="secim">${diger.map(x => `<button class="sec" data-is="tk-kim" data-v="${x}" aria-pressed="${t.b === x}">${pul(x, 1)}${ad(x)}</button>`).join('')}</div>
        ${t.b === null ? '' : `${yan('a')}${yan('b')}<div id="tkson">${takasSon()}</div>`}</div>`;
    },
    menu() {
      return pBas('Menü') + `<div class="pic"><div class="menu">${zarli ? '' : '<button data-is="p-bag">Zar telefonu</button>'}<button data-is="g-zarli">Zar: ${zarli ? 'bu telefonda' : 'ayrı telefonda'}</button>${S && !turda() ? '<button data-is="gozat">Haritaya göz at</button>' : ''}${S ? `<button data-is="p-kasaci">Kasayı tutan: ${S.kasaci !== null && S.o[S.kasaci] ? ad(S.kasaci) : 'seçilmedi'}</button>` : ''}<button data-is="p-kayit">Oyunun kaydı</button>${S && M.kr(S).piyon ? '<button data-is="p-ozel">Piyon Özellikleri</button>' : ''}<button data-is="p-kural">Uygulanan kurallar</button><button data-is="p-gecmis">Geçmiş oyunlar</button><button data-is="ses">Zar sesi: ${ayar.ses ? 'açık' : 'kapalı'}</button>${S && !turda() ? '<button data-is="p-ayril">Oyundan ayrıl</button>' : ''}${S && S.asama !== 'final' ? '<button data-is="p-bitir">Oyunu bitir</button>' : ''}<button data-is="p-sil" class="uyari">Oyunu sil</button></div></div>`;
    },
    kasaci() {
      return pBas('Kasayı tutan') + `<div class="pic"><p>Kasa pencerelerinde yazılar kasayı tutan kişiye göre çıkar.</p><div class="secim">${S.o.map((o, x) => `<button class="sec" data-is="kc-sec" data-v="${x}" aria-pressed="${x === S.kasaci}">${pul(x, 1)}${ad(x)}</button>`).join('')}</div><button class="dugme" data-is="kapat">Tamam</button></div>`;
    },
    bag() {
      const v = zarBagli();
      return pBas('Zar telefonu') + `<div class="pic"><p class="buyukKod">${kodYaz(kod())}</p><p><b>${v ? 'Bağlı, zarlar iki telefonda birlikte görünür.' : BAG.hazir() ? 'Zar telefonu bekleniyor.' : 'İnternete bağlanılıyor.'}</b></p>
        <ol class="duz"><li>İkinci telefonda bu sayfayı açıp görev olarak Zar’ı seç.</li><li>Yukarıdaki kodu yaz. Telefon kodu hatırlar, bir daha sormaz.</li><li>Telefonu masanın ortasına koy.</li></ol><p class="not">İki telefonda da internet olsun, aynı wifi’da olmaları gerekmez. Bağlantı koparsa zar buradan da atılır.</p></div>`;
    },
    piyon() {
      const L = girisAdlar(), i = P.i;
      return pBas(`${kacis(L[i] || `${i + 1}. oyuncu`)} için piyon`) + `<div class="pic">${ayar.kural.piyon && ayar.kural.piyonOto ? '<p class="uyari">Piyon Özellikleri oto seçili, piyonları oyun başlarken sistem dağıtacak. Buradaki seçim man’da geçerli olur.</p>' : ''}<div class="pyIzgara${ayar.kural.piyon ? ' ozlu' : ''}">${PIYON.map((p, n) => { const s = ayar.piyon.indexOf(n), dolu = s >= 0 && s !== i && L[s]; return `<button data-is="py-sec" data-v="${n}" aria-pressed="${s === i}">${piyonResim(n)}<b>${p.ad}</b><small>${dolu ? kacis(L[s]) : ''}</small>${ayar.kural.piyon ? ozH(OZELLIK[n], 1) : ''}</button>`; }).join('')}</div><p class="not">Başkasındaki piyonu seçersen piyonlar yer değiştirir.</p></div>`;
    },
    masa() {
      const y = M.yapi(S); return pBas('Kimde ne var') + `<div class="pic"><p>Kasada kalan: <b>${y.ev} ev</b>, <b>${y.otel} otel</b></p>${S.o.map((o, i) => { const T = M.mulkler(S, i); return `<section class="taraf"><h3>${pul(i, 1)}${ad(i)}<span class="para" style="margin-left:auto">${o.iflas ? 'çıktı' : tl(o.para) + ' ' + varlik_(i)}</span></h3>${o.iflas ? '' : `<p class="not">${o.kodes ? 'Kodeste' : KARE[o.poz].ad}${o.kart.length ? `. Kodesten çıkış kartı: ${o.kart.length}` : ''}</p>${T.length ? `<div class="secim">${T.map(p => `<span class="mulk" style="--c:${renk(p)};min-height:0">${KARE[p].ad}${S.m[p].ip ? ' (ipotekli)' : S.m[p].ev === 5 ? ', otel' : S.m[p].ev ? `, ${S.m[p].ev} ev` : ''}</span>`).join('')}</div>` : ''}`}</section>`; }).join('')}${M.kr(S).otopark ? `<p class="not">Otoparkta biriken: ${tl(S.otopark)}</p>` : ''}</div>`;
    },
    ek() {
      const kutu = (k, y, b) => `<label class="ekGir">${y}<input class="alan1" data-kr="${k}" inputmode="numeric" maxlength="6" value="${ayar.kural[k] || ''}"><span>${b}</span></label>`;
      return pBas('Ek Kurallar') + `<div class="pic"><p>Açtıkların bu telefonda hatırlanır, oyun boyunca değişmez.</p><section class="kurallar">${KURALLAR.map(([k, a, e, y]) => `<div class="kuralK"><button class="kuralS" role="switch" data-is="kr-sec" data-v="${k}" aria-checked="${!!ayar.kural[k]}"><span><b>${a} <em class="${e.includes(KISA) ? 'kisa' : 'uzun'}">(${e})</em></b><small>${y}</small></span><i></i></button>${ayar.kural[k] ? k === 'sure' ? kutu('sureDk', 'Oyun süresi', 'dakika') : k === 'hedef' ? kutu('hedefTl', 'Hedef varlık', 'lira') : k === 'haber' ? kutu('haberTur', 'Haber aralığı', 'tur') : k === 'piyon' ? `<div class="otoman"><button role="switch" data-is="py-oto" aria-checked="${!ayar.kural.piyonOto}" aria-label="Dağıtım: ${ayar.kural.piyonOto ? 'oto' : 'man'}"><b class="${ayar.kural.piyonOto ? 'sec_' : ''}">Oto</b><i></i><b class="${ayar.kural.piyonOto ? '' : 'sec_'}">Man</b></button><p>${ayar.kural.piyonOto ? 'Oyun başlarken piyonları sistem rastgele dağıtır.' : 'İsim ekranında seçilen piyonlar aynen kalır.'}</p></div><details class="ozD"><summary>Sekiz piyonun özellikleri</summary>${ozHepsi()}</details>` : '' : ''}</div>`).join('')}</section><button class="dugme" data-is="kapat">Tamam</button></div>`;
    },
    ozel() { return pBas('Piyon Özellikleri') + `<div class="pic">${ozListe(M.kalan(S).map(i => [S.o[i].ad, piyonu(S.o[i], i), i]))}</div>`; },
    kayit() { return pBas('Oyunun kaydı') + `<div class="pic"><ul class="liste">${S.log.slice().reverse().map(l => `<li>${kacis(l)}</li>`).join('') || '<li>Henüz hamle yok.</li>'}</ul></div>`; },
    kural() {
      return pBas('Uygulanan kurallar') + `<div class="pic"><h3>Bu oyunda seçilenler</h3><ul class="secili">${KURALLAR.map(([k, a, e]) => `<li><b>${a}${k === 'sure' && kr_()[k] ? `, ${kr_().sureDk} dakika` : k === 'hedef' && kr_()[k] ? `, ${tl(kr_().hedefTl)}` : k === 'haber' && kr_()[k] ? `, ${kr_().haberTur || 3} turda bir` : k === 'piyon' && kr_()[k] ? kr_().piyonOto ? ', oto' : ', man' : ''} (${e})</b><span class="${M.kr(S || { kural: ayar.kural })[k] ? 'acik' : ''}">${M.kr(S || { kural: ayar.kural })[k] ? 'Açık' : 'Kapalı'}</span></li>`).join('')}</ul><h3>Her oyunda geçerli olanlar</h3><ul class="duz"><li>Başlangıçtan geçen de üstüne gelen de ₺200 alır.</li><li>Çift atan tekrar oynar, üst üste üçüncü çiftte kodese girer.</li><li>Kodesten kartla, ₺50 ödeyerek ya da çift atarak çıkılır. Çift için üç hak vardır, üçüncüde de gelmezse ₺50 ödenir ve atılan kadar ilerlenir. Çift atıp çıkan yeniden atmaz.</li><li>${kr_().hapiskira ? 'Kodesteki oyuncu kira alamaz.' : 'Kodesteki oyuncu kira almaya devam eder.'}</li><li>${kr_().zarf ? 'Alınmayan yer kapalı zarfa çıkar. Tapuyu almayan ya da alamayan katılamaz, teklif en az ₺10 olur. Tek kişi katılabiliyorsa en az liste fiyatının yarısını yazar. En yüksek teklif eşitse yalnız eşit kalanlar yeniden yazar.' : 'Alınmayan yer ₺10’dan açık artırmaya çıkar, almayan da teklif verebilir.'} Kimse istemezse kasada kalır.</li><li>Elektrik ve Sular İdaresi’nin kirası için ayrıca zar atılır. Sahibinin tek idaresi varsa 4 katı, ikisi de varsa 10 katı ödenir. Şans kartıyla gelince de böyledir.</li><li>Ev, otel, ipotek ve takas işlemini yalnız sırası gelen yapar. Takas, sırası gelenle seçtiği kişi arasında olur.</li><li>Evler aynı renkteki tapulara dengeli dikilir ve satılır. Kasada 32 ev, 12 otel vardır. Bitince alınamaz, geri dönenler yeniden alınabilir.</li><li>İpotekli yer kira almaz. Kaldırırken yüzde 10 faiz ödenir. İpotekli tapu el değiştirirse yeni sahibi yüzde 10 öder, aynı hamlede kaldırırsa faizi ikinci kez ödemez.</li><li>Parası yetmeyen ev satabilir, ipotek ve takas yapabilir. Oyuncular birbirine borç vermez. Bunlar da yetmezse iflas eder ve oyundan çıkar.</li><li>İflas edenin evleri ve otelleri kasaya döner, karşılığında kimseye para verilmez.</li><li>Bir oyuncuya batanın parası ve bütün tapuları ona geçer. Tapular ipotekli geçer, ipotek paralarını kasa alacaklıya öder. Yeni sahibi istediğini ipotek kaldırma parasıyla açar.</li><li>Kasaya batanın tapuları açık artırmaya çıkar. Herkese birden borçlu batarsa parası eşit paylaştırılır, tapuları kasaya döner ve yeniden alınabilir.</li><li>Oyundan ayrılan, kasaya batmış sayılır.</li><li>Oyun bitirilirken kalanlar sırayla zar atar, en yüksek atan kazanır. Tek kişi kaldıysa o kazanır.</li><li>Geri alınca aynı zar gelir, yeniden şans denenmez.</li></ul></div>`;
    },
    gecmis() {
      const L = P.L, d = { giris: 'Kayıtlar şimdilik bu telefonda. Supabase’e yazılması için ERP hesabınla gir.', ag: 'İnternet yok. Kayıtlar bağlantı gelince gönderilecek.', yetki: 'Bu hesap ERP üyesi değil, kayıtlar telefonda kalıyor.', hata: 'Sunucu kaydı kabul etmedi. Kayıtlar telefonda duruyor, sonra tekrar denenecek.' }[P.durum];
      const say = {}; (L || []).forEach(k => { say[k.kazanan] = (say[k.kazanan] || 0) + 1; });
      return pBas('Geçmiş oyunlar') + `<div class="pic">${!L ? '<p>Yükleniyor…</p>' : `${d ? `<p class="not">${d}</p>` : ''}
        ${P.durum === 'giris' ? `<form id="girisF" class="taraf"><input class="alan1" style="background:var(--buz)" name="e" type="email" autocomplete="username" placeholder="ERP e-postası" aria-label="ERP e-postası" required><input class="alan1" style="background:var(--buz)" name="p" type="password" autocomplete="current-password" placeholder="Şifre" aria-label="Şifre" required><button class="dugme dar">Giriş yap</button></form>` : ''}
        ${L.length ? `<p><b>Kazanma sayısı:</b> ${Object.entries(say).sort((a, b) => b[1] - a[1]).map(([a, n]) => `${kacis(a)} ${n}`).join(', ')}</p><ul class="liste">${L.map(k => `<li><b>${kacis(k.kazanan)} kazandı</b><br><span class="not">${new Date(k.bitti).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}, ${sureYaz(new Date(k.bitti) - new Date(k.basladi))}, ${k.hamle} hamle</span><br>${k.oyuncular.map(o => `${kacis(o.ad)} ${tl(o.servet)}`).join(', ')}</li>`).join('')}</ul>` : '<p>Biten oyun yok. İlk oyun bitince burada görünür.</p>'}`}</div>`;
    },
    iflas() {
      const i = S.is[0], p = S.o[i.kim]; return pBas(`${ad(i.kim)} iflas ediyor`) + `<div class="pic"><p>Borcu ${tl(M.borc(i))}, eline geçebilecek en çok ${tl(M.enCok(S, i.kim))}. Onaylanınca oyundan çıkar.</p>${cikisOzet(M.cikisPlan(S, i.kim, i))}<button class="dugme tehlike" data-is="iflasOnay">İflası onayla</button><button class="dugme ikinci" data-is="kapat">Vazgeç</button></div>`;
    },
    ayril() {
      const e = S.is.length ? M.ayrilEngel(S, S.sira) : null, k = P.kim;
      return pBas('Oyundan ayrıl') + `<div class="pic">${e ? `<p class="uyari">${e}.</p>` : `<p>Kim ayrılıyor?</p><div class="secim">${M.kalan(S).map(x => `<button class="sec" data-is="ayrilKim" data-v="${x}" aria-pressed="${x === k}">${pul(x, 1)}${ad(x)}</button>`).join('')}</div>${k === null ? '' : `${cikisOzet(M.cikisPlan(S, k, null))}<p>${M.kalan(S).length === 2 ? `Geriye bir kişi kaldığı için oyun biter, ${ad(M.kalan(S).find(x => x !== k))} kazanır.` : 'Diğerleri oynamaya devam eder.'}</p><button class="dugme tehlike" data-is="ayrilOnay">${ad(k)} oyundan ayrılsın</button>`}`}<button class="dugme ikinci" data-is="kapat">Vazgeç</button></div>`;
    },
    onay() { return pBas(P.bas) + `<div class="pic"><p>${P.soru}</p><button class="dugme ${P.kotu ? 'tehlike' : ''}" data-is="onayla">${P.evet}</button><button class="dugme ikinci" data-is="kapat">Vazgeç</button></div>`; }
  };
  // ── Ev, otel, ipotek taslağı: P.isler = [[işlem, kare ya da grup, kişi], ...]
  const kopya = D => JSON.parse(JSON.stringify(D));
  const isle1 = (D, [f, a, b]) => f === 'bosalt' ? M.bosalt(D, a, b) : M[f](D, a);
  function oynat(L) { const D = kopya(S); for (const i of L) { const e = isle1(D, i); if (e) return { e }; } return { D }; }
  function taslak() { const r = oynat(P.isler); if (r.D) return r.D; P.isler = []; soyle('Oyun değişti, seçimler sıfırlandı'); return kopya(S); }
  // Aynı arsada ters işlem, öncekini iptal eder: + sonra − para kaybettirmez
  function ekleL(L, f, p) {
    L = L.slice(); const g = KARE[p].grup, b = f === 'koy' ? L.findIndex(i => i[0] === 'bosalt' && i[1] === g) : -1; if (b >= 0) { L.splice(b, 1); return L; }
    const ters = { koy: 'sok', sok: 'koy', ipotek: 'ipotek' }[f]; let k = L.length - 1; while (k >= 0 && !(L[k][0] === ters && L[k][1] === p)) k--;
    if (k >= 0) L.splice(k, 1); else L.push([f, p]); return L;
  }
  function taslakDene(L) { const r = oynat(L); if (r.e) return soyle(r.e); P.isler = L; panelCiz(); }
  function birerKoy(D, g, kim) { const G = M.grupKare(g).filter(p => M.kimin(D, p) === kim && !D.m[p].ip), az_ = Math.min(...G.map(p => D.m[p].ev)); for (const p of G) if (D.m[p].ev === az_) { const e = M.koy(D, p); if (e) return e; } return null; }
  function takasSon() {
    const t = P.t, e = M.takasEngel(S, t), f = d => d.reduce((s, p) => s + (S.m[p].ip ? M.ipotekFaiz(p) : 0), 0), fa = f(t.bm), fb = f(t.am);
    const not = [fa ? `${ad(t.a)} ${tl(fa)} ipotek faizi öder.` : '', fb ? `${ad(t.b)} ${tl(fb)} ipotek faizi öder.` : ''].filter(Boolean).join(' ');
    return `${not ? `<p class="not" style="margin-bottom:8px">${not}</p>` : ''}<button class="dugme" style="width:100%" data-is="tk-yap" ${e ? 'disabled' : ''}>${e ? kacis(e) : 'Takası yap'}</button>`;
  }
  const sureYaz = ms => { const d = Math.max(1, Math.round(ms / 60000)), s = Math.floor(d / 60); return s ? `${s} saat ${d % 60} dakika` : `${d} dakika`; };

  // ── Sonuç
  function sonuc() {
    const R = S.sonuc, en = S.ugrak.indexOf(Math.max(...S.ugrak)), kr = S.o.map((o, i) => [o.kiraAl, i]).sort((a, b) => b[0] - a[0])[0];
    return `<main class="ekran sonuc"><h1>${ad(R[0].i)} kazandı</h1><p>${{ sure: 'Süre doldu, en varlıklı oyuncu kazandı. ', hedef: 'Servet hedefine ulaşıldı, en varlıklı oyuncu kazandı. ', iflas: 'İlk iflasla oyun bitti, en varlıklı oyuncu kazandı. ' }[S.bitNeden] || ''}${sureYaz(S.bitis - S.basla)}, ${S.hamle} hamle</p>
      <ol>${R.map(r => { const o = S.o[r.i], T = M.mulkler(S, r.i); return `<li>${pul(r.i)}<b>${ad(r.i)}</b><b>${o.iflas ? o.ayrildi ? 'ayrıldı' : 'iflas' : r.zar ? `Zar: ${r.zar}` : S.bitNeden ? tl(r.servet) : 'son kalan'}</b><small>${o.iflas ? '' : `Varlığı ${tl(r.servet)}, ${T.length} tapu. `}Kira aldı ${tl(o.kiraAl)}, verdi ${tl(o.kiraVer)}.</small></li>`; }).join('')}</ol>
      <p>En çok gelinen yer: <b>${KARE[en].ad}</b>, ${S.ugrak[en]} kez.${kr[0] ? ` En çok kira toplayan: <b>${ad(kr[1])}</b>.` : ''}</p>
      <div style="flex:1;min-height:20px"></div><div style="display:grid;gap:10px"><button class="dugme" data-is="yeni">Yeni oyun</button><button class="dugme ikinci" data-is="p-gecmis">Geçmiş oyunlar</button></div></main>`;
  }

  // ── Görev seçimi ve iki telefonun bağlantısı
  const kodYaz = k => k.slice(0, 3) + ' ' + k.slice(3);
  function kod() { let k = K.oku('mono_kod', null); if (!/^\d{6}$/.test(k)) { k = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000); K.yaz('mono_kod', k); } return k; }
  function gorevEkrani() {
    const s = (is, b, y, z) => `<button class="gorevSec" data-is="${is}"><b>${b}</b>${z ? `<span class="gorevZar">${mini(5)}${mini(3)}</span>` : ''}<span class="gorevY">${y}</span></button>`;
    return `<main class="ekran gorev"><h1>Bu telefon ne yapacak?</h1>
      ${s('g-kasa', 'Kasa', 'Para, tapular, evler ve kartlar. Zar ikinci telefonda atılır.')}
      ${s('g-kz', 'Kasa + Zar', 'Tek telefonla oynanır, zar da burada atılır.', 1)}
      ${s('g-zar', 'Zar', 'Masanın ortasında durur, kasaya bağlanır.', 1)}
      ${s('online', 'Online', 'Herkes kendi telefonunda, aynı tahtada oynar.')}</main>`;
  }

  // Kasa tarafı: oyunun zarla ilgili özetini yayınlar. z, sıradaki atışın sonucudur; zar telefonu beklemeden döndürebilsin diye önden gider
  let sonPing = 0;
  const zarBagli = () => Date.now() - sonPing < 10000;
  function ozet() {
    if (!S) return { kip: 'yok' };
    const o = S.id.slice(0, 8), i0 = S.is[0], p = S.o[S.sira], d = { oyun: o, say: S.r[3], son: i0 && i0.zar || S.zar, kim: p.ad, piyon: piyonu(p, S.sira), h: harOz(), st: seritler(), hz: i0 && i0.zar ? '' : hizYazi(S) };
    const kisi = i => { d.kim = S.o[i].ad; d.piyon = piyonu(S.o[i], i); };
    const at = (kip, alt, fn) => { const D = JSON.parse(JSON.stringify(S)); fn(D); return Object.assign(d, { kip, alt, ms: kip === 'kamu' && S.maas && S.maas.n === S.hamle ? { n: S.maas.n, t: S.maas.tutar, yar: S.maas.yar, bek: false } : null, anahtar: `${o}-${S.r[3]}-${kip}`, z: kip === 'kamu' ? D.is[0].zar : D.zar, hz: kip === 'zar' ? hizYazi(D) : '' }); };
    if (S.asama === 'ilk' && S.dagit) return Object.assign(d, { kip: 'dagit', son: null, g: { para: S.ilkPara, L: S.o.map((q, i) => [q.ad, piyonu(q, i)]), P: S.dagit === 'piyon' ? 1 : 0, T: S.dagit === 'tapu' ? S.tapuD.map(L => L.map(x => [KARE[x].ad, renk(x)])) : null } });
    if (turda()) {
      const I = S[S.asama], Y = turYazi(); if (I.kazanan !== null) { kisi(I.kazanan); return Object.assign(d, { kip: 'bilgi', son: null, alt: Y.bit, kutu: { b: 'Atılan zarlar', r: '#1F2E63', y: '#ffffff', m: I.aday.map(i => `${S.o[i].ad} ${I.sonuc[i]}`).join(', '), k: '' } }); }
      kisi(I.aday[I.i]); return at('ilk', I.esit ? 'Eşitlik var, yeniden atıyor' : Y.at, M.zarAt);
    }
    if (S.asama === 'zar' && p.kodes && !S.kodesZar) return Object.assign(d, { kip: 'secim', son: null, alt: 'Kodesten nasıl çıkacak?', yol3: kodesYazi(p).map((y, i) => [...y, i === 0 && !p.kart.length || i === 1 && p.para < KEFALET ? 1 : 0]) });
    if (S.asama === 'zar') return Object.assign(at('zar', p.kodes ? `Kodeste. Çift atarsa çıkar, ${hak(p)} hakkı var` : '', M.zarAt), { yer: p.kodes ? null : [KARE[p.poz].ad, renk(p.poz)], cift: !p.kodes && S.cift > 0, oz: ozSira(S.sira) });
    if (S.asama === 'haber') return Object.assign(d, { kip: 'haber', son: null, hb: haberVeri(), hk: haberKey(), bt: bitenVar() });
    if (S.asama === 'cark') { const c = carkDurum(); return Object.assign(d, { kip: 'cark', son: null, c, anahtar: `${o}-${S.r[3]}-cark${c.adim}` }); }
    if (S.asama === 'bitti') { kisi(S.sonuc[0].i); return Object.assign(d, { kip: 'bilgi', son: null, alt: 'Oyunu kazandı' }); }
    if (i0 && i0.tip === 'zarf') {
      const [r, y] = kareRenk(i0.poz), z = { b: KARE[i0.poz].ad, r, y, f: KARE[i0.poz].fiyat };
      if (i0.son) { if (i0.son.kim !== null) kisi(i0.son.kim); return Object.assign(d, { kip: 'zarfSon', son: null, alt: i0.son.kim === null ? 'Kimse teklif vermedi' : `${tl(i0.son.tutar)} ile aldı`, zs: { ...z, L: zfListe(i0), yok: i0.son.kim === null } }); }
      kisi(i0.aday[i0.i]); return Object.assign(d, { kip: 'zarf', son: null, anahtar: `${o}-zarf-${zfKey(i0)}`, zf: { ...z, ...zfVeri(i0) } });
    }
    if (i0 && i0.tip === 'gaz') return Object.assign(d, { kip: 'secim', alt: 'Arabanın hakkı var, 1 kare fazla gitsin mi?', yol3: [0, 1].map(e => { const y = (p.poz + i0.n + e) % 40; return [`${i0.n + e} kare: ${KARE[y].ad}`, cozHtml(kareDurum(y)), 0]; }) });
    if (i0 && (i0.tip === 'otobus' || i0.tip === 'ulasim')) { const t = n => (p.poz + n) % 40, sec = i0.tip === 'otobus' ? i0.sec.map(n => [`${n} kare: ${KARE[t(n)].ad}`, kareDurum(t(n)), 0]) : [[`${KARE[i0.poz].ad}, burada kal`, kareDurum(i0.poz), 0], [`${KARE[t(10)].ad}, oraya geç`, kareDurum(t(10)), 0]]; return Object.assign(d, { kip: 'secim', alt: i0.tip === 'otobus' ? 'Otobüs geldi, nerede insin?' : 'Ulaşım bugün bedava', yol3: sec.map(q => q.map(x => typeof x === 'string' ? cozHtml(x) : x)) }); }
    if (i0 && i0.tip === 'kamuZar') return Object.assign(at('kamu', 'Kira için zar atıyor', M.kamuZar), { kutu: kutu() });
    return Object.assign(d, { kip: 'bekle', kodes: p.kodes, alt: p.iflas ? cikti(p) : '', cift: S.tekrar, yol: S.yol.map(x => [yerAdi(x), renk(x)]), kutu: kutu(), ms: S.maas && S.maas.n === S.hamle && S.maas.kim === S.sira ? { n: S.maas.n, t: S.maas.tutar, yar: S.maas.yar, bek: !!(i0 && i0.tur === 'maas') } : null });
  }
  const cozHtml = x => { const e = document.createElement('textarea'); e.innerHTML = x; return e.value; };
  const yerAdi = x => x === 10 && S.o[S.sira].kodes ? 'Kodes' : KARE[x].ad;
  // Zar telefonunda gelinen yerin kutusu: b başlık, r/y renkler, m büyük yazı, k küçük yazı
  const maasKutu = (ad, t, yar) => ({ b: yar ? 'Sosyal devlet yardımı' : 'Başlangıç maaşı', r: '#C22A33', y: '#ffffff', m: `${M.ye(ad)} kasadan ${tl(t)} veriliyor`, k: yar ? 'Başlangıçtan geçti, varlığı en az olan o.' : 'Başlangıçtan geçti.' });
  function kutu() {
    const ks = S.is[0] && S.is[0].tip === 'kasa' ? S.is[0] : null, i = ks ? null : S.is[0], p = S.o[S.sira], kare = x => { const g = KARE[x].grup && GRUP[KARE[x].grup]; return { b: yerAdi(x), r: g ? g.renk : '#1F2E63', y: g ? g.yazi : '#ffffff' }; };
    if (i && i.tip === 'ez') return { ...kare(i.poz), m: `${p.ad} dinozorla bir evi yıktı`, k: `Orada ${S.m[i.poz].ev - 1 ? `${S.m[i.poz].ev - 1} ev kalıyor` : 'ev kalmıyor'}.` };
    if (i && i.tip === 'al' && M.alamaz(S, S.sira, i.poz)) return { ...kare(i.poz), m: `${p.ad} burayı alamaz`, k: OZELLIK[p.piyon].e };
    if (i && i.tip === 'al') return { ...kare(i.poz), m: `Sahibi yok, fiyatı ${tl(M.tapuFiyat(S, S.sira, i.poz))}`, k: KARE[i.poz].tip === 'kamu' ? 'Alırsa buraya gelen zar atar ve kira öder: tek idarede zarın 4 katı, iki idarede 10 katı.' : '' };
    if (i && i.tip === 'kamuZar') return { ...kare(i.poz), m: idareSay(M.kimin(S, i.poz)), k: `Şimdi kira için tekrar zar at. Örneğin 7 gelirse ${tl(7 * i.kat)} ödenir.` };
    if (i && i.tip === 'artirma') return { ...kare(i.poz), m: 'Açık artırmada', k: `Liste fiyatı ${tl(KARE[i.poz].fiyat)}` };
    if (i && i.tip === 'kart') return { b: i.deste === 'sans' ? 'Şans' : 'Kamu Fonu', r: i.deste === 'sans' ? '#DD7A22' : '#2C5FB8', y: i.deste === 'sans' ? '#1F1408' : '#ffffff', m: KART[i.deste][i.no].y, k: '' };
    if (i && i.tip === 'ode') return { ...kare(i.poz === undefined ? p.poz : i.poz), m: odeMetni(i), k: eksikYazi(i) || kiraNeden(i) };
    if (ks) return ks.tur === 'maas' ? maasKutu(p.ad, ks.tutar, ks.yar) : ks.tur === 'cift1' ? { b: 'Çift 1 ikramiyesi', r: '#6B3FA0', y: '#ffffff', m: `${M.ye(p.ad)} kasadan ${tl(ks.tutar)} veriliyor`, k: 'İki zarda da 1 geldi.' } : { ...kare(p.poz), m: `Biriken ${tl(ks.tutar)} ${M.nin(p.ad)}`, k: '' };
    if (S.asama === 'hamle' && S.zar && S.zar[2] === 6 && !S.don && !p.iflas) return { b: 'Dur', r: '#B02A24', y: '#ffffff', m: `${p.ad} hareket edemiyor`, k: `Sıra ${M.ye(S.o[M.siradaki(S)].ad)} geçiyor.` };
    if (p.iflas) { const n = S.olay.findIndex(o => /iflas etti|oyundan ayrıldı/.test(o)); return { b: cikti(p), r: '#B02A24', y: '#ffffff', m: S.olay[n] || cikti(p), k: n >= 0 && S.olay[n + 1] || '' }; }
    return { ...kare(p.poz), m: S.olay.length ? S.olay[S.olay.length - 1] : 'Burada işlem yok', k: '' };
  }
  const yayin = () => { if (gorev === 'kasa' && !zarli) BAG.gonder('durum', ozet()); };
  function kasaAl(tip, v) {
    if (tip === 'baglandi') yayin();
    else if (tip === 'ping') { const once = zarBagli(); sonPing = Date.now(); if (!once) bagGoster(); yayin(); }
    else if (tip === 'zarf') { const d = ozet(); if (d.kip !== 'zarf' || v.a !== d.anahtar || !Number.isInteger(v.t) || M.zarfYaz(kopya(S), v.t)) return yayin(); git(() => M.zarfYaz(S, v.t)); }
    else if (tip === 'at') {
      const d = ozet(); if (donuyor || !d.anahtar || v.a !== d.anahtar) return yayin();
      if (d.kip === 'cark') git(() => M.carkCevir(S)); else if (d.kip === 'kamu') git(() => M.kamuZar(S)); else zarAt(() => M.zarAt(S), 1);
    }
  }
  let bagOnce = false;
  function bagGoster() {
    const b = zarBagli(); document.body.classList.toggle('zarBagli', b); if (b === bagOnce) return; bagOnce = b;
    if (P && P.ad === 'bag') panelCiz();
    if (S && !zarli && !donme && (turda() || S.asama === 'zar')) uyg.querySelector('.kbar').outerHTML = kasaBar();
  }

  // Zar tarafı: T.d ekrandaki özet, T.gelen animasyon bitince işlenecek özet, T.benim bu telefondan atılan atışın anahtarı
  const T = { d: null, gelen: null, mesgul: false, benim: null, sonGelen: 0, bagli: false };
  const zarMi = z => Array.isArray(z) && z.length > 0 && z.length < 4 && z.every(n => Number.isInteger(n) && n > 0 && n < 7);
  const atilir = d => !!d && ['zar', 'ilk', 'kamu'].includes(d.kip) && zarMi(d.z);
  const cevrilir = d => !!d && d.kip === 'cark' && !!carkAl(d.c) && d.c.adim < 2;
  const tUst = `<div class="ustcubuk"><button class="bag koyu" data-is="g-degis">Görevi değiştir</button>`;
  const yenileDugme = `<button class="yenile" data-is="t-yenile" aria-label="Bağlantıyı yenile">${IK.yenile}</button>`;
  const yaziAl = (x, n) => kacis(String(x === undefined || x === null ? '' : x).slice(0, n)), renkAl = (r, y) => /^#[0-9a-f]{3,6}$/i.test(r) ? r : y;
  function tEkran() {
    const k = K.oku('mono_zar_kod', null), d = T.d;
    if (!k) return `<main class="ekran">${tUst}</div><form id="kodF" class="kodForm"><h1>Kasanın kodu</h1><p>Kasa telefonunda isim ekranının üstünde ya da zar simgesine dokununca yazar.</p><input class="alan1" name="k" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" aria-label="Kasanın 6 haneli kodu"><button class="dugme">Bağlan</button></form></main>`;
    if (!T.bagli || !d || d.kip === 'yok') return `<main class="ekran">${tUst}${yenileDugme}<button class="bag koyu" data-is="t-kod">Kodu değiştir</button></div><div class="bekle"><div class="bekleZar">${mini(5)}${mini(3)}</div><h1>${T.bagli ? 'Kasaya bağlı' : 'Kasa bekleniyor'}</h1><p>${T.bagli ? 'Oyun başlayınca sıradaki isim burada çıkar.' : `Kasa telefonunda uygulama açık ve görevi Kasa olsun. Aranan kod: <b>${kodYaz(k)}</b>`}</p></div></main>`;
    const ust = `${tUst}${yenileDugme}<button class="bag koyu" data-is="z-ses">Ses: ${ayar.ses ? 'açık' : 'kapalı'}</button></div>`, bas = isim(d.kim, d.piyon), st = seritHtml(Array.isArray(d.st) ? d.st : []);
    const q = d.kutu && typeof d.kutu === 'object' ? d.kutu : null, Y = Array.isArray(d.yol) ? d.yol.slice(-4).filter(Array.isArray) : [];
    const kutuH = q ? `<section class="tapu"><div class="serit" style="--c:${renkAl(q.r, '#1F2E63')};--y:${renkAl(q.y, '#fff')}">${yaziAl(q.b, 40)}</div><div class="govde"><p class="buyuk">${yaziAl(q.m, 200)}</p>${q.k ? `<p class="not">${yaziAl(q.k, 200)}</p>` : ''}</div></section>` : '';
    if (atilir(d)) return `<main class="ekran tam zarK${q ? ' sik' : ''}" data-is="t-at">${ust}${st}
      <header class="kimde" aria-live="polite">${bas}${d.cift ? '<p class="ciftY">Çift geldi, tekrar atıyor</p>' : d.z.length === 3 ? '<p class="hzVar">Hız zarı geldi</p>' : ''}${d.alt ? `<p>${kacis(d.alt)}</p>` : ''}${Array.isArray(d.yer) ? konum(yaziAl(d.yer[0], 40), renkAl(d.yer[1], '#fff')) : ''}${ozSatir(d.oz)}</header>${kutuH ? `<div class="kamuK">${kutuH}</div>` : ''}
      ${alanHtml('t-at', bosZ(d.z.length), false, 'Zara dokun')}</main>`;
    if (d.kip === 'haber') { const L = haberAl(d.hb); return `<main class="ekran tam zarK hbE" data-is="t-at">${ust}${L ? haberGovde(L, String(d.hk), !!d.bt) : ''}</main>`; }
    if (d.kip === 'zarf' && d.zf) { const f = d.zf; return `<main class="ekran tam zarK sik zfE">${ust}<div class="serit zfYer" style="--c:${renkAl(f.r, '#1F2E63')};--y:${renkAl(f.y, '#fff')}">${yaziAl(f.b, 40)}<small>Kapalı zarf</small></div><header class="kimde" aria-live="polite">${bas}<p>Teklifini yaz, kimseye gösterme</p></header>${zarfGovde({ ...f, key: String(f.key), f: +f.f, para: +f.para, esit: +f.esit || 0, en: +f.en || 10 }, 1)}</main>`; }
    if (d.kip === 'zarfSon' && d.zs) { const f = d.zs; return `<main class="ekran tam sonucK" data-is="t-at">${ust}<header class="kimde" aria-live="polite">${f.yok ? `<h1 class="zfYok">${kacis(d.alt)}</h1>` : `${bas}<p class="ciftY">${kacis(d.alt)}</p>`}</header><div class="orta"><section class="tapu"><div class="serit" style="--c:${renkAl(f.r, '#1F2E63')};--y:${renkAl(f.y, '#fff')}">${yaziAl(f.b, 40)}</div><div class="govde">${zfListeH((Array.isArray(f.L) ? f.L : []).slice(0, 6).filter(q => Array.isArray(q) && PIYON[q[1]] && RENK[q[4]]))}</div></section></div></main>`; }
    if (d.kip === 'dagit' && d.g && d.g.P && dagitAl(d.g)) return `<main class="ekran tam sonucK" data-is="t-at">${ust}<header class="kimde dgBas"><h1>Piyon özellikleri</h1></header><div class="orta">${ozListe(d.g.L.map((q, i) => [String(q[0]).slice(0, 20), q[1], i]), d.g.L.length > 4)}</div></main>`;
    if (d.kip === 'dagit') { const g = dagitAl(d.g); if (g && Array.isArray(d.g.T)) return `<main class="ekran tam sonucK" data-is="t-at">${ust}<header class="kimde dgBas"><h1>Tapular dağıtılıyor</h1><p>Herkes iki tapusunu alıp parasını kasaya ödüyor</p></header><div class="orta">${g.L.map((q, i) => `<section class="tapuVer"><h3>${pulCiz(q[1], i % 6, 1)}${yaziAl(q[0], 20)}</h3><div class="secim">${(Array.isArray(d.g.T[i]) ? d.g.T[i] : []).slice(0, 2).map(x => `<span class="mulk" style="--c:${renkAl(x[1], '#1F2E63')};min-height:0">${yaziAl(x[0], 40)}</span>`).join('')}</div></section>`).join('')}</div></main>`; return `<main class="ekran tam zarK sik" data-is="t-at">${ust}${g ? dagitGovde(g) : ''}</main>`; }
    if (d.kip === 'cark') { const c = carkAl(d.c); return c ? `<main class="ekran tam zarK sik" data-is="t-at">${ust}${carkGovde(c, 't-at', c.adim < 2)}</main>` : `<main class="ekran">${ust}</main>`; }
    if (d.kip === 'secim') return `<main class="ekran tam sonucK" data-is="t-at">${ust}${st}
      <header class="kimde" aria-live="polite">${bas}<p class="yer">${kacis(d.alt)}</p></header>
      <div class="orta kodesSec">${(Array.isArray(d.yol3) ? d.yol3 : []).slice(0, 3).filter(Array.isArray).map(y => `<div class="${y[2] ? 'kapali' : ''}"><b>${yaziAl(y[0], 40)}</b><span>${yaziAl(y[1], 200)}</span></div>`).join('')}</div>
      <p class="tAlt">Seçimini kasaya söyle</p></main>`;
    // Zar atıldı: isim üstte, yol ve gelinen yer ortada, zar altta
    return `<main class="ekran tam zarK sonucK" data-is="t-at">${ust}${st}
      <header class="kimde" aria-live="polite">${bas}${d.kip === 'bekle' && d.cift ? '<p class="ciftY">Çift geldi, tekrar atacak</p>' : ''}${d.alt ? `<p class="yer">${kacis(d.alt)}</p>` : ''}</header>
      <div class="orta">${Y.length > 1 ? `<ol class="yol">${Y.map(y => `<li style="--c:${renkAl(y[1], '#fff')}">${yaziAl(y[0], 40)}</li>`).join('')}</ol>` : ''}${kutuH}</div>
      ${zarMi(d.son) ? hizNot(d.hz) : ''}${zarMi(d.son) ? `<footer class="zarAlt">${miniler(d.son, 1)}<b class="vtt">${toplaY(d.son)}</b></footer>` : ''}</main>`;
  }
  const ZAR_BEKLE = 2000; // zar durduktan sonra harita açılana kadar
  async function tDondur(z, yurur, not) { T.mesgul = true; try { await zarAnim(z, yurur ? ZAR_BEKLE : 900, false, not); } finally { T.mesgul = false; } }
  async function tCark(c) { T.mesgul = true; try { await carkAnim(c); } finally { T.mesgul = false; } }
  async function tIsle(d) {
    if (T.mesgul) { T.gelen = d; return; }
    const o = T.d;
    if (T.benim && d.anahtar === T.benim) return; // kasa atışı daha işlemedi
    const benimdi = !!T.benim; T.benim = null;
    // Yalnız üstteki şerit değiştiyse (kalan dakika) ekran baştan çizilmez
    if (o && T.cizili && JSON.stringify({ ...o, st: 0 }) === JSON.stringify({ ...d, st: 0 })) { T.d = d; const e = uyg.querySelector('.hSerit'), y = seritHtml(Array.isArray(d.st) ? d.st : []); if (e && y && e.outerHTML !== y) e.outerHTML = y; return; }
    // Zar kasadan atıldıysa burada da dönsün
    if (!benimdi && T.cizili && atilir(o) && o.oyun === d.oyun && ((d.say - o.say) | 0) > 0 && zarMi(d.son)) await tDondur(d.son, o.kip === 'zar', o.hz);
    if (!benimdi && T.cizili && cevrilir(o) && o.oyun === d.oyun && ((d.say - o.say) | 0) > 0) await tCark(o.c);
    if (T.gelen) { d = T.gelen; T.gelen = null; }
    const ha = o && T.cizili && o.oyun === d.oyun && harAl(o.h), hb = ha && harAl(d.h), L = hb && bacak(ha, hb);
    if (L) {
      T.mesgul = true; let k = null; const basGec = L.some(([x, y]) => y < x && (y - x + 40) % 40 !== 37 && !(y === 10 && hb.p[hb.k][2])), ms = basGec && d.ms && Number.isInteger(d.ms.t) && !d.ms.bek ? d.ms : null;
      try {
        k = await harita(ha, hb, L, d.son, d.kim, hb.n > ha.n, d.hz);
        // Kasa maaşı animasyon sürerken ödediyse de burada önce maaş görünür, sonra gelinen yer
        if (k && ms) { T.d = { ...d, kip: 'bekle', alt: '', z: null, anahtar: null, yol: [], kutu: maasKutu(d.kim, ms.t, ms.yar) }; try { await haritadanCik(k); } catch (e) {} await bekle(2200); k = null; T.d = d; T.cizili = true; T.mesgul = false; const y = T.gelen; T.gelen = null; ciz(); if (y) return tIsle(y); return; }
      } finally { T.mesgul = false; }
      T.d = d; T.cizili = true; if (k) { try { await haritadanCik(k); } catch (e) {} }
      if (T.gelen) { const y = T.gelen; T.gelen = null; if (k) return tIsle(y); d = y; }
      if (k) return;
    }
    T.d = d; T.cizili = true;
    if (!atilir(d) && !az && document.startViewTransition && uyg.querySelector('.toplam.var')) { gecis().catch(() => {}); return; }
    ciz();
    if (atilir(d) && (!o || o.anahtar !== d.anahtar)) isimGoster(o && !atilir(o) && zarMi(o.son));
  }
  function zarAl(tip, v) {
    if (tip === 'baglandi') return BAG.gonder('ping');
    if (tip !== 'durum' || !v.kip) return;
    T.sonGelen = Date.now(); if (!T.bagli) { T.bagli = true; T.cizili = false; }
    if (v.kip !== 'yok') { v.kim = String(v.kim || '').slice(0, 20); v.alt = String(v.alt || '').slice(0, 60); v.hz = String(v.hz || '').slice(0, 140); if (!PIYON[v.piyon]) v.piyon = -1; }
    tIsle(v);
  }
  async function tAt() {
    const d = T.d; if (T.mesgul || T.benim || performance.now() < isimBitis) return;
    if (!atilir(d) && !cevrilir(d)) return soyle(d.kip === 'dagit' ? 'Kasa paraları dağıtıyor' : d.kip === 'cark' ? 'Kasa ödemeyi yapıyor' : d.kip === 'haber' ? 'Haberi kasa geçirir' : d.kip === 'zarfSon' ? 'Kasa tapuyu veriyor' : d.kip === 'bekle' ? 'Sırayı kasa geçirir' : d.kip === 'secim' ? 'Seçimi kasa girer' : 'Kasanın başlatması bekleniyor');
    const a = d.anahtar; T.benim = a; let n = 0;
    BAG.gonder('at', { a });
    const tt = setInterval(() => { if (T.benim !== a || T.gelen && T.gelen.anahtar !== a) return clearInterval(tt); if (++n > 12) { clearInterval(tt); T.benim = null; T.cizili = false; return; } BAG.gonder('at', { a }); }, 1000);
    if (cevrilir(d)) await tCark(d.c); else await tDondur(d.z, d.kip === 'zar', d.hz);
    if (T.gelen) { const y = T.gelen; T.gelen = null; tIsle(y); }
  }
  // Kapalı zarf teklifi kasaya gider; kasa işleyip sıradakine geçene kadar yeniden gönderilir
  function tZarf(t) {
    const d = T.d; if (T.benim || !d || d.kip !== 'zarf') return; const en = +d.zf.en || 10; if (t && t < en) return soyle(`Teklif en az ${tl(en)} olur`); if (t > +d.zf.para) return soyle(`Elinde ${tl(+d.zf.para)} var`);
    const a = T.benim = d.anahtar; let n = 0; ZF.v = ''; const e = uyg.querySelector('.zfV'); if (e) e.textContent = 'Yazıldı';
    BAG.gonder('zarf', { a, t }); const tt = setInterval(() => { if (T.benim !== a) return clearInterval(tt); if (++n > 12) { clearInterval(tt); T.benim = null; T.cizili = false; return; } BAG.gonder('zarf', { a, t }); }, 1000);
  }
  let sonYenile = 0;
  function tYenile() { sonYenile = Date.now(); T.benim = null; T.cizili = false; BAG.yenile(); }
  function baglantiKur() {
    sonPing = 0; T.bagli = T.cizili = false; T.d = T.gelen = T.benim = null;
    const k = K.oku('mono_zar_kod', null);
    if (gorev === 'kasa' && !zarli) BAG.ac(kod(), kasaAl); else if (gorev === 'zar' && k) BAG.ac(k, zarAl); else BAG.kapat();
  }
  function gorevSec(g, z) { gorev = g; if (z !== undefined) { zarli = z; K.yaz('mono_zarli', z); } K.yaz('mono_gorev', g); baglantiKur(); ciz(); scrollTo(0, 0); }
  setInterval(() => { if (gorev !== 'kasa' || !S || !S.sure) return; const e = uyg.querySelector('.hSerit'), y = seritHtml(seritler()); if (e && y && e.outerHTML !== y) e.outerHTML = y; }, 5000);
  setInterval(() => {
    if (gorev === 'kasa') bagGoster();
    else if (gorev === 'zar' && K.oku('mono_zar_kod', null)) {
      BAG.gonder('ping');
      // Kasa cevap vermiyorsa hat takılmış olabilir: kendiliğinden yeniden bağlan
      if (Date.now() - T.sonGelen > 7000 && Date.now() - sonYenile > 9000) { sonYenile = Date.now(); BAG.yenile(); }
      if (T.bagli && Date.now() - T.sonGelen > 10000 && !T.mesgul) { T.bagli = T.cizili = false; T.benim = null; ciz(); } }
  }, 2500);

  // ── Dokunuşlar
  const sayiAl = s => parseInt(String(s).replace(/\D/g, ''), 10) || 0;
  const git = (fn, ses) => {
    const once = zarli && S ? harOz() : null; if (!yap(fn, ses)) return false;
    const b = once && S && S.asama === 'hamle' ? harOz() : null, L = b && bacak(once, b); if (!L) { ciz(); return true; }
    donuyor = true; harita(once, b, L, S.zar, S.o[S.sira].ad, false, hizYazi(S)).then(k => k ? haritadanCik(k) : ciz()).finally(() => { donuyor = false; kasaPenCiz(); }); return true;
  };
  async function gecmisAc() { ac_('gecmis', { L: null }); const r = await K.liste(); if (P && P.ad === 'gecmis') { Object.assign(P, r); panelCiz(); } }
  const IS = {
    'z-basla'() { const L = adlariAl(); if (!L) return; ayarKaydet(); Z = { o: L.map((ad, renk) => ({ ad, renk, piyon: ayar.piyon[renk] })) }; zSira(0); scrollTo(0, 0); },
    online: () => g3.ONLINE.ac(), 'g-kasa': () => gorevSec('kasa', false), 'g-kz': () => gorevSec('kasa', true),
    'g-zarli'() { zarli = !zarli; K.yaz('mono_zarli', zarli); baglantiKur(); kapat(); ciz(); soyle(zarli ? 'Zar artık bu telefonda' : 'Zar artık ayrı telefonda'); },
    't-yenile'() { tYenile(); soyle('Kasaya yeniden bağlanılıyor'); },
    'py-ac': d => ac_('piyon', { i: +d.v }),
    'py-sec'(d) { const L = ayar.piyon, i = P.i, n = +d.v, s = L.indexOf(n); if (s >= 0) L[s] = L[i]; L[i] = n; ayarKaydet(); uyg.querySelectorAll('.pySec').forEach((b, x) => { b.innerHTML = pulCiz(L[x], x); }); masaCiz(); kapat(); }, 'g-zar': () => gorevSec('zar'), 'g-degis': () => gorevSec(null), 't-at': tAt, 't-kod'() { K.yaz('mono_zar_kod', null); baglantiKur(); ciz(); }, 'p-bag': () => ac_('bag'),
    'z-at': zAt, 'z-sonraki': () => zSira(Z.sira + 1), 'z-sil': d => zSil(+d.v), 'z-ses'() { ayar.ses = !ayar.ses; ayarKaydet(); ciz(); },
    'z-cik': () => ac_('onay', { bas: 'Ana sayfa', soru: 'Zar kısmı kapanacak. İsimler ana sayfada yazılı kalır.', evet: 'Ana sayfaya dön', fn() { Z = null; zKaydet(); ciz(); } }),
    basla, zar: () => zarAt(() => M.zarAt(S)), baslat: () => git(() => M.baslat(S)),
    'ks-sec'(d) { const i = +d.v; ayar.kasaci = ayar.kasaci === i ? null : i; ayarKaydet(); uyg.querySelectorAll('.kasaSec').forEach((b, x) => { b.setAttribute('aria-pressed', ayar.kasaci === x); b.disabled = ayar.kasaci !== null && ayar.kasaci !== x; }); },
    'py-oto'() { ayar.kural.piyonOto = !ayar.kural.piyonOto; ayarKaydet(); panelCiz(); const e = $('#pyNot'); if (e) e.textContent = pyNot(); }, 'p-ozel': () => ac_('ozel'),
    gaz: d => { if (git(() => M.gazSec(S, +d.v === 1))) scrollTo(0, 0); }, ezTamam: () => git(() => M.ezTamam(S), 1),
    'kr-sec'(d) { if (d.v === 'piyon' && !ayar.kural.piyon && girisAdlar().filter(Boolean).length < 3) return soyle('Piyon Özellikleri için önce en az üç isim yaz'); ayar.kural[d.v] = !ayar.kural[d.v]; ayarKaydet(); panelCiz(); const e = $('#ekSay'); if (e) e.textContent = acikYazi(); const pn = $('#pyNot'); if (pn) pn.textContent = pyNot(); const g = panel.querySelector(`[data-kr=${{ sure: 'sureDk', hedef: 'hedefTl', haber: 'haberTur' }[d.v] || 'x'}]`); if (g) { g.focus(); g.select(); } }, 'p-ek': () => ac_('ek'),
    otobus: d => { if (git(() => M.otobusSec(S, +d.v))) scrollTo(0, 0); }, ulasim: d => { if (git(() => M.ulasimSec(S, +d.v === 1))) scrollTo(0, 0); },
    haberGec() { if (bitenVar()) return haberBitir(); HG = S.haber.say; if (haberIsi()) kasaPenCiz(); else haberBitir(); }, haberTamam: haberBitir, zarfTamam: () => { ZF.bura = false; git(() => M.zarfTamam(S), 1); },
    'zf-t'(d) { if (T.benim && gorev === 'zar' || ZF.v.length > 5) return; ZF.v = String(+(ZF.v + d.v) || ''); zfGoster(); }, 'zf-sil'() { ZF.v = ZF.v.slice(0, -1); zfGoster(); }, 'zf-tamam'() { if (!ZF.v) return soyle('Tutarı yaz ya da teklif verme'); zfGonder(+ZF.v); }, 'zf-yok': () => zfGonder(0), 'zf-bura'() { ZF.bura = true; kasaPenCiz(); },
    'p-kasaci': () => ac_('kasaci'), 'kc-sec'(d) { const i = +d.v; S.kasaci = S.kasaci === i ? null : i; kaydet(); ciz(); },
    geri() { koKapat(); if (!H.length || donuyor) return; const sr = S.sure; S = JSON.parse(H.pop()); if (sr && S.sure) S.sure = sr; AR = null; HG = null; ZF.v = ''; kaydet(); ciz(); soyle('Son işlem geri alındı'); },
    kefalet: () => sor('Kodesten çıkış', ['#DD7A22', '#1F1408'], hareket(S.sira, M.havuz(S), KEFALET) + yapilacak([`${ad(S.sira)} sonra zar atıp ilerler`]), () => git(() => M.kefalet(S), 1)),
    cark: () => carkCevir(), carkTamam: () => { if (git(() => M.carkTamam(S), M.CARK[S.cark.n2] ? 1 : 0)) { if (zarli) isimGoster(); } },
    kasaTamam: () => git(() => M.kasaTamam(S), 1), dagit: () => git(() => M.dagitTamam(S), 1),
    'ko-tamam'() { const f = KO && KO.fn; koKapat(); if (f) f(); }, 'ko-vaz': () => koKapat(), cikisKarti: () => git(() => M.cikisKarti(S)), kodesZar: () => git(() => M.kodesZar(S)),
    al: () => git(() => M.al(S), 1), almadi: () => git(() => M.almadi(S)), ode: () => git(() => M.ode(S), 1),
    // Kartın ödemesi aynı pencerede gösterildi; para yetiyorsa tek dokunuşla işlenir
    kart: () => { const c = KART[S.is[0].deste][S.is[0].no], oder = c.ode || c.herkese || c.onarim; if (git(() => { const e = M.kartUygula(S); if (e) return e; const i = S.is[0]; if (oder && i && i.tip === 'ode' && i.kim === S.sira && S.o[i.kim].para >= M.borc(i)) return M.ode(S); return null; }, c.al || oder || c.herkesten ? 1 : 0)) scrollTo(0, 0); }, kamuZar: () => { if (git(() => M.kamuZar(S))) sesZar(); },
    'ar-kim'(d) { AR.kim = +d.v; ciz(); }, 'ar-ekle'(d) { AR.f += +d.v; ciz(); },
    'ar-sat'() {
      if (AR.kim === null) return soyle('Kazananı seç'); const { kim, f, poz } = AR, e = M.artirma(kopya(S), kim, f); if (e) return soyle(e);
      sor(KARE[poz].ad, kareRenk(poz), hareket(kim, 'kasa', f) + yapilacak([kim === S.kasaci ? 'Tapuyu kendine al' : `Tapuyu ${ye(S.o[kim].ad)} ver`]), () => { if (git(() => M.artirma(S, kim, f), 1)) AR = null; });
    },
    'ar-yok'() { if (git(() => M.artirma(S, null))) AR = null; },
    sonraki() { if (git(() => M.sonraki(S))) scrollTo(0, 0); },
    koy: d => taslakDene(ekleL(P.isler, 'koy', +d.v)), sok: d => taslakDene(ekleL(P.isler, 'sok', +d.v)), ipotek: d => taslakDene(ekleL(P.isler, 'ipotek', +d.v)),
    bosalt(d) { const L = P.isler.filter(i => !(i[1] === d.v || KARE[i[1]] && KARE[i[1]].grup === d.v && i[0] !== 'ipotek')); if (M.grupKare(d.v).some(p => M.kimin(S, p) === P.kim && S.m[p].ev)) L.push(['bosalt', d.v, P.kim]); taslakDene(L); },
    birer(d) { const D = taslak(), G = M.grupKare(d.v).filter(p => M.kimin(D, p) === P.kim && !D.m[p].ip), en = Math.min(...G.map(p => D.m[p].ev)); let L = P.isler; G.filter(p => D.m[p].ev === en).forEach(p => { L = ekleL(L, 'koy', p); }); taslakDene(L); },
    'tp-vaz'() { P.isler = []; panelCiz(); },
    'tp-onay'() { const D = taslak(); if (!P.isler.length) return; yapiSor(D, P.kim, () => { if (P) P.isler = []; yap(() => { S = D; return null; }, 1); kapat(); ciz(); soyle('Onaylandı'); }); },
    'p-tapu': () => ac_('tapu', { kim: M.aktif(S), isler: [] }), 'p-menu': () => ac_('menu'), 'p-masa': () => ac_('masa'), 'p-kayit': () => ac_('kayit'), 'p-kural': () => ac_('kural'), 'p-gecmis': gecmisAc,
    'p-takas'() { const a = M.aktif(S), D = M.kalan(S).filter(x => x !== a); ac_('takas', { t: { a, b: D.length === 1 ? D[0] : null, am: [], bm: [], ap: 0, bp: 0, ak: 0, bk: 0 } }); },
    'tk-kim'(d) { Object.assign(P.t, { b: +d.v, bm: [], bp: 0, bk: 0 }); panelCiz(); },
    'tk-mulk'(d) { const L = P.t[d.k + 'm'], i = L.indexOf(+d.v); i < 0 ? L.push(+d.v) : L.splice(i, 1); panelCiz(); },
    'tk-kart'(d) { P.t[d.k + 'k'] = P.t[d.k + 'k'] ? 0 : 1; panelCiz(); },
    'tk-yap'() { const t = P.t, e = M.takasEngel(S, t); if (e) return soyle(e); takasSor(t, () => { if (yap(() => M.takas(S, t), 1)) { kapat(); ciz(); soyle('Takas yapıldı'); } }); },
    gozat() { if (P) kapat(); gozAt(); }, 'p-iflas': () => ac_('iflas'), iflasOnay() { kapat(); git(() => M.iflas(S)); }, bitirSon: () => { if (git(() => M.bitir(S))) scrollTo(0, 0); },
    'p-ayril': () => ac_('ayril', { kim: null }), ayrilKim(d) { P.kim = +d.v; panelCiz(); }, ayrilOnay() { const k = P.kim; kapat(); git(() => M.ayril(S, k)); },
    'p-bitir': () => ac_('onay', { bas: 'Oyunu bitir', soru: 'Oyunda kalanlar sırayla zar atar, en yüksek atan kazanır. Eşitlik olursa eşit kalanlar yeniden atar. İlk zar atılana kadar oyuna dönebilirsiniz.', evet: 'Zarlara geç', fn: () => { git(() => M.finalAc(S)); scrollTo(0, 0); } }),
    'p-sil': () => ac_('onay', { bas: 'Oyunu sil', soru: 'Bu oyun kaydedilmeden silinecek ve isim ekranına dönülecek.', evet: 'Oyunu sil', kotu: 1, fn: () => { S = null; H = []; kaydet(); ciz(); } }),
    onayla() { const f = P.fn; kapat(); f(); scrollTo(0, 0); },
    ses() { ayar.ses = !ayar.ses; ayarKaydet(); panelCiz(); }, kapat,
    yeni() { S = null; H = []; AR = null; kaydet(); ciz(); scrollTo(0, 0); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-is]'); if (!b || b.disabled || donuyor) return; const f = IS[b.dataset.is]; if (f) f(b.dataset); });
  document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.ad !== undefined) masaCiz();
    else if (t.dataset.kr) { ayar.kural[t.dataset.kr] = sayiAl(t.value); ayarKaydet(); }
    else if (t.id === 'arf' && AR) AR.f = sayiAl(t.value);
    else if (t.dataset.tutar && P && P.t) { P.t[t.dataset.tutar] = sayiAl(t.value); $('#tkson').innerHTML = takasSon(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.target.dataset.ad === undefined) return;
    const n = uyg.querySelector(`[data-ad="${+e.target.dataset.ad + 1}"]`); n ? n.focus() : e.target.blur();
  });
  document.addEventListener('submit', async e => {
    if (e.target.id === 'kodF') {
      e.preventDefault(); const k = e.target.elements.k.value.replace(/\D/g, '');
      if (k.length !== 6) return soyle('Kod 6 haneli');
      K.yaz('mono_zar_kod', k); baglantiKur(); return ciz();
    }
    if (e.target.id !== 'girisF') return; e.preventDefault();
    const f = e.target, b = f.querySelector('button'); b.disabled = true; b.textContent = 'Giriş yapılıyor';
    try { if (await K.giris(f.elements.e.value.trim(), f.elements.p.value)) return gecmisAc(); soyle('E-posta ya da şifre hatalı'); } catch (x) { soyle('Bağlantı kurulamadı'); }
    b.disabled = false; b.textContent = 'Giriş yap';
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') uyanik(); });
  addEventListener('online', () => K.gonder());
  const olcuDegisti = () => { if (donuyor || T.mesgul) return; sigdir(); alanKur(); };
  addEventListener('resize', olcuDegisti); if (document.fonts && document.fonts.ready) document.fonts.ready.then(olcuDegisti);

  const k = K.oku('mono_oyun', null); if (k && k.S) { S = M.guncelle(k.S); H = (k.H || []).map(h => JSON.stringify(M.guncelle(JSON.parse(h)))); }
  if (!S) { const z = K.oku('mono_zar', null); if (z && z.o && z.o.length) Z = z; }
  // Yarım oyun varsa bu telefon kasadır. Zar görevi de hatırlanır; yoksa görev sorulur
  zarli = K.oku('mono_zarli', true) !== false;
  gorev = K.oku('mono_gorev', null) === 'zar' ? 'zar' : S || Z ? 'kasa' : null;
  baglantiKur(); ciz(); K.gonder().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
