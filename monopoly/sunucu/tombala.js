// Tombala: 90 taş, 3 sıralı kartlar. Torbanın sırası ve çinko denetimi yalnız burada durur; telefonlar ve TV gelen adımları oynatır.
(function (g) {
  'use strict';
  const EN = 12, KOPUK = 35000, KIMSE = 180000, SURE = { tas: 4300, cinko: 5200, tombala: 8500, yanlis: 1700, bas: 5200 }, HZ = { y: 1.2, n: 1, h: .62 };
  const rs = n => { const m = Math.floor(4294967296 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= m); return a[0] % n; }, karis = L => { for (let i = L.length - 1; i > 0; i--) { const j = rs(i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const ARALIK = Array.from({ length: 9 }, (_, c) => { const a = c ? c * 10 : 1, b = c === 8 ? 90 : c * 10 + 9; return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
  // Kart: 3 sıra, 9 sütun, her sırada 5 sayı. Her sütunda en az bir sayı, sütun içinde küçükten büyüğe
  function kart() {
    for (;;) {
      const n = Array(9).fill(1); for (let k = 0; k < 6;) { const c = rs(9); if (n[c] < 3) { n[c]++; k++; } }
      const S = [0, 0, 0], K = [Array(9).fill(0), Array(9).fill(0), Array(9).fill(0)]; let ok = true;
      for (const c of karis([0, 1, 2, 3, 4, 5, 6, 7, 8]).sort((a, b) => n[b] - n[a])) { const L = karis([0, 1, 2]).sort((a, b) => S[a] - S[b]).slice(0, n[c]).sort(), D = karis(ARALIK[c].slice()).slice(0, n[c]).sort((a, b) => a - b); L.forEach((s, i) => { K[s][c] = D[i]; S[s]++; }); }
      if (S.some(x => x !== 5)) ok = false; if (ok) return K;
    }
  }
  const sayilar = K => K.map(s => s.filter(Boolean));
  // Bir kartta hedefe kaç sayı kaldı: 1. çinko bir sıra, 2. çinko iki sıra, tombala bütün kart
  function kalan(K, C, asama) { const L = sayilar(K).map(s => s.filter(x => !C.has(x)).length).sort((a, b) => a - b); return L.slice(0, asama).reduce((a, b) => a + b, 0); }

  function kur({ depo, yay, simdiki, sart, kisiBul, jetonla, cihazMi, temiz, zar6, rasg, adKontrol }) {
    const yokMu = (r, simdi) => i => simdi - (r.gor[i] || 0) > KOPUK, kartli = r => r.kisi.map((k, i) => k.kart && k.kart.length && !k.gitti ? i : -1).filter(i => i >= 0);
    const adayVer = (k, n) => { k.aday = Array.from({ length: 6 }, kart); k.sec = Array.from({ length: Math.min(n || 1, 3) }, (_, i) => i); };
    const yeniKisi = (ad, para, ek) => { const k = { ad, para, ...ek }; adayVer(k); return k; };
    const renkVer = r => { const D = r.kisi.map(k => k.renk); return Array.from({ length: EN }, (_, i) => i).find(i => !D.includes(i)) || 0; };
    const piyonVer = (r, p) => { const D = r.kisi.map(k => k.piyon); if (Number.isInteger(p) && p >= 0 && p < 8 && (!D.includes(p) || r.kisi.length >= 8)) return p; const L = [0, 1, 2, 3, 4, 5, 6, 7], b = L.find(x => !D.includes(x)); return b === undefined ? rs(8) : b; };
    const evSahibi = (r, i) => sart(r.kisi[i].ev, 'Bunu yalnız masayı açan yapar');
    const sahipsiz = (r, simdi) => { const i = r.kisi.findIndex(k => k.ev); return i < 0 || simdi - (r.gor[i] || 0) > 120000 ? 1 : 0; };

    function gorunum(r, simdi, A) {
      const T = r.veri, S = T.S, C = S && new Set(S.cikan);
      return { oyun: 'tombala', id: r.id, v: r.v, durum: r.durum, simdi, ayar: T.ayar, el: T.el || 0, kn: T.kn || 0, bas: T.bas || 0, uyan: T.uyan || 0, sy: sahipsiz(r, simdi), A: A || [], sonuc: T.sonuc || null, bilge: T.bilge || [],
        kisi: r.kisi.map((k, i) => ({ ad: k.ad, piyon: k.piyon, renk: k.renk, ev: k.ev ? 1 : 0, bot: k.bot ? 1 : 0, para: k.para, oto: k.oto ? 1 : 0, gitti: k.gitti ? 1 : 0, yok: !k.bot && simdi - (r.gor[i] || 0) > KOPUK ? 1 : 0, kart: k.kart || [], n: (k.sec || []).length, kal: S && k.kart && k.kart.length && S.asama <= 3 ? Math.min(...k.kart.map(x => kalan(x, C, S.asama))) : null })),
        S: S ? { cikan: S.cikan, asama: S.asama, faz: S.faz, cek: S.cek, bak: S.bak, pot: S.pot, odul: S.odul, kaz: S.kaz } : null };
    }
    const benim = (r, i) => ({ aday: r.kisi[i].aday || [], sec: r.kisi[i].sec || [], kod: r.kod });
    async function islem(bul, fn) {
      for (let n = 0; n < 8; n++) {
        const r = await bul(); sart(r, 'Masa bulunamadı'); sart(r.veri.oyun === 'tombala', 'Bu masada tombala yok'); const simdi = simdiki(), T = r.veri; T.adim = []; const c = await fn(r, T, simdi); if (c === false) return { r, simdi, ayni: 1 };
        const adim = T.adim; delete T.adim; r.v++; if (!await depo.yaz(r.id, r.v - 1, { v: r.v, durum: r.durum, kisi: r.kisi, veri: T, kod: r.kod })) { await new Promise(z => setTimeout(z, 20 + Math.random() * 90)); continue; }
        const G = gorunum(r, simdi, adim); await yay(r.konu, 'd', G); return { r, simdi, G, ek: c };
      }
      sart(0, 'Masa çok meşgul, bir daha dene');
    }
    const adimYaz = (T, simdi, t, ek) => { T.adim.push({ t, ...ek }); T.bas = Math.max(T.bas || 0, simdi) + Math.round(SURE[t] * (HZ[T.ayar.hiz] || 1)); };

    /* ---------- oyunun akışı ---------- */
    const uygun = (r, T, i) => { const S = T.S, k = r.kisi[i], C = new Set(S.cikan); return !k.gitti && !!k.kart && S.asama <= 3 && k.kart.some(x => kalan(x, C, S.asama) === 0); };
    // Çinko: o an hakkı olan herkes ödülü bölüşür; artan lira tombalaya kalır
    function odulVer(r, T, simdi, ilk) {
      const S = T.S, a = S.asama, L = kartli(r).filter(i => uygun(r, T, i)), pay = Math.floor(S.odul[a - 1] / L.length), art = S.odul[a - 1] - pay * L.length; if (a < 3) S.odul[2] += art; L.forEach((i, n) => { const x = pay + (a === 3 && n === 0 ? art : 0); r.kisi[i].para += x; S.al[i] = (S.al[i] || 0) + x; });
      S.kaz.push({ a, kim: L, pay, tas: S.cikan.length, no: S.cikan[S.cikan.length - 1] }); adimYaz(T, simdi, a === 3 ? 'tombala' : 'cinko', { a, kim: L, ilk, pay }); S.asama++;
      if (a === 3) { S.faz = 'son'; r.durum = 'son'; T.sonuc = { kaz: S.kaz, pot: S.pot, tas: S.cikan.length, fark: r.kisi.map((k, i) => (S.al[i] || 0) - (k.kart ? k.kart.length * S.fiyat : 0)) }; T.bilge = (T.bilge || []).concat([{ el: T.el, kim: L.map(i => r.kisi[i].ad) }]).slice(-20); }
      else S.bak = [];
    }
    // Taşlar otomatik çekiliyorsa torba kimsede değildir (−1)
    const siradaki = (r, S) => { if (r.veri.ayar.cek === 'o') return -1; const L = kartli(r); return L.find(i => i > S.cek) ?? L[0]; };
    function tasCek(r, T, simdi, kim, el) { const S = T.S, no = S.torba.pop(); S.cikan.push(no); S.faz = 'bak'; S.bak = []; adimYaz(T, simdi, 'tas', { no, n: S.cikan.length, kim, el: el ? 1 : 0 }); }
    // Beklenenler: yavaşta kartlı herkes "Baktım" der; çinkosu olan söylemeden geçilmez
    const beklenen = (r, T, simdi) => { const yok = yokMu(r, simdi); return kartli(r).filter(i => !r.kisi[i].bot && !yok(i) && !T.S.bak.includes(i) && (uygun(r, T, i) || !r.kisi[i].oto)); };
    // İki taş arası. Çinkosu olan varsa sıradaki taş biraz bekler ki söylemeye vakti olsun
    const ara = (r, T) => (T.ayar.hiz === 'h' ? 1100 : 3000) + (kartli(r).some(i => uygun(r, T, i)) ? 5000 : 0);
    // Zamanı gelmiş ne varsa yürütür; bir şey olduysa true
    function yurut(r, T, simdi) {
      const S = T.S; if (r.durum !== 'oyun') return false; const yok = yokMu(r, simdi), hz = T.ayar.hiz; let oldu = false;
      if (S.faz === 'bak' && simdi >= (T.bas || 0) - 40) {
        // Bilgisayar, telefonu kapalı olan ve torba boşalınca herkes adına çinko söylenir
        const oto = kartli(r).find(i => uygun(r, T, i) && (r.kisi[i].bot || yok(i) || !S.torba.length)); if (oto !== undefined && simdi >= T.bas + (S.torba.length ? 1300 : 0) - 40) { odulVer(r, T, simdi, oto); return true; }
        const bek = oto !== undefined || (hz === 'y' ? beklenen(r, T, simdi).length > 0 : simdi < T.bas + ara(r, T) - 40);
        if (!bek && S.torba.length) { S.faz = 'cek'; S.cek = siradaki(r, S); T.hazir = simdi; T.kn++; oldu = true; }
      }
      if (!oldu && S.faz === 'cek') { const c = S.cek, k = r.kisi[c], bos = !k || k.gitti || k.bot || yok(c), t = T.hazir + (bos ? { y: 1500, n: 1000, h: 500 }[hz] : hz === 'y' ? Infinity : hz === 'h' ? 4000 : 7000); if (simdi >= t - 40) { tasCek(r, T, simdi, c, 0); T.kn++; oldu = true; } }
      return oldu;
    }
    // Bir sonraki kendiliğinden iş ne zaman denenecek. İnsan bekleniyorsa ara sıra bakılır: telefonu kapanmış olabilir
    function saat(r, T, simdi) {
      const S = T.S; if (r.durum !== 'oyun') { T.uyan = 0; return; } const yok = yokMu(r, simdi), hz = T.ayar.hiz, bas = Math.max(simdi, T.bas || 0);
      if (S.faz === 'bak') { const oto = kartli(r).some(i => uygun(r, T, i) && (r.kisi[i].bot || yok(i) || !S.torba.length)); T.uyan = oto ? bas + 1300 : hz === 'y' ? beklenen(r, T, simdi).length ? bas + 15000 : bas + 300 : Math.max(simdi + 200, T.bas + ara(r, T)); }
      else { const k = r.kisi[S.cek], bos = !k || k.gitti || k.bot || yok(S.cek); T.uyan = bos ? Math.max(simdi, T.hazir) + { y: 1500, n: 1000, h: 500 }[hz] : hz === 'y' ? simdi + 15000 : T.hazir + (hz === 'h' ? 4000 : 7000); }
    }
    const bitir = (r, T, simdi) => { yurut(r, T, simdi); saat(r, T, simdi); };
    const insanVar = (r, simdi) => r.kisi.some((k, i) => !k.bot && !k.gitti && simdi - (r.gor[i] || 0) < KIMSE);

    function ayarAl(T, a, lobi) {
      if (!a || typeof a !== 'object') return; const A = T.ayar, sy = (x, l, h, d) => Number.isInteger(x) && x >= l && x <= h ? x : d; if (['y', 'n', 'h'].includes(a.hiz)) A.hiz = a.hiz; if (typeof a.tv === 'boolean') A.tv = a.tv ? 1 : 0; if (['k', 'o'].includes(a.cek)) A.cek = a.cek; if (typeof a.oto === 'boolean') A.oto = a.oto ? 1 : 0;
      if (lobi) { if (a.fiyat !== undefined) A.fiyat = sy(a.fiyat, 5, 1000, A.fiyat); if (a.para !== undefined) A.para = sy(a.para, 50, 100000, A.para); }
    }
    const IS = {
      async ac(b) {
        sart(await cihazMi(b.cihaz), 'Masa açmak için şifre gerekir'); const ad = temiz(b.ad, 14); sart(ad, 'Adını yaz'); await depo.temizle(simdiki() - 45 * 86400000); sart((await depo.liste()).length < 12, 'Çok fazla masa var, eskilerden birini sil');
        const T = { oyun: 'tombala', ayar: { hiz: 'n', tv: 0, fiyat: 10, para: 500, cek: 'k', oto: 0 }, el: 0, kn: 0, bilge: [] }; ayarAl(T, b.ayar, 1); T.ayar.tv = 0;
        const r = { id: crypto.randomUUID(), v: 1, konu: rasg(16), izle: rasg(12), durum: 'lobi', kisi: [], veri: T, gor: {} }; r.kisi.push(yeniKisi(ad, T.ayar.para, { ev: 1, piyon: piyonVer(r, b.piyon), renk: 0 })); const jeton = await jetonla(r, 0);
        for (let n = 0; ; n++) { r.kod = zar6(); if (await depo.ekle(r)) break; sart(n < 8, 'Masa açılamadı, bir daha dene'); } await depo.gor(r.id, 0, simdiki()); return { jeton, oyun: 'tombala' };
      },
      // El sürerken gelen de masaya oturur, kartını sonraki elde alır. Telefonu kapanan aynı adla yerine döner
      async katil(m, b) {
        const ad = temiz(b.ad, 14), ayni = (x, y) => x.toLocaleLowerCase('tr') === y.toLocaleLowerCase('tr'); if (b.bak) return { oyun: 'tombala', kisi: m.kisi.map(k => ({ ad: k.ad, piyon: k.piyon })), dolu: m.kisi.length >= EN ? 1 : 0 }; let jeton;
        await islem(() => depo.idyle(m.id), async (r, T, simdi) => { let i = ad ? r.kisi.findIndex(k => !k.bot && ayni(k.ad, ad)) : -1; if (i >= 0 && !r.kisi[i].ev && (r.kisi[i].gitti || simdi - (r.gor[i] || 0) > KOPUK)) r.kisi[i].gitti = 0; else { sart(r.durum !== 'bitti', 'Gece bitmiş, bu masa kapalı'); sart(r.kisi.length < EN, 'Masa dolu'); adKontrol(r, ad); i = r.kisi.push(yeniKisi(ad, T.ayar.para, { piyon: piyonVer(r, b.piyon), renk: renkVer(r), oto: T.ayar.oto ? 1 : 0 })) - 1; } r.gor[i] = simdi; jeton = await jetonla(r, i); await depo.gor(r.id, i, simdi); }); return { jeton, oyun: 'tombala' };
      },
      async durum(r, i) { if (i < 0) return { ...gorunum(r, simdiki()), konu: r.konu, ben: -1, sohbet: [] }; return { ...gorunum(r, simdiki()), konu: r.konu, ben: i, izle: r.kisi[i].ev ? r.izle : null, benim: benim(r, i), sohbet: await depo.sohOku(r.id) }; },
      async tik(k, b) {
        const c = await islem(k ? k.bul : () => depo.izle(String(b.izle)), async (r, T, simdi) => { if (k) r.gor[k.sira(r)] = simdi; if (r.durum !== 'oyun' || !T.uyan || simdi < T.uyan - 40) return false; if (!insanVar(r, simdi)) return false; if (!yurut(r, T, simdi)) return false; saat(r, T, simdi); });
        return c.ayni ? { v: c.r.v, ayni: 1, simdi: c.simdi, uyan: c.r.durum === 'oyun' ? c.simdi + 12000 : 0 } : c.G;
      },
      async tb(b) {
        const k = await kisiBul(b.jeton), h = b.h || {}, t = String(h.t); let ben = -1, not = null; const { G, r: R } = await islem(k.bul, async (r, T, simdi) => {
          const i = ben = k.sira(r), K = r.kisi[i], S = T.S; r.gor[i] = simdi;
          if (t === 'ad') { const ad = temiz(h.ad, 14); adKontrol(r, ad, i); K.ad = ad; return; }
          if (t === 'piyon') { sart(Number.isInteger(h.p) && h.p >= 0 && h.p < 8, 'Resim seç'); K.piyon = h.p; return; }
          /* el arası */
          const lobi = () => sart(r.durum === 'lobi', 'El başladı');
          if (t === 'aday') { lobi(); adayVer(K, (K.sec || []).length); return; }
          if (t === 'sec') { lobi(); sart(Array.isArray(h.L) && h.L.length >= 1 && h.L.length <= 3 && h.L.every(x => Number.isInteger(x) && x >= 0 && x < 6) && new Set(h.L).size === h.L.length, 'En az 1, en çok 3 kart seç'); K.sec = h.L.slice(); return; }
          if (t === 'git') { sart(!K.ev, 'Masayı açan ayrılamaz, masayı silebilir'); if (r.durum === 'oyun') { K.gitti = 1; K.h = null; T.S.cek === i && T.S.faz === 'cek' && (T.S.cek = siradaki(r, T.S)); sart(kartli(r).length, 'Masada kimse kalmadı'); bitir(r, T, simdi); } else cikar(r, i); return; }
          if (t === 'ayar') { evSahibi(r, i); ayarAl(T, h.ayar, r.durum === 'lobi'); if (r.durum === 'lobi' && !T.el && h.ayar && h.ayar.para !== undefined) r.kisi.forEach(x => { x.para = T.ayar.para; }); if (h.ayar && typeof h.ayar.oto === 'boolean') r.kisi.forEach(x => { x.oto = T.ayar.oto; }); if (r.durum === 'oyun') { if (S.faz === 'cek') { T.hazir = simdi; if (T.ayar.cek === 'o' ? S.cek >= 0 : S.cek < 0) { S.cek = siradaki(r, S); T.kn++; } } bitir(r, T, simdi); } return; }
          if (t === 'bot') { evSahibi(r, i); lobi(); sart(r.kisi.length < EN, 'Masa dolu'); const D = r.kisi.map(x => x.ad), ad = ['Bilgisayar Efe', 'Bilgisayar Naz', 'Bilgisayar Can', 'Bilgisayar Ela', 'Bilgisayar Ege'].find(x => !D.includes(x)); sart(ad, 'En çok beş bilgisayar eklenir'); r.kisi.push(yeniKisi(ad, T.ayar.para, { bot: 1, piyon: piyonVer(r), renk: renkVer(r) })); return; }
          if (t === 'cikar') { evSahibi(r, i); const p = r.kisi[h.i]; sart(p && !p.ev, 'Oyuncuyu seç'); if (r.durum === 'oyun') { p.gitti = 1; p.h = null; bitir(r, T, simdi); } else cikar(r, h.i); return; }
          if (t === 'basla') {
            evSahibi(r, i); lobi(); sart(r.kisi.length >= 2, 'En az iki oyuncu gerekir'); const f = T.ayar.fiyat; let pot = 0; r.kisi.forEach(x => { x.kart = x.sec.map(n => x.aday[n]); x.para -= x.kart.length * f; pot += x.kart.length * f; x.aday = null; });
            const o1 = Math.round(pot * .2), o2 = Math.round(pot * .3); T.el++; T.sonuc = null; T.S = { torba: karis(Array.from({ length: 90 }, (_, x) => x + 1)), cikan: [], asama: 1, faz: 'cek', cek: T.ayar.cek === 'o' ? -1 : rs(r.kisi.length), bak: [], pot, fiyat: f, odul: [o1, o2, pot - o1 - o2], kaz: [], al: {} }; r.durum = 'oyun'; T.kn++; T.bas = simdi; adimYaz(T, simdi, 'bas', { pot, el: T.el, cek: T.S.cek }); T.hazir = T.bas; saat(r, T, simdi); return;
          }
          if (t === 'yeni') { evSahibi(r, i); sart(r.durum === 'son' || r.durum === 'bitti', 'El daha bitmedi'); if (r.durum === 'bitti') { T.el = 0; T.bilge = []; r.kisi.forEach(x => { x.para = T.ayar.para; }); } for (let x = r.kisi.length - 1; x >= 0; x--) if (r.kisi[x].gitti) cikar(r, x); r.kisi.forEach(x => { adayVer(x, (x.sec || []).length); x.kart = null; }); T.S = null; T.sonuc = null; T.uyan = 0; r.durum = 'lobi'; return; }
          if (t === 'bitir') { evSahibi(r, i); sart(r.durum === 'son' || r.durum === 'lobi' && T.el > 0, 'Önce el bitsin'); r.durum = 'bitti'; T.uyan = 0; return; }
          /* el */
          sart(r.durum === 'oyun', 'El sürmüyor'); sart(h.kn === undefined || h.kn === T.kn || t === 'cinko', 'Geçti');
          if (t === 'cek' || t === 'yerine') { if (t === 'yerine') evSahibi(r, i); if (t === 'cek' && h.kn !== undefined && h.kn !== (T.kn || 0)) return false; sart(S.faz === 'cek', 'Önce herkes kartına baksın'); sart(t === 'yerine' || S.cek === i, 'Torba sende değil'); tasCek(r, T, simdi, S.cek, t === 'cek'); T.kn++; saat(r, T, simdi); return; }
          if (t === 'bak') { sart(K.kart && K.kart.length, 'Bu elde kartın yok'); if (S.faz !== 'bak' || S.bak.includes(i)) return false; if (uygun(r, T, i)) { not = { cinko: 1 }; return false; } S.bak.push(i); bitir(r, T, simdi); return; }
          if (t === 'gec') { evSahibi(r, i); if (S.faz !== 'bak') return false; kartli(r).forEach(x => { if (!uygun(r, T, x) && !S.bak.includes(x)) S.bak.push(x); }); kartli(r).filter(x => uygun(r, T, x)).slice(0, 1).forEach(x => odulVer(r, T, simdi, x)); bitir(r, T, simdi); return; }
          if (t === 'cinko') { sart(K.kart && K.kart.length, 'Bu elde kartın yok'); sart(S.cikan.length, 'Daha taş çıkmadı'); if (!uygun(r, T, i)) { if (simdi - (K.yan || 0) < 6000) sart(0, 'Daha değil, kartına bir daha bak'); K.yan = simdi; const u = T.bas; adimYaz(T, simdi, 'yanlis', { kim: i, a: S.asama }); T.bas = Math.max(u, simdi); return { yanlis: 1 }; } odulVer(r, T, simdi, i); saat(r, T, simdi); return; }
          sart(0, 'Bilinmeyen işlem');
        }).then(x => x.ayni ? { G: { ...gorunum(x.r, x.simdi), ...(not || {}) }, r: x.r } : { G: { ...x.G, ...(x.ek || {}) }, r: x.r });
        return { ...G, benim: benim(R, ben >= 0 && ben < R.kisi.length ? ben : 0) };
      }
    };
    function cikar(r, i) { r.kisi.splice(i, 1); const y = {}; for (const a in r.gor) if (+a !== i) y[+a > i ? +a - 1 : a] = r.gor[a]; r.gor = y; if (r.veri.sonuc && r.veri.sonuc.fark) r.veri.sonuc.fark.splice(i, 1); }
    // Yer kayınca bağlantı kaydı da kayar
    const ham = IS.tb; IS.tb = async b => { const c = await ham(b); if (['git', 'cikar', 'yeni'].includes(String((b.h || {}).t))) { const r = await depo.idyle(c.id); if (r) await depo.gorKur(r.id, Object.fromEntries(r.kisi.map((k, i) => [i, k.bot ? 0 : simdiki()]))); } return c; };
    return { ...IS, gorunum };
  }
  g.TOMBALA = { kur, kart, kalan };
})(globalThis);
