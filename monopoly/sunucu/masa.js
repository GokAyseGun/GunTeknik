// Online masanın sunucusu. Supabase uç fonksiyonunda çalışır; zarı, parayı ve sırayı yalnız burası bilir.
// Depo ve yayın dışarıdan verilir, böylece aynı kod bilgisayardaki denemelerde de çalışır.
(function (g) {
  'use strict';
  const EN = 6, GUN = 86400000, BEKLE = 120000, KOPUK = 35000, OLU = 180000;
  const HATA = m => { const e = new Error(m); e.oyun = 1; return e; }, sart = (x, m) => { if (!x) throw HATA(m); };
  const kopya = x => JSON.parse(JSON.stringify(x)), motorlar = {}, motor = h => motorlar[h] || (motorlar[h] = g.MOTOR_KUR(g.HARITA[h]));
  const onalti = u => [...u].map(b => b.toString(16).padStart(2, '0')).join(''), rasg = n => onalti(crypto.getRandomValues(new Uint8Array(n)));
  const ozet = async s => onalti(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
  const sifreOz = async (s, tuz) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(s), 'PBKDF2', false, ['deriveBits']); return onalti(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(tuz), iterations: 210000 }, k, 256))); };
  const esit = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let t = 0; for (let i = 0; i < a.length; i++) t |= a.charCodeAt(i) ^ b.charCodeAt(i); return !t; };
  const zar6 = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
  const temiz = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const BOTAD = ['Bilgisayar Efe', 'Bilgisayar Naz', 'Bilgisayar Can', 'Bilgisayar Ela', 'Bilgisayar Ali'];

  // Telefon sayfasının en düşük uygun sürümü: online.js içindeki SR ile birlikte artar
  const SURUMU = 38, ESKI_OLMAZ = ['yap', 'tb', 'katil', 'masaAc', 'masaGir', 'basla'];

  /* ---------- herkese açık görünüm: zarın tohumu, desteler, gizli teklifler ve hız zarının sırası çıkarılır ---------- */
  function acik(S) {
    const o = { ...S, o: S.o.map(({ hzL, hzB, ...x }) => x), is: S.is.map(i => i.tip === 'zarf' && !i.son ? { ...i, t: {} } : i) };
    delete o.r; delete o.deste; delete o.log; delete o.hzK; if (S.asama !== 'bitti') delete o.ugrak; if (S.dagit && S.dagit !== 'tapu') delete o.tapuD;
    if (S.haber) o.haber = { ak: S.haber.ak, biten: S.haber.biten || [] };
    return kopya(o);
  }

  /* ---------- adımların tahmini oynatma süresi: süre sayacı animasyon bitince başlasın ---------- */
  const ayak = (a, b, kay) => kay ? 1700 : Math.min(((b - a + 40) % 40 === 37 ? 3 : (b - a + 40) % 40 || 40) * 330, 5400) + 160;
  const SABIT = { dagitPiyon: 7500, dagitPara: 6500, dagitTapu: 4200, ilk: 2900, sira: 900, kart: 4600, haber: 5800, cark: 9200, carkSon: 1800, geri: 2400 };
  // TV açıkken gösteriler daha uzun: büyük anlar ekranda da oynar
  const TVEK = { ode: 1300, al: 1700, artSon: 1600, iflas: 2300, takas: 1500, takasRet: 900, kefalet: 1000, kur: 900, koy: 900, sok: 500, sira: 350, kart: 700, haber: 500, zarfAc: 3700, zar: 300, haberSon: 700 };
  function adimSure(once, a) {
    const s = a.s; let ms = SABIT[a.t] || 0; if (a.t === 'geri') return ms; if (a.zar && a.t !== 'ilk') ms += 2300;
    const yeniYol = once && once.hamle === s.hamle && s.yol.length >= once.yol.length && once.yol.length ? s.yol.slice(once.yol.length - 1) : s.yol;
    if (yeniYol.length > 1 && !(once && once.hamle === s.hamle && once.yol.length === s.yol.length)) { for (let i = 1; i < yeniYol.length; i++) ms += ayak(yeniYol[i - 1], yeniYol[i], i === yeniYol.length - 1 && yeniYol[i] === 10 && s.o[s.sira].kodes) + (i > 1 ? 420 : 0); ms += 1040; }
    if (once) { if (s.o.some((o, i) => once.o[i] && once.o[i].para !== o.para)) ms += 950; let t = 0; for (const k in s.m) if (!once.m[k] || once.m[k].s !== s.m[k].s) t++; ms += Math.min(3, t) * 650; }
    return ms;
  }

  /* ---------- oyunun kendi kendine yürüyen kısmı ---------- */
  // Yavaş oyunda kendiliğinden olan her şey onay bekler: ödeyen, alan ya da sırası gelen basar.
  // T.on: bekleyen onay { n, kim, ok, ... }, T.bil: gösterilecek sonuç (artırma, takas, iflas, kodes)
  // Yavaş oyunda hiçbir kararın süresi yoktur, açık artırma dahil. Ötekilerde artırmanın kendi kısa süresi vardır, yoksa tapu hiç satılmaz
  const sureMs = (T, tip) => yavas(T) ? 0 : tip === 'artirma' ? T.art && T.art.en ? 10000 : 15000 : T.ayar.sure * 1000;
  const yavas = T => T.ayar.hiz === 'y', BIL = { artSon: 1, takas: 1, iflas: 1 };
  const adimYaz = (T, t, ek) => { T.adim.push({ t, ...ek, s: acik(T.S) }); if (BIL[t] && yavas(T)) T.bil = { t, ...ek }; };
  const gecti = (T, n) => !!(T.on && T.on.bit && T.on.n === n), 
    // Haber, çark ve sonuç gibi ortak bilgileri masayı kuran geçer, oyundan çıkmış olsa da. Telefonu kapalıysa sıradaki insan;
    // ben verilirse (kodese giren) önce kendisi basar
    onayci = (T, ben) => { const S = T.S, yok = T.yok || [], L = S.o.map((_, i) => (S.sira + i) % S.o.length).filter(x => !S.o[x].iflas), x = [ben, T.ev, ...L].find(i => i >= 0 && !yok.includes(i)); return x !== undefined ? x : L.length ? L[0] : S.sira; };
  function onayBekle(T, n, kim, ek) { if (!yavas(T) || gecti(T, n)) { T.on = null; return false; } T.onNo = (T.onNo || 0) + 1; T.on = { ...ek, n, kim, ok: [] }; return true; }
  function onayla(T, x) { const o = T.on; if (!o || o.bit || !o.kim.includes(x)) return; if (!o.ok.includes(x)) o.ok.push(x); if (o.kim.every(i => o.ok.includes(i))) o.bit = 1; }
  const onaySil = T => { T.on = T.bil = null; T.kS = T.hS = T.haz = 0; };
  // Kart doğrudan para ödetiyorsa ne kadar
  function kartOde(S, M, c, x) { if (c.ode) return c.ode; if (c.herkese) return c.herkese * (M.kalan(S).length - 1); if (c.onarim) { let e = 0, o = 0; for (const p of M.mulkler(S, x)) S.m[p].ev === 5 ? o++ : e += S.m[p].ev; return e * c.onarim[0] + o * c.onarim[1]; } return 0; }
  function ilerlet(T, M) {
    const S = T.S;
    for (let n = 0; n < 400; n++) {
      if (S.asama === 'bitti') { T.art = T.zf = T.tk = null; onaySil(T); if (!T.bitti) { T.bitti = 1; adimYaz(T, 'bitti'); } return; }
      if (T.on && !yavas(T)) { if (T.on.n === 'sonuc') T.on = null; else T.on.bit = 1; } if (T.on && !T.on.bit) return;
      if (T.bil) { if (onayBekle(T, 'sonuc', [onayci(T, T.bil.t === 'kodes' ? T.bil.kim : undefined)], { bil: T.bil })) return; T.bil = null; }
      if (T.tk || T.art) return;
      if (yavas(T) && S.asama === 'hamle' && S.o[S.sira].kodes && S.yol.length > 1 && S.yol[S.yol.length - 1] === 10 && T.kodH !== S.hamle) { T.kodH = S.hamle; T.bil = { t: 'kodes', kim: S.sira }; continue; }
      if (S.asama === 'ilk') {
        if (S.dagit) { const ne = S.dagit === 'piyon' ? 'dagitPiyon' : S.dagit === 'tapu' ? 'dagitTapu' : 'dagitPara'; if (ne !== 'dagitTapu') adimYaz(T, ne); M.dagitTamam(S); if (ne === 'dagitTapu') adimYaz(T, ne); continue; }
        if (S.ilk.kazanan === null) { const kim = S.ilk.aday[S.ilk.i]; M.zarAt(S); adimYaz(T, 'ilk', { kim, zar: S.zar.slice() }); continue; }
        M.baslat(S); adimYaz(T, 'sira', { kim: S.sira, ilk: 1 }); continue;
      }
      if (S.asama === 'final') { if (S.final.kazanan === null) { const kim = S.final.aday[S.final.i]; M.zarAt(S); adimYaz(T, 'ilk', { kim, zar: S.zar.slice(), son: 1 }); } else M.bitir(S); continue; }
      if (S.asama === 'haber') { const H = S.haber;
        if (!T.hS) { if (!gecti(T, 'haber')) adimYaz(T, 'haber'); if (onayBekle(T, 'haber', [onayci(T)])) return; if (!(H.biten && H.biten.length)) T.hS = 1; }
        if (T.hS && yavas(T)) { const P = {}; let ne = ''; for (const h of H.ak) { if (h.k === 'emlak') { ne = 'emlak'; for (const [x, t] of h.L) if (t && S.o[x].para >= t) P[x] = (P[x] || 0) + t; } if (h.k === 'bayram') { const t = 50 * (M.kalan(S).length - 1); if (S.o[h.kim].para >= t) { ne = 'bayram'; P[h.kim] = (P[h.kim] || 0) + t; } } } const L = Object.keys(P).map(Number); if (L.length && onayBekle(T, 'pay', L, { pay: P, ne })) return; }
        T.hS = 0; T.on = null; M.haberTamam(S); if (S.asama !== 'haber') adimYaz(T, 'haberSon'); continue; }
      if (S.asama === 'cark') { if (S.cark.n1 === null || S.cark.n2 === null) { M.carkCevir(S); adimYaz(T, 'cark'); } else { const C = S.cark; if (onayBekle(T, 'cark', [onayci(T)], { alan: C.aday[C.n1], tutar: M.CARK[C.n2] })) return; M.carkTamam(S); adimYaz(T, 'carkSon'); } continue; }
      if (S.asama === 'zar') return;
      const i = S.is[0];
      if (!i) { if (S.tekrar || S.don || S.o[S.sira].iflas || S.zar && S.zar[2] === 6) { sonraki(T, M); continue; } return; }
      if (i.tip === 'kasa') { if (onayBekle(T, 'kasa', [i.kim], { tur: i.tur, tutar: i.tutar, yar: i.yar || 0, zam: i.zam || 0 })) return; M.kasaTamam(S); adimYaz(T, 'kasa', { kim: i.kim, tur: i.tur, tutar: i.tutar, yar: i.yar || 0, zam: i.zam || 0 }); continue; }
      if (i.tip === 'kart') { const c = g.HARITA[T.ayar.harita].KART[i.deste][i.no], od = yavas(T) ? kartOde(S, M, c, S.sira) : 0;
        if (!T.kS) { if (!gecti(T, 'kart')) adimYaz(T, 'kart', { deste: i.deste, no: i.no, kim: S.sira }); if (onayBekle(T, 'kart', [S.sira], { deste: i.deste, no: i.no, ode: od, al: c.al || 0 })) return; T.kS = 1; T.haz = od ? 1 : 0; }
        if (c.herkesten && yavas(T)) { const L = M.kalan(S).filter(x => x !== S.sira && S.o[x].para >= c.herkesten); if (L.length && onayBekle(T, 'pay', L, { pay: Object.fromEntries(L.map(x => [x, c.herkesten])), ne: 'dogum', alan: S.sira })) return; }
        T.kS = 0; T.on = null; M.kartUygula(S); adimYaz(T, 'kartSon'); continue; }
      if (i.tip === 'kamuZar') { M.kamuZar(S); adimYaz(T, 'kamuZar', { zar: S.is[0].zar.slice(), kim: S.sira }); continue; }
      if (i.tip === 'ez') { if (onayBekle(T, 'ez', [S.sira], { poz: i.poz })) return; M.ezTamam(S); adimYaz(T, 'ez', { poz: i.poz }); continue; }
      if (i.tip === 'ode') { if (S.o[i.kim].para < M.borc(i)) { T.haz = 0; return; } if (T.haz) T.haz = 0; else if (onayBekle(T, 'ode', [i.kim], { neden: i.neden, poz: i.poz, zar: i.zar, kat: i.kat, kalem: i.kalem, tutar: M.borc(i) })) return; M.ode(S); adimYaz(T, 'ode', { kim: i.kim, neden: i.neden, poz: i.poz, kalem: i.kalem }); continue; }
      if (i.tip === 'zarf') { if (i.son) { if (!gecti(T, 'zarf')) adimYaz(T, 'zarfAc', { son: i.son, poz: i.poz }); if (onayBekle(T, 'zarf', [onayci(T)], { son: i.son, poz: i.poz })) return; M.zarfTamam(S); T.zf = null; adimYaz(T, 'zarfSon'); continue; } if (!T.zf || T.zf.tur !== i.tur || T.zf.poz !== i.poz) T.zf = { poz: i.poz, tur: i.tur, t: {} }; return; }
      if (i.tip === 'artirma') { T.art = { poz: i.poz, en: 0, kim: null, cek: [], d: {} }; if (artAday(T, M).length) return; artBak(T, M); continue; }
      return;
    }
  }
  function sonraki(T, M) { const S = T.S, o = S.sira, t = S.tur; if (M.sonraki(S)) return false; T.takasSay = 0; if (S.asama === 'zar') adimYaz(T, 'sira', { kim: S.sira, yine: o === S.sira && t === S.tur ? 1 : 0 }); return true; }

  /* ---------- kimin ne yapması bekleniyor ---------- */
  const artAday = (T, M) => { const S = T.S, A = T.art; return M.kalan(S).filter(i => !A.cek.includes(i) && i !== A.kim && !M.alamaz(S, i, A.poz) && S.o[i].para >= (A.en ? A.en + 10 : 10)); };
  function karar(T, M) {
    const S = T.S; if (!S || S.asama === 'bitti') return null;
    if (T.on && !T.on.bit) return { tip: 'onay', kim: T.on.kim.filter(x => !T.on.ok.includes(x)) };
    if (T.tk) return { tip: 'takas', kim: [T.tk.cevap] };
    if (T.art) return { tip: 'artirma', kim: artAday(T, M) };
    if (S.asama === 'zar') { const p = S.o[S.sira]; return { tip: p.kodes && !S.kodesZar ? 'kodes' : 'zar', kim: [S.sira] }; }
    if (S.asama !== 'hamle') return null; const i = S.is[0];
    if (!i) return { tip: 'bitir', kim: [S.sira] };
    if (i.tip === 'zarf') return { tip: 'zarf', kim: i.aday.slice(i.i).filter(x => T.zf.t[x] === undefined && S.o[x].para >= M.zarfEn(i)) };
    if (i.tip === 'ode') return { tip: 'borc', kim: [i.kim] };
    return { tip: i.tip, kim: [S.sira] };
  }

  /* ---------- bilgisayar oyuncu ---------- */
  const R = Math.random;
  const ARSA = ['kahve', 'acik', 'pembe', 'turuncu', 'kirmizi', 'sari', 'yesil', 'mavi'];
  // Takımı bitirecek tapu daha değerlidir; rakibin takımını bitiren tapuyu vermek pahalıdır
  function degeri(S, M, K, x, p, eldeki) { const G = M.grupKare(K[p].grup), n = G.filter(q => q !== p && M.kimin(S, q) === x).length, t = K[p].tip === 'arsa' ? (n === G.length - 1 ? 2.3 : n ? 1.25 : 1) : K[p].tip === 'ist' ? 1 + .2 * n : .85; return K[p].fiyat * t * (S.m[p] && S.m[p].ip ? .55 : 1) * (eldeki && M.tamSet(S, x, K[p].grup) ? 1.6 : 1); }
  function takasIyi(T, M, K, x) { const S = T.S, t = T.tk.t, benA = t.a === x, ver = benA ? t.am : t.bm, al = benA ? t.bm : t.am, rak = benA ? t.b : t.a; const dv = L => L.reduce((s, p) => s + degeri(S, M, K, x, p, 0), 0);
    let v = ver.reduce((s, p) => s + Math.max(degeri(S, M, K, x, p, 1), .85 * degeri(S, M, K, rak, p, 0)), 0) + (benA ? t.ap : t.bp) + 45 * (benA ? t.ak : t.bk), a = dv(al) + (benA ? t.bp : t.ap) + 40 * (benA ? t.bk : t.ak); return a >= v * 1.08; }
  function eksik(S, M, a) { const L = []; for (const gr of [...ARSA, 'ist']) { const G = M.grupKare(gr), d = G.filter(p => M.kimin(S, p) !== a); if (d.length === 1 && S.m[d[0]] && !M.alamaz(S, a, d[0])) L.push(d[0]); } return L; }
  function botTakas(T, M, K, a) {
    const S = T.S; T.botT = T.botT || {}; if (T.takasSay || R() > .5) return null;
    for (const p of eksik(S, M, a)) { const b = S.m[p].s, an = `${a}-${p}`; if (S.o[b].iflas || (T.botT[an] || -9) > S.tur - 5) continue; const kars = eksik(S, M, b).find(q => S.m[q].s === a && K[q].grup !== K[p].grup); let t;
      if (kars !== undefined) { const f = K[p].fiyat - K[kars].fiyat; t = { a, b, am: [kars], bm: [p], ap: Math.max(0, f), bp: Math.max(0, -f), ak: 0, bk: 0 }; }
      else { const f = Math.round(K[p].fiyat * (1.7 + R() * .9) / 10) * 10; if (S.o[a].para < f + 150) continue; t = { a, b, am: [], bm: [p], ap: f, bp: 0, ak: 0, bk: 0 }; }
      if (S.o[a].para - t.ap < 80 || M.takasEngel(S, t)) continue; T.botT[an] = S.tur; return t; }
    return null;
  }
  // Parasını tehlikeye atmadan ev kurar, ipotek kaldırır. Yaptıysa true
  function botKur(T, M, K, a) {
    const S = T.S, A = S.o[a], pay = 120 + Math.min(260, 25 * Object.values(S.m).filter(m => m.s !== a && m.ev).length);
    for (const p of M.mulkler(S, a)) if (S.m[p].ip && A.para > M.kaldirBedel(S, p) + pay + 150 && !M.ipotek(S, p)) return true;
    const L = M.mulkler(S, a).filter(p => K[p].tip === 'arsa').sort((x, y) => (S.m[x].ev < 3 ? 0 : 1) - (S.m[y].ev < 3 ? 0 : 1) || y - x);
    for (const p of L) if (A.para >= M.evFiyat(S, p) + pay && !M.koyEngel(S, p)) return !M.koy(S, p);
    return false;
  }
  // Borçlu için en az zararla para bulur: önce boş ve takımı olmayan tapu ipotek, sonra ev satışı
  function paraBul(T, M, K, a) {
    const S = T.S, i = S.is[0]; if (M.enCok(S, a) < M.borc(i)) { M.iflas(S); return; }
    for (let n = 0; n < 200 && S.o[a].para < M.borc(i); n++) {
      const L = M.mulkler(S, a), dv = p => degeri(S, M, K, a, p, 1); let q = L.filter(p => !S.m[p].ip && !S.m[p].ev && !M.ipotekEngel(S, p)).sort((x, y) => (M.tamSet(S, a, K[x].grup) - M.tamSet(S, a, K[y].grup)) || dv(x) - dv(y))[0]; if (q !== undefined) { M.ipotek(S, q); continue; }
      q = L.filter(p => !M.sokEngel(S, p)).sort((x, y) => K[x].ev - K[y].ev)[0]; if (q !== undefined) { M.sok(S, q); continue; }
      q = L.find(p => S.m[p].ev); if (q === undefined) break; M.bosalt(S, K[q].grup, a);
    }
  }
  const varisDeger = (S, M, K, a, p) => { const k = K[p], m = S.m[p], A = S.o[a]; return k.fiyat ? !m ? (A.para > k.fiyat + 50 && !M.alamaz(S, a, p) ? 60 + k.fiyat / 10 : 0) : m.s === a || m.ip ? 0 : -M.kiraOde(S, a, p, 7) : k.tip === 'kodeseGir' ? -60 : k.tip === 'vergi' ? -k.tutar : k.tip === 'otopark' ? S.otopark : 0; };
  function otobusSecim(S, M, K, a, i) { return i.sec.slice().sort((x, y) => varisDeger(S, M, K, a, (S.o[a].poz + y) % 40) - varisDeger(S, M, K, a, (S.o[a].poz + x) % 40))[0]; }
  function artDeger(T, M, K, x) { const A = T.art; if (A.d[x] === undefined) A.d[x] = Math.floor(Math.min(degeri(T.S, M, K, x, A.poz, 0) * (.62 + R() * .5), T.S.o[x].para - 40)); return A.d[x]; }
  function zarfDeger(T, M, K, x, p, en) { const v = Math.floor(Math.min(degeri(T.S, M, K, x, p, 0) * (.6 + R() * .55), T.S.o[x].para - 40)); return v >= en ? v : 0; }

  // Bilgisayar x bekleyen kararı verir
  function botOyna(T, M, K, x, k) {
    const S = T.S, A = S.o[x], i = S.is[0];
    if (k.tip === 'takas') return takasCevap(T, M, takasIyi(T, M, K, x) ? 'kabul' : 'ret');
    if (k.tip === 'artirma') { const v = artDeger(T, M, K, x), n = T.art.en ? T.art.en + 10 : 10; if (v >= n) artVer(T, x, Math.min(v, n + (v - n > 120 ? 40 : v - n > 50 ? 20 : 0))); else T.art.cek.push(x); return artBak(T, M); }
    if (k.tip === 'zarf') { zarfVer(T, M, x, zarfDeger(T, M, K, x, i.poz, M.zarfEn(i))); return; }
    if (k.tip === 'zar' || k.tip === 'kodes') {
      const t = botTakas(T, M, K, x); if (t) { takasAc(T, M, t); return; } let n = 0; while (n < 12 && botKur(T, M, K, x)) n++; if (n) { adimYaz(T, 'kur', { kim: x }); }
      if (k.tip === 'kodes') { const gec = Object.keys(S.m).length > 22 && Object.values(S.m).some(m => m.ev && m.s !== x); if (!gec && A.kart.length) M.cikisKarti(S); else if (!gec && A.para > 200) M.kefalet(S); else M.kodesZar(S); if (!A.kodes) adimYaz(T, 'kefalet', { kim: x }); }
      return zarla(T, M);
    }
    if (k.tip === 'al') { const f = M.tapuFiyat(S, x, i.poz); if (A.para >= f + (degeri(S, M, K, x, i.poz, 0) > f * 1.5 ? 0 : 60) && !M.al(S)) adimYaz(T, 'al', { kim: x, poz: i.poz }); else M.almadi(S); return; }
    if (k.tip === 'gaz') { const f = varisDeger(S, M, K, x, (A.poz + i.n + 1) % 40) - varisDeger(S, M, K, x, (A.poz + i.n) % 40); M.gazSec(S, f > 50); adimYaz(T, 'yuru'); return; }
    if (k.tip === 'otobus') { M.otobusSec(S, otobusSecim(S, M, K, x, i)); adimYaz(T, 'yuru'); return; }
    if (k.tip === 'ulasim') { M.ulasimSec(S, varisDeger(S, M, K, x, (i.poz + 10) % 40) > varisDeger(S, M, K, x, i.poz)); adimYaz(T, 'yuru'); return; }
    if (k.tip === 'borc') { const b = S.cikan.length; paraBul(T, M, K, x); adimYaz(T, S.cikan.length > b ? 'iflas' : 'kur', { kim: x }); return; }
    if (k.tip === 'bitir') { let n = 0; while (n < 12 && botKur(T, M, K, x)) n++; if (n) adimYaz(T, 'kur', { kim: x }); sonraki(T, M); }
  }
  // Süresi dolan ama masada olan oyuncu: zar atılır, tapu alınmaz, borç en az zararla ödenir
  function sureDoldu(T, M, K, k) {
    const S = T.S, i = S.is[0], x = k.kim[0]; if (k.tip === 'onay') { for (const y of k.kim) onayla(T, y); return; }
    if (k.tip === 'takas') return takasCevap(T, M, 'ret', 1);
    if (k.tip === 'artirma') { T.art.cek = M.kalan(S).filter(y => y !== T.art.kim); return artBak(T, M); }
    if (k.tip === 'zarf') { for (const y of k.kim) zarfVer(T, M, y, 0); return; }
    if (k.tip === 'kodes') { M.kodesZar(S); return zarla(T, M); } if (k.tip === 'zar') return zarla(T, M);
    if (k.tip === 'al') { M.almadi(S); return; }
    if (k.tip === 'gaz') { M.gazSec(S, false); adimYaz(T, 'yuru'); return; } if (k.tip === 'otobus') { M.otobusSec(S, otobusSecim(S, M, K, x, i)); adimYaz(T, 'yuru'); return; } if (k.tip === 'ulasim') { M.ulasimSec(S, false); adimYaz(T, 'yuru'); return; }
    if (k.tip === 'borc') { const b = S.cikan.length; paraBul(T, M, K, x); adimYaz(T, S.cikan.length > b ? 'iflas' : 'kur', { kim: x }); return; }
    if (k.tip === 'bitir') sonraki(T, M);
  }

  /* ---------- geri alma: her oyuncu hamlesinden önceki hal saklanır, son birkaçı durur ---------- */
  // Zarın tohumu da saklandığı için yeniden atınca aynı sayı gelir. Kayıt defteri saklanmaz: olanlar ve geri alma orada yazılı kalır
  const GERI = 8, ALAN = ['art', 'zf', 'tk', 'on', 'bil', 'kS', 'hS', 'haz', 'kodH', 'takasSay'];
  function anlik(T) { const { log, ...S } = T.S, a = { S }; void log; for (const k of ALAN) a[k] = T[k] === undefined ? null : T[k]; return kopya(a); }
  // En üstteki tam durur, altındakiler yalnız üstündekinden farklı olan parçaları tutar: kayıt büyüyüp oyunu yavaşlatmasın
  const inceT = (p, a) => { p.sil = Object.keys(a.S).filter(k => !(k in p.S)); for (const k in p.S) if (k in a.S && JSON.stringify(p.S[k]) === JSON.stringify(a.S[k])) delete p.S[k]; };
  const doldurT = (p, a) => { p.S = { ...kopya(a.S), ...p.S }; for (const k of p.sil || []) delete p.S[k]; delete p.sil; };
  function geriYaz(T, a, kim, ne) { T.geri = (T.geri || []).slice(1 - GERI); if (T.geri.length) inceT(T.geri[T.geri.length - 1], a); T.geNo = (T.geNo || 0) + 1; T.geri.push({ ...a, no: T.geNo, kim, ne }); }
  function geriAl(T, kimAldi) { const a = T.geri.pop(), E = T.S; if (T.geri.length) doldurT(T.geri[T.geri.length - 1], a); T.S = { ...a.S, log: E.log }; if (E.sure) T.S.sure = E.sure; for (const k of ALAN) T[k] = a[k]; T.kan = ''; T.kalan = 0; T.S.log.push(`${kimAldi} geri aldı: ${T.S.o[a.kim].ad} ${a.ne}.`); adimYaz(T, 'geri', { kim: a.kim, ne: a.ne }); }
  function neYapti(T, M, K, h) {
    const S = T.S, i = S.is[0], y = p => K[p] ? K[p].ad : '', t = h.t, p = i && i.poz;
    return { zar: 'zar attı', kefalet: 'ödeyip kodesten çıktı', kartCik: 'kartıyla kodesten çıktı', al: `${y(p)} tapusunu aldı`, almadi: `${y(p)} tapusunu almadı`, gaz: h.e ? '1 kare fazla gitmeyi seçti' : '1 kare fazla gitmedi', otobus: 'otobüsle gitti', ulasim: h.e ? 'bedava geçişi kullandı' : 'bedava geçişi kullanmadı', bitir: 'turunu bitirdi', iflas: 'iflas etti',
      koy: `${y(h.p)} arsasına yapı kurdu`, sok: `${y(h.p)} arsasından yapı sattı`, ipotek: S.m[h.p] && S.m[h.p].ip ? `${y(h.p)} ipoteğini kaldırdı` : `${y(h.p)} tapusunu ipotek etti`, bosalt: 'bir takımın yapılarını sattı', artir: `${M.tl(h.f)} teklif verdi`, cekil: 'artırmadan çekildi', zarf: 'zarfını yazdı',
      takas: 'takas teklif etti', takasGeri: 'takas teklifini geri aldı', takasCevap: h.c === 'kabul' ? 'takası kabul etti' : h.c === 'karsi' ? 'karşı teklif verdi' : 'takası reddetti', ayril: 'oyundan ayrıldı' }[t];
  }

  /* ---------- zar, açık artırma, kapalı zarf, takas ---------- */
  function zarla(T, M) { const S = T.S, kim = S.sira, e = M.zarAt(S); sart(!e, e); adimYaz(T, 'zar', { kim, zar: S.zar.slice() }); }
  function artVer(T, x, f) { T.art.en = f; T.art.kim = x; T.art.say = (T.art.say || 0) + 1; }
  function artBak(T, M) { const A = T.art; if (artAday(T, M).length) return; const e = M.artirma(T.S, A.kim, A.en); sart(!e, e); T.art = null; adimYaz(T, 'artSon', { poz: A.poz, kim: A.kim, tutar: A.en }); }
  function zarfVer(T, M, x, f) { const S = T.S, i = S.is[0]; T.zf.t[x] = f; const tur = i.tur; if (karar(T, M).kim.length) return; while (!i.son && i.tur === tur && i.i < i.aday.length) { const e = M.zarfYaz(S, T.zf.t[i.aday[i.i]] || 0); if (e) M.zarfYaz(S, 0); } }
  function takasAc(T, M, t) { const e = M.takasEngel(T.S, t); sart(!e, e); T.takasSay = (T.takasSay || 0) + 1; T.tk = { t, cevap: t.b, no: 1 }; }
  function takasCevap(T, M, c, doldu) { const k = T.tk; T.tk = null; if (c === 'kabul') { const e = M.takas(T.S, k.t); if (e) { T.tk = null; throw HATA(e); } adimYaz(T, 'takas', { tk: k.t }); } else adimYaz(T, 'takasRet', { kim: k.cevap, tk: k.t, doldu: doldu ? 1 : 0 }); }

  /* ---------- masa ---------- */
  const TIP = { zar: 1, kodes: 1, al: 1, borc: 1, bitir: 1, gaz: 1, otobus: 1, ulasim: 1 };
  // Her işlemden sonra: adımların süresi, yeni kararın bitiş anı ve uyanma zamanı
  function saat(T, M, simdi, uzakMi, once) {
    let ms = 0, o = once; const hz = T.ayar.hiz === 'h' ? .62 : yavas(T) ? 1.6 : 1; for (const a of T.adim) { ms += adimSure(o, a) * (T.ayar.tv ? 1.2 : 1) + (T.ayar.tv ? TVEK[a.t] || 0 : 0); o = a.s; } ms *= hz;
    T.bas = Math.max(T.adim.length ? Math.min(T.bas || 0, simdi + 1200) : 0, simdi) + Math.round(ms); if (T.bas > simdi + 90000) T.bas = simdi + 90000;
    const k = karar(T, M), an = k && k.tip === 'onay' ? 'onay|' + T.onNo : k ? `${k.tip}|${T.S.hamle}|${T.S.sira}|${T.S.is.length}|${k.tip === 'takas' ? T.tk.no + '-' + T.takasSay : k.tip === 'zarf' ? T.zf.tur : k.tip === 'artirma' ? T.art.say || 0 : ''}|${T.S.asama}|${T.S.tur}|${T.S.cift}` : '';
    if (an !== T.kan) {
      T.kan = an; T.kn = (T.kn || 0) + 1; if (k) {
        const L = sureMs(T, k.tip); // 0 ise oyuncu beklenir
        T.son = !L ? 0 : T.bas + (T.kalan && TIP[k.tip] ? Math.max(15000, T.kalan) : L); if (TIP[k.tip]) { T.kalan = 0; T.tavan = T.son && T.son + 90000; }
      } else T.son = 0;
    } else if (k && TIP[k.tip] && T.ugras && T.son) T.son = Math.min(T.tavan || T.son, Math.max(T.son, simdi + 25000));
    T.ugras = 0; const b = k ? k.kim.filter(uzakMi) : []; const yk = yavas(T) ? 2.4 : 1; T.uyan = !k ? 0 : b.length ? T.bas + (k.tip === 'onay' ? T.on.n === 'pay' ? 3000 : 5000 : k.tip === 'zarf' ? 700 : k.tip === 'takas' ? 2600 * yk : k.tip === 'artirma' ? (1100 + Math.floor(R() * 1200)) * yk : k.tip === 'bitir' ? 700 * yk : (1100 + Math.floor(R() * 700)) * yk) : T.son;
    if (k && k.tip === 'artirma' && b.length && T.son) T.uyan = Math.min(T.uyan, T.son); T.k = k;
  }

  // Depo: { ayarOku, ayarYaz, ekle, kodla, idyle, izle, yaz, sil, liste, gor, sohEkle, sohOku, deneme }. yay(konu, olay, veri)
  function kur(depo, yay, simdiki = () => Date.now()) {
    const uzakFn = (r, simdi) => i => { const k = r.kisi[i]; return !!k && (!!k.bot || !!k.uzak && simdi - (r.gor[i] || 0) > 5000); };
    const gorunum = (r, simdi, tam) => { const T = r.veri; return { v: r.v, id: r.id, durum: r.durum, simdi, ayar: T.ayar, kisi: r.kisi.map((k, i) => ({ ad: k.ad, piyon: k.piyon, bot: k.bot ? 1 : 0, ev: k.ev ? 1 : 0, uzak: k.uzak ? 1 : 0, yok: !k.bot && simdi - (r.gor[i] || 0) > KOPUK ? 1 : 0 })),
      k: T.k || null, kn: T.kn || 0, son: T.son || 0, bas: T.bas || 0, uyan: T.uyan || 0, art: T.art ? { poz: T.art.poz, en: T.art.en, kim: T.art.kim, cek: T.art.cek } : null, zf: T.zf ? { poz: T.zf.poz, tur: T.zf.tur, yazan: Object.keys(T.zf.t).map(Number) } : null, tk: T.tk || null, on: T.on && !T.on.bit ? T.on : null, kalan: T.araKalan || 0, oto: T.oto || 0, geri: r.durum === 'oyun' && T.geri && T.geri.length ? (({ no, kim, ne }) => ({ no, kim, ne }))(T.geri[T.geri.length - 1]) : null, sy: sahipsiz(r, simdi),
      A: tam ? [] : T.adim || [], S: T.S ? (tam || !(T.adim || []).length ? acik(T.S) : null) : null, G: T.S ? T.S.log.slice(-40) : [] }; };
    // Oku, değiştir, sürüm değişmediyse yaz; değiştiyse baştan
    async function islem(bul, fn) {
      for (let n = 0; n < 6; n++) {
        const r = await bul(); sart(r, 'Masa bulunamadı'); const simdi = simdiki(), T = r.veri; T.adim = []; const tmb = T.oyun === 'tombala', once = T.S && !tmb ? acik(T.S) : null;
        const c = await fn(r, T, simdi, once); if (c === false) return { r, simdi, ayni: 1 };
        const adim = T.adim; T.adim = []; r.v++; const y = { v: r.v, durum: r.durum, kisi: r.kisi, veri: T, kod: r.kod };
        if (!await depo.yaz(r.id, r.v - 1, y)) { await new Promise(z => setTimeout(z, 25 + R() * 90)); continue; }
        T.adim = adim; const G = tmb ? TB.gorunum(r, simdi) : gorunum(r, simdi); await yay(r.konu, 'd', G); return { r, simdi, G, ek: c };
      }
      throw HATA('Masa çok meşgul, bir daha dene');
    }
    const oyna = (r, T, simdi, once, fn) => { const M = motor(T.ayar.harita); if (T.S) M.zaman(T.S); if (fn) fn(M, g.HARITA[T.ayar.harita].KARE); T.ev = r.kisi.findIndex(k => k.ev); T.yok = r.kisi.map((k, i) => k.bot || k.uzak || simdi - (r.gor[i] || 0) > KOPUK ? i : -1).filter(i => i >= 0); ilerlet(T, M); if (T.S.asama === 'bitti') { r.durum = 'bitti'; T.geri = []; } const uz = uzakFn(r, simdi); saat(T, M, simdi, uz, once); };
    const onayKalk = (r, T, simdi, once) => { if (T.on) T.on.bit = 1; T.bil = null; oyna(r, T, simdi, once); };
    // jeton: id.sıra.gizli
    async function kisiBul(j) { const m = /^([0-9a-f-]{36})\.(\d{1,2})\.([0-9a-f]{40})$/.exec(String(j || '')); sart(m, 'Bu masaya girişin yok'); const h = await ozet(m[3]); return { id: m[1], h, bul: () => depo.idyle(m[1]), sira: r => { const i = r.kisi.findIndex(k => k.h && esit(k.h, h)); sart(i >= 0, 'Bu masadaki yerin kapatılmış'); return i; } }; }
    const jetonla = async (r, i) => { const s = rasg(20); r.kisi[i].h = await ozet(s); return `${r.id}.${i}.${s}`; };
    async function cihazMi(c) { const A = await depo.ayarOku(), h = await ozet(String(c || '')); return !!A && (A.cihaz || []).some(x => esit(x.h, h) && x.son > simdiki()); }
    const adKontrol = (r, ad, ben = -1) => { sart(ad.length > 0, 'Adını yaz'); sart(!r.kisi.some((k, i) => i !== ben && k.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr')), 'Bu ad alınmış, başka bir ad yaz'); };
    const bosPiyon = (r, p) => { const D = r.kisi.map(k => k.piyon); if (Number.isInteger(p) && p >= 0 && p < 8 && !D.includes(p)) return p; return [0, 1, 2, 3, 4, 5, 6, 7].find(x => !D.includes(x)); };
    async function dene(ip, an, sinir, pencere) { const n = await depo.deneme(an + ':' + ip, simdiki() - pencere), t = await depo.deneme(an + ':*', simdiki() - pencere); sart(n < sinir && t < sinir * 12, 'Çok fazla yanlış deneme oldu, biraz sonra tekrar dene'); return () => depo.denemeYaz([an + ':' + ip, an + ':*'], simdiki()); }
    const sahipsiz = (r, simdi) => { const i = r.kisi.findIndex(k => k.ev); return i < 0 || simdi - (r.gor[i] || 0) > BEKLE ? 1 : 0; };
    const evSahibi = (r, i) => sart(r.kisi[i].ev, 'Bunu yalnız masayı açan yapar');
    function ayarAl(T, a) {
      const A = T.ayar, sy = (x, l, h, d) => Number.isInteger(x) && x >= l && x <= h ? x : d; if (!a) return;
      if (a.harita && Object.hasOwn(g.HARITA, a.harita)) A.harita = a.harita; if (a.sure !== undefined) A.sure = a.sure === 0 ? 0 : sy(a.sure, 20, 300, A.sure); if (['oto', 'gunduz', 'gece'].includes(a.gun)) A.gun = a.gun; if (['y', 'n', 'h'].includes(a.hiz)) A.hiz = a.hiz; if (typeof a.tv === 'boolean') A.tv = a.tv ? 1 : 0; if (a.para !== undefined) A.para = sy(a.para, 100, 100000, A.para);
      if (a.kural && typeof a.kural === 'object') { const K0 = g.MOTOR.KURAL0; for (const k in K0) if (Object.hasOwn(a.kural, k)) { const v = a.kural[k]; if (typeof K0[k] === 'boolean') { if (typeof v === 'boolean') A.kural[k] = v; } else A.kural[k] = sy(v, k === 'hedefTl' ? 1000 : 1, k === 'hedefTl' ? 1000000 : k === 'sureDk' ? 600 : 20, A.kural[k]); } }
    }

    // Aynı masa düzeninin üstünde ikinci oyun: tombala. Şifre, kod, TV ve kalp atışı ortaktır
    const TB = g.TOMBALA && g.TOMBALA.kur({ depo, yay, simdiki, sart, kisiBul, jetonla, cihazMi, temiz, zar6, rasg, adKontrol }), tombalaMi = r => TB && r.veri && r.veri.oyun === 'tombala';
    const IS = {
      async tb(b) { return TB.tb(b); },
      /* şifre */
      async durumSifre() { const A = await depo.ayarOku(); return { kurulu: !!(A && A.sifre) }; },
      async kurulum(b, ip) { const yanlis = await dene(ip, 'kur', 8, 3600000), A = await depo.ayarOku(); sart(A && A.kurulum, 'Kurulum kodu daha önce kullanılmış'); if (!esit(await ozet(String(b.kod || '').trim().toUpperCase()), A.kurulum)) { await yanlis(); throw HATA('Kurulum kodu yanlış'); } const s = String(b.sifre || ''); sart(s.length >= 6 && s.length <= 100, 'Şifre en az 6 karakter olsun'); const tuz = rasg(16), c = rasg(24); await depo.ayarYaz({ sifre: await sifreOz(s, tuz), tuz, kurulum: null, cihaz: [{ h: await ozet(c), son: simdiki() + 180 * GUN }] }); return { cihaz: c }; },
      async giris(b, ip) { const yanlis = await dene(ip, 'sif', 8, 900000), A = await depo.ayarOku(); sart(A && A.sifre, 'Önce şifre belirlenmeli'); if (!esit(await sifreOz(String(b.sifre || '').slice(0, 100), A.tuz), A.sifre)) { await yanlis(); throw HATA('Şifre yanlış'); } const c = rasg(24); await depo.ayarYaz({ cihaz: [...(A.cihaz || []).filter(x => x.son > simdiki()).slice(-9), { h: await ozet(c), son: simdiki() + 180 * GUN }] }); return { cihaz: c }; },
      async sifreDegis(b, ip) { sart(await cihazMi(b.cihaz), 'Önce şifrenle gir'); const yanlis = await dene(ip, 'sif', 8, 900000), A = await depo.ayarOku(); if (!esit(await sifreOz(String(b.eski || '').slice(0, 100), A.tuz), A.sifre)) { await yanlis(); throw HATA('Eski şifre yanlış'); } const s = String(b.sifre || ''); sart(s.length >= 6 && s.length <= 100, 'Şifre en az 6 karakter olsun'); const tuz = rasg(16), c = rasg(24); await depo.ayarYaz({ sifre: await sifreOz(s, tuz), tuz, cihaz: [{ h: await ozet(c), son: simdiki() + 180 * GUN }] }); return { cihaz: c }; },
      async cik(b) { const A = await depo.ayarOku(), h = await ozet(String(b.cihaz || '')); if (A) await depo.ayarYaz({ cihaz: (A.cihaz || []).filter(x => !esit(x.h, h)) }); return {}; },
      /* masa açma ve listesi: yalnız şifreyle girilmiş telefon */
      async masaAc(b) {
        if (b.oyun === 'tombala') return TB.ac(b);
        sart(await cihazMi(b.cihaz), 'Masa açmak için şifre gerekir'); const ad = temiz(b.ad, 14); sart(ad, 'Adını yaz'); await depo.temizle(simdiki() - 45 * GUN); const L = await depo.liste(); sart(L.length < 12, 'Çok fazla masa var, eskilerden birini sil');
        const r = { id: crypto.randomUUID(), v: 1, konu: rasg(16), izle: rasg(12), durum: 'lobi', kisi: [{ ad, piyon: Number.isInteger(b.piyon) && b.piyon >= 0 && b.piyon < 8 ? b.piyon : 0, ev: 1 }], veri: { ayar: { harita: 'mugla', sure: 60, hiz: 'n', para: 1500, kural: { ...g.MOTOR.KURAL0 } } }, gor: {} }; ayarAl(r.veri, b.ayar); const jeton = await jetonla(r, 0);
        for (let n = 0; ; n++) { r.kod = zar6(); if (await depo.ekle(r)) break; sart(n < 8, 'Masa açılamadı, bir daha dene'); } await depo.gor(r.id, 0, simdiki()); return { jeton };
      },
      async masalar(b) { sart(await cihazMi(b.cihaz), 'Önce şifrenle gir'); return { masa: (await depo.liste()).map(r => ({ id: r.id, durum: r.durum, kisi: r.kisi.map(k => k.ad), harita: r.harita, oyun: r.oyun || null, tur: r.tur || 0, an: r.guncel })) }; },
      async masaGir(b) { sart(await cihazMi(b.cihaz), 'Önce şifrenle gir'); let jeton; await islem(() => depo.idyle(String(b.id)), async r => { jeton = await jetonla(r, r.kisi.findIndex(k => k.ev)); }); return { jeton }; },
      async masaSil(b) { sart(await cihazMi(b.cihaz), 'Önce şifrenle gir'); const r = await depo.idyle(String(b.id)); if (r) { await depo.sil(r.id); await yay(r.konu, 'kapandi', {}); } return {}; },
      /* katılma */
      async katil(b, ip) {
        const kod = String(b.kod || '').replace(/\D/g, ''); sart(kod.length === 6, 'Kod 6 haneli'); const yanlis = await dene(ip, 'kod', 15, 900000), ad = temiz(b.ad, 14);
        // Dönüş kodu: ev sahibinin verdiği tek kullanımlık kodla kendi yerine geri girer
        const d = await depo.donusle(kod); if (d) { let jeton; await islem(() => depo.idyle(d.id), async r => { const D = r.veri.donus; sart(D && D.kod === kod && D.son > simdiki(), 'Kodun süresi dolmuş'); jeton = await jetonla(r, D.i); r.veri.donus = null; r.kisi[D.i].uzak = 0; }); await depo.gor(d.id, +jeton.split('.')[1], simdiki()); return { jeton }; }
        const m = await depo.kodla(kod); if (!m) { await yanlis(); throw HATA('Bu kodla açık masa yok'); }
        if (tombalaMi(m)) return TB.katil(m, b);
        if (b.bak) return { kisi: m.kisi.map(k => ({ ad: k.ad, piyon: k.piyon })), dolu: m.kisi.length >= EN || m.durum !== 'lobi' ? 1 : 0 };
        let jeton, i; await islem(() => depo.idyle(m.id), async r => { sart(r.durum === 'lobi', 'Oyun başlamış, bu masa kapalı'); sart(r.kisi.length < EN, 'Masa dolu'); adKontrol(r, ad); i = r.kisi.push({ ad, piyon: bosPiyon(r, b.piyon) }) - 1; r.gor[i] = simdiki(); jeton = await jetonla(r, i); await depo.gor(r.id, i, simdiki()); }); return { jeton };
      },
      async durum(b) {
        if (b.izle) { const r = await depo.izle(String(b.izle)); sart(r, 'Masa bulunamadı'); if (tombalaMi(r)) return TB.durum(r, -1); return { ...gorunum(r, simdiki(), 1), konu: r.konu, ben: -1, sohbet: [] }; }
        const k = await kisiBul(b.jeton), r = await k.bul(); sart(r, 'Masa bulunamadı'); const i = k.sira(r); await depo.gor(r.id, i, simdiki()); r.gor[i] = simdiki(); if (tombalaMi(r)) return TB.durum(r, i); if (r.kisi[i].uzak) await dondu(k); if (b.v === r.v) return { v: r.v, ayni: 1, simdi: simdiki(), son: r.veri.son || 0 };
        return { ...gorunum(r, simdiki(), 1), konu: r.konu, ben: i, kod: r.durum === 'lobi' ? r.kod : null, izle: r.kisi[i].ev ? r.izle : null, teklifim: r.veri.zf ? r.veri.zf.t[i] : undefined, sohbet: await depo.sohOku(r.id) };
      },
      // Kalp atışı: bağlı olduğunu bildirir, kaçırdığı sürüm varsa öğrenir
      async gor(b) { const yok = (r, i) => r.kisi.map((x, j) => !x.bot && j !== i && simdiki() - (r.gor[j] || 0) > KOPUK ? j : -1).filter(j => j >= 0); if (b.izle) { const r = await depo.izle(String(b.izle)); sart(r, 'Masa kapatılmış'); return { v: r.v, simdi: simdiki(), yok: yok(r, -1), sy: sahipsiz(r, simdiki()) }; } const k = await kisiBul(b.jeton), r = await depo.kisa(k.id); sart(r, 'Masa kapatılmış'); const i = k.sira(r); await depo.gor(k.id, i, simdiki()); if (r.kisi[i].uzak) await dondu(k); r.gor[i] = simdiki(); return { v: r.v, simdi: simdiki(), yok: yok(r, i), sy: sahipsiz(r, simdiki()) }; },
      /* salon */
      async salon(b) { const k = await kisiBul(b.jeton); const { G } = await islem(k.bul, async (r, T) => {
        const i = k.sira(r); sart(r.durum === 'lobi', 'Oyun başladı'); const h = b.h || {};
        if (h.ad !== undefined) { const ad = temiz(h.ad, 14); adKontrol(r, ad, i); r.kisi[i].ad = ad; }
        if (h.piyon !== undefined) { sart(Number.isInteger(h.piyon) && h.piyon >= 0 && h.piyon < 8, 'Piyon seç'); const o = r.kisi.findIndex(x => x.piyon === h.piyon); sart(o < 0 || o === i || r.kisi[o].bot, 'Bu piyonu başkası seçti'); if (o >= 0 && o !== i) r.kisi[o].piyon = r.kisi[i].piyon; r.kisi[i].piyon = h.piyon; }
        if (h.git) { sart(!r.kisi[i].ev, 'Masayı açan ayrılamaz, masayı silebilir'); r.kisi.splice(i, 1); await kaydir(r, i); }
        if (h.ayar) { evSahibi(r, i); ayarAl(T, h.ayar); }
        if (h.bot) { evSahibi(r, i); sart(r.kisi.length < EN, 'Masa dolu'); const D = r.kisi.map(x => x.ad); r.kisi.push({ ad: BOTAD.find(x => !D.includes(x)), piyon: bosPiyon(r), bot: 1 }); }
        if (Number.isInteger(h.cikar)) { evSahibi(r, i); sart(r.kisi[h.cikar] && !r.kisi[h.cikar].ev, 'Oyuncuyu seç'); r.kisi.splice(h.cikar, 1); await kaydir(r, h.cikar); }
      }); return G; },
      async basla(b) { const k = await kisiBul(b.jeton); const { G } = await islem(k.bul, async (r, T, simdi) => {
        const i = k.sira(r); evSahibi(r, i); sart(r.durum === 'lobi', 'Oyun zaten başladı'); const n = r.kisi.length, K = T.ayar.kural; sart(n >= 2, 'En az iki oyuncu gerekir'); sart(!K.piyon || n >= 3, 'Piyon Özellikleri için en az üç oyuncu gerekir');
        const M = motor(T.ayar.harita); if (K.piyon && K.piyonOto) { const P = [0, 1, 2, 3, 4, 5, 6, 7]; for (let a = 7; a > 0; a--) { const c = crypto.getRandomValues(new Uint32Array(1))[0] % (a + 1); [P[a], P[c]] = [P[c], P[a]]; } r.kisi.forEach((x, a) => { x.piyon = P[a]; }); }
        // Oturma sırası karılır: kim kimden sonra oynayacak baştan belli olmasın
        T.S = M.yeni(r.kisi.map(x => x.ad), T.ayar.para, [...crypto.getRandomValues(new Uint32Array(4))], r.id, null, K, r.kisi.map(x => x.piyon)); r.durum = 'oyun'; r.kod = null; T.kn = T.bitti = T.takasSay = T.kalan = 0; T.kan = ''; T.art = T.zf = T.tk = null; onaySil(T); T.geri = []; T.kodH = -1; T.botT = {}; T.bas = simdi; T.donus = null;
        oyna(r, T, simdi, acik(T.S)); void i;
      }); return G; },
      /* oyun */
      async yap(b) { const k = await kisiBul(b.jeton); const { G } = await islem(k.bul, async (r, T, simdi, once) => {
        const i = k.sira(r), h = b.h || {}, S = T.S; sart(r.durum !== 'ara', 'Oyuna ara verildi'); sart(r.durum === 'oyun', 'Oyun sürmüyor'); r.kisi[i].uzak = 0; r.gor[i] = simdi;
        const oynat = (M, K) => {
          const ka = karar(T, M); sart(ka, 'Şu an bir işlem yok'); const bende = ka.kim.includes(i), t = String(h.t), is0 = S.is[0], poz = Number.isInteger(h.p) && h.p >= 0 && h.p < 40 ? h.p : -1, so = e => sart(!e, e);
          const sira = (...L) => { sart(bende && L.includes(ka.tip), 'Sıra sende değil'); sart(h.kn === undefined || h.kn === T.kn, 'Bu karar geçti'); };
          if (t === 'zar') { sira('zar', 'kodes'); if (ka.tip === 'kodes') so(M.kodesZar(S)); return zarla(T, M); }
          if (t === 'onay') { sira('onay'); return onayla(T, i); }
          if (t === 'kefalet') { sira('kodes'); so(M.kefalet(S)); return adimYaz(T, 'kefalet', { kim: i }); } if (t === 'kartCik') { sira('kodes'); so(M.cikisKarti(S)); return adimYaz(T, 'kefalet', { kim: i, kart: 1 }); }
          if (t === 'al') { sira('al'); so(M.al(S)); return adimYaz(T, 'al', { kim: i, poz: is0.poz }); } if (t === 'almadi') { sira('al'); return so(M.almadi(S)); }
          if (t === 'gaz') { sira('gaz'); so(M.gazSec(S, !!h.e)); return adimYaz(T, 'yuru'); } if (t === 'otobus') { sira('otobus'); so(M.otobusSec(S, h.n)); return adimYaz(T, 'yuru'); } if (t === 'ulasim') { sira('ulasim'); so(M.ulasimSec(S, !!h.e)); return adimYaz(T, 'yuru'); }
          if (t === 'bitir') { sira('bitir'); return sart(sonraki(T, M), 'Önce bu hamleyi bitir'); }
          if (t === 'iflas') { sira('borc'); so(M.iflas(S)); return adimYaz(T, 'iflas', { kim: i }); }
          if (t === 'koy' || t === 'sok' || t === 'ipotek') { sart(bende && TIP[ka.tip], 'Bunu sıran gelince yaparsın'); sart(M.kimin(S, poz) === i, 'Bu tapu senin değil'); so(M[t](S, poz)); T.ugras = 1; return adimYaz(T, t, { kim: i, poz }); }
          if (t === 'bosalt') { sart(bende && TIP[ka.tip], 'Bunu sıran gelince yaparsın'); sart(ARSA.includes(h.g), 'Takımı seç'); so(M.bosalt(S, h.g, i)); T.ugras = 1; return adimYaz(T, 'sok', { kim: i }); }
          if (t === 'artir') { sart(ka.tip === 'artirma' && bende, T.art && T.art.kim === i ? 'En yüksek teklif zaten senin' : 'Teklif veremezsin'); const f = h.f; sart(Number.isInteger(f) && f >= (T.art.en ? T.art.en + 10 : 10), `Teklif en az ${M.tl(T.art.en ? T.art.en + 10 : 10)} olur`); sart(f <= S.o[i].para, 'Paran yetmiyor'); artVer(T, i, f); return artBak(T, M); }
          if (t === 'cekil') { sart(ka.tip === 'artirma' && bende, 'Çekilecek artırma yok'); T.art.cek.push(i); return artBak(T, M); }
          if (t === 'zarf') { sart(ka.tip === 'zarf' && bende, 'Teklifin alındı'); const f = h.f; sart(f === 0 || Number.isInteger(f) && f >= M.zarfEn(is0), `Teklif en az ${M.tl(M.zarfEn(is0))} olur`); sart(f <= S.o[i].para, 'Paran yetmiyor'); return zarfVer(T, M, i, f); }
          if (t === 'takas') { sart(bende && TIP[ka.tip], 'Takası sırası gelen teklif eder'); sart((T.takasSay || 0) < 5, 'Bu sırada en fazla 5 teklif yapılır'); const q = takasTemiz(h.x); sart(q && q.a === i, 'Takası düzelt'); T.kalan = T.son ? Math.max(0, T.son - simdi) : 0; return takasAc(T, M, q); }
          if (t === 'takasGeri') { sart(T.tk && (T.tk.cevap === T.tk.t.b ? T.tk.t.a : T.tk.t.b) === i, 'Geri alınacak teklif yok'); const x = T.tk; T.tk = null; return adimYaz(T, 'takasRet', { kim: i, tk: x.t, geri: 1 }); }
          if (t === 'takasCevap') { sart(ka.tip === 'takas' && bende, 'Cevap bekleyen teklif yok'); sart(h.no === undefined || h.no === T.tk.no, 'Teklif değişti'); if (h.c !== 'karsi') return takasCevap(T, M, h.c === 'kabul' ? 'kabul' : 'ret');
            const q = takasTemiz(h.x), e = T.tk; sart(q && q.a === e.t.a && q.b === e.t.b, 'Takası düzelt'); sart(e.no < 5, 'Pazarlık uzadı, kabul et ya da reddet'); so(M.takasEngel(S, q)); T.tk = { t: q, cevap: e.cevap === q.b ? q.a : q.b, no: e.no + 1 }; return; }
          if (t === 'ayril') { const e = M.ayrilEngel(S, i); sart(!T.art && !T.tk && !T.zf, 'Önce bekleyen işlem bitsin'); so(e); onaySil(T); M.ayril(S, i); return adimYaz(T, 'iflas', { kim: i, ayrildi: 1 }); }
          throw HATA('Bilinmeyen işlem');
        };
        // Onay bir karar değildir; geri alma ondan önceki karara döner
        oyna(r, T, simdi, once, (M, K) => { const ne = neYapti(T, M, K, h), a = ne && anlik(T); oynat(M, K); if (a) geriYaz(T, a, i, ne); });
      }); return G; },
      // Süre doldu ya da bilgisayarın sırası: telefonlardan biri haber verir, zamanı sunucu denetler
      async tik(b) {
        const k = b.izle ? null : await kisiBul(b.jeton), bul = k ? k.bul : () => depo.izle(String(b.izle)); if (b.oyun === 'tombala') return TB.tik(k, b);
        const c = await islem(bul, async (r, T, simdi, once) => {
          if (k) { const i = k.sira(r); r.gor[i] = simdi; } if (r.durum !== 'oyun' || !T.uyan || simdi < T.uyan - 40) return false;
          if (simdi - T.uyan > OLU) { r.durum = 'ara'; T.oto = 1; T.araKalan = 30000; T.k = T.k || null; return; } // kimse yokken oyun kendi kendine bitmesin
          const M = motor(T.ayar.harita), ka = karar(T, M); if (!ka) return false; const uz = uzakFn(r, simdi), B = ka.kim.filter(uz);
          if (!B.length && (!T.son || simdi < T.son - 40)) return false;
          if (!B.length && ka.tip !== 'artirma' && ka.tip !== 'zarf' && !(ka.tip === 'onay' && ka.kim.length > 1)) { const x = ka.kim[0], g0 = r.gor[x] || 0; if (simdi - g0 > KOPUK) { if (simdi < g0 + BEKLE) { T.son = T.uyan = g0 + BEKLE; return; } r.kisi[x].uzak = 1; B.push(x); } }
          oyna(r, T, simdi, once, (M2, K) => { if (B.length) { if (ka.tip === 'onay') { for (const x of B) onayla(T, x); } else if (ka.tip === 'zarf') for (const x of B) { if (T.zf && T.zf.t[x] === undefined && karar(T, M).tip === 'zarf') botOyna(T, M, K, x, ka); } else botOyna(T, M, K, B[Math.floor(R() * B.length)], ka); } else { const a = TIP[ka.tip] || ka.tip === 'takas' ? anlik(T) : null; sureDoldu(T, M, K, ka); if (a) geriYaz(T, a, ka.kim[0], 'süresi doldu, kendiliğinden oynandı'); } });
        }); return c.ayni ? { v: c.r.v, ayni: 1, simdi: c.simdi, uyan: c.r.veri.uyan || 0 } : c.G;
      },
      /* ev sahibi */
      async ev(b) { const k = await kisiBul(b.jeton), h = b.h || {}; let kod = null; const { G } = await islem(k.bul, async (r, T, simdi, once) => {
        const i = k.sira(r); r.gor[i] = simdi; if (!((h.t === 'devam' || h.t === 'yerine') && sahipsiz(r, simdi))) evSahibi(r, i);
        if (h.t === 'ara') { sart(r.durum === 'oyun', 'Oyun sürmüyor'); motor(T.ayar.harita).zaman(T.S); r.durum = 'ara'; T.oto = 0; T.araKalan = Math.max(15000, T.son - simdi); return; }
        if (h.t === 'devam') { sart(r.durum === 'ara', 'Oyun zaten sürüyor'); r.durum = 'oyun'; if (T.S.sure) T.S.sure.son = simdi; T.bas = simdi; T.son = T.k && !sureMs(T, T.k.tip) ? 0 : simdi + Math.max(15000, T.araKalan || 0); T.tavan = T.son && T.son + 90000; T.oto = T.araKalan = 0; const uz = uzakFn(r, simdi); T.uyan = T.k && T.k.kim.some(uz) ? simdi + 1500 : T.son; if (!yavas(T) && (T.on || T.bil)) onayKalk(r, T, simdi, once); return; }
        if (h.t === 'ayar') { const a = h.ayar || {}, tip = T.k && T.k.tip, L0 = tip ? sureMs(T, tip) : 0; ayarAl(T, { sure: a.sure, hiz: a.hiz, tv: a.tv, gun: a.gun });
          // Süre ya da hız oyun ortasında değişirse bekleyen karara da işler
          const L = tip ? sureMs(T, tip) : 0; if (L !== L0) { if (r.durum === 'ara') T.araKalan = L; else if (r.durum === 'oyun') { T.bas = Math.max(T.bas || 0, simdi); T.son = L ? T.bas + L : 0; T.kalan = 0; T.tavan = L ? T.son + 90000 : 0; if (!T.k.kim.some(uzakFn(r, simdi))) T.uyan = T.son; } }
          // Yavaştan çıkılınca bekleyen onay kalkar, oyun kendiliğinden yürür
          if (!yavas(T) && r.durum === 'oyun' && (T.on || T.bil)) onayKalk(r, T, simdi, once); return; }
        // Telefonu kapanan oyuncunun yerine, o dönene kadar bilgisayar oynar
        if (h.t === 'yerine') { const p = r.kisi[h.i]; sart(p && !p.bot, 'Oyuncuyu seç'); sart(simdi - (r.gor[h.i] || 0) > KOPUK, 'Bu oyuncu masada'); p.uzak = 1; if (r.durum === 'oyun' && T.k && T.k.kim.includes(h.i)) T.uyan = Math.max(simdi, T.bas || 0) + 1200; return; }
        if (h.t === 'geri') { sart(r.durum === 'oyun', 'Oyun sürmüyor'); const L = T.geri || []; sart(L.length, 'Geri alınacak hamle yok'); sart(h.no === L[L.length - 1].no, 'Bu arada yeni bir hamle oldu, menüden bir daha bak'); oyna(r, T, simdi, once, () => geriAl(T, r.kisi[i].ad)); return; }
        if (h.t === 'cikar') { const p = r.kisi[h.i]; sart(p && !p.ev && !p.bot, 'Oyuncuyu seç'); p.bot = 1; p.h = null; p.uzak = 0; const uz = uzakFn(r, simdi); if (r.durum === 'oyun' && T.k && T.k.kim.some(uz)) { const u = Math.max(simdi, T.bas || 0) + 1200; T.uyan = T.uyan ? Math.min(T.uyan, u) : u; } return; }
        if (h.t === 'donus') { const p = r.kisi[h.i]; sart(p && !p.ev && !p.bot, 'Oyuncuyu seç'); kod = zar6(); T.donus = { kod, i: h.i, son: simdi + 3600000 }; return; }
        if (h.t === 'bitir') { sart(r.durum === 'oyun' || r.durum === 'ara', 'Oyun sürmüyor'); r.durum = 'oyun'; T.art = T.zf = T.tk = null; onaySil(T); oyna(r, T, simdi, once, M => { const e = M.finalAc(T.S); sart(!e, e); }); return; }
        if (h.t === 'yeniden') { sart(r.durum === 'bitti', 'Oyun daha bitmedi'); r.durum = 'lobi'; T.geri = []; T.S = null; T.k = null; T.uyan = T.son = 0; T.art = T.zf = T.tk = null; onaySil(T); r.kisi.forEach(x => { x.uzak = 0; }); r.kod = zar6(); return; }
        throw HATA('Bilinmeyen işlem');
      }); return { ...G, donus: kod }; },
      // Telefondaki bekçinin yakaladığı sorun: kayda düşer ki nedeni sonradan bulunabilsin
      async sorun(b) { const k = await kisiBul(b.jeton), a = 'sorun:' + k.id ; if (await depo.deneme(a, simdiki() - 600000) >= 10) return {}; await depo.denemeYaz([a], simdiki()); const y = x => String(x === undefined ? '' : x).replace(/[^\p{L}\p{N} .,:;()_\/-]/gu, ' ').slice(0, 160); console.error('SORUN', JSON.stringify({ sr: b.sr | 0, ne: y(b.ne), ek: y(b.ek), tip: y(b.tip), kn: b.kn | 0, v: b.v | 0, cihaz: y(b.cihaz) })); return {}; },
      /* sohbet */
      async soh(b) { const k = await kisiBul(b.jeton), r = await depo.kisa(k.id); sart(r, 'Masa kapatılmış'); const i = k.sira(r), m = temiz(b.m, 160); sart(m, 'Mesaj boş'); sart(await depo.deneme('soh:' + r.id + i, simdiki() - 10000) < 8, 'Biraz yavaş, mesajların geçiyor'); await depo.denemeYaz(['soh:' + r.id + i], simdiki()); const x = { i, ad: r.kisi[i].ad, m, an: simdiki() }; await depo.sohEkle(r.id, x); await yay(r.konu, 'soh', x); return x; }
    };
    async function dondu(k) { try { await islem(k.bul, async (r, T, simdi) => { const i = k.sira(r); if (!r.kisi[i].uzak) return false; r.kisi[i].uzak = 0; r.gor[i] = simdi; if (r.durum === 'oyun' && T.k && T.k.kim.includes(i)) { if (T.son) T.son = Math.max(T.son, simdi + 20000); if (!T.k.kim.some(uzakFn(r, simdi))) T.uyan = T.son; } }); } catch (e) {} }
    async function kaydir(r, i) { const y = {}; for (const a in r.gor) if (+a !== i) y[+a > i ? +a - 1 : a] = r.gor[a]; r.gor = y; await depo.gorKur(r.id, y); }
    function takasTemiz(x) { if (!x || typeof x !== 'object') return null; const L = a => Array.isArray(a) && a.length <= 28 && a.every(p => Number.isInteger(p) && p > 0 && p < 40) && new Set(a).size === a.length ? a.slice() : null, s = n => Number.isInteger(n) && n >= 0 && n < 1e6, am = L(x.am), bm = L(x.bm); return am && bm && [x.a, x.b, x.ap, x.bp, x.ak, x.bk].every(s) && x.a < EN && x.b < EN ? { a: x.a, b: x.b, am, bm, ap: x.ap, bp: x.bp, ak: x.ak, bk: x.bk } : null; }
    // Sayfası eski kalmış telefon yeni pencereleri tanımaz ve oyunu durdurur: hamlesi alınmaz, ne yapacağı söylenir
    return async (b, ip) => { try { sart(b && typeof b === 'object' && Object.hasOwn(IS, b.is), 'Bilinmeyen istek'); sart(!ESKI_OLMAZ.includes(b.is) || b.sr >= SURUMU, 'Uygulama yenilendi. Sayfayı bir kez yenile, oyun kaldığı yerden sürer'); return { ok: 1, sr: SURUMU, ...await IS[b.is](b, String(ip || '?').slice(0, 60)) }; } catch (e) { if (e && e.oyun) return { ok: 0, hata: e.message }; console.error(e); return { ok: 0, hata: 'Sunucuda bir sorun oldu, bir daha dene', ic: 1 }; } };
  }
  g.MASA = { kur, ozet, acik, _: { karar, ilerlet, botOyna, motor } };
})(globalThis);
