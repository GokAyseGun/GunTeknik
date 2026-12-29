// 3B kabartma tahta ve piyon hareketi (WebGL2). TAHTA.kur(tuval) -> sahne; sahne.oyun(d) -> { sure, kare(t) }
(function (g) {
  'use strict';
  let V_ = g.VERI, { KARE, GRUP } = V_; const R90 = Math.PI / 2, D = 320; // D: şerit dokusunda birim başına piksel
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), yum = x => { x = cl(x); return x * x * (3 - 2 * x); }, kar = (a, b, t) => a + (b - a) * t;
  const LACI = '#1B2342', ZEMIN = '#C6DBC9', CIZGI = '#1E2A2C';
  const dondur = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - z * s, x * s + z * c]; };
  // Kare merkezinin kendi kenar çerçevesindeki x'i (alt kenar, sağdan sola)
  const yerX = k => k ? 5 - k : 5.3;

  /* ---------- dokular: aynı çizim bir renk, bir de yükseklik tuvaline ---------- */
  const fnt = (px, w = 700) => `${w} ${px}px Gabarito, sans-serif`;
  function cizer(c, yuk) {
    const o = { c, r: (renk, h) => { if (!yuk) return renk; const v = Math.round(h * 255); return `rgb(${v},${v},${v})`; } };
    o.dol = (renk, h, fn) => { c.fillStyle = o.r(renk, h); c.beginPath(); fn(c); c.fill('evenodd'); };
    o.cek = (renk, h, w, fn) => { c.strokeStyle = o.r(renk, h); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); fn(c); c.stroke(); };
    o.yaz = (s, x, y, px, renk = LACI, w = 700, en = 1e3, h = .8) => { c.font = fnt(px, w); const m = c.measureText(s).width; if (m > en) c.font = fnt(px * en / m, w); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.r(renk, h); c.fillText(s, x, y); };
    o.ic = (x, y, s, a, fn) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); fn(); c.restore(); };
    return o;
  }
  const daire = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }, kutu = (c, x, y, w, h, r) => c.roundRect(x, y, w, h, r);
  // Simgeler: kendi çizimlerimiz, yaklaşık -100..100 aralığında
  const SIM = {
    tren(o) { // önden tren
      o.dol('#23282E', .92, c => kutu(c, -62, -88, 124, 150, [44, 44, 16, 16]));
      o.dol('#C6DBC9', .55, c => { kutu(c, -46, -58, 42, 46, 9); kutu(c, 4, -58, 42, 46, 9); }); o.dol('#C6DBC9', .6, c => kutu(c, -22, -78, 44, 11, 5));
      o.dol('#E9B52E', 1, c => { daire(c, -36, 22, 12); daire(c, 36, 22, 12); }); o.dol('#B9C6BC', .7, c => kutu(c, -14, 8, 28, 30, 5));
      o.cek('#23282E', .85, 11, c => { c.moveTo(-40, 66); c.lineTo(-66, 100); c.moveTo(40, 66); c.lineTo(66, 100); }); o.cek('#23282E', .85, 9, c => { c.moveTo(-50, 82); c.lineTo(50, 82); });
    },
    vapur(o) { // yandan şehir hatları vapuru
      o.dol('#23282E', .92, c => { c.moveTo(-104, 22); c.lineTo(104, 22); c.quadraticCurveTo(98, 56, 76, 62); c.lineTo(-80, 62); c.quadraticCurveTo(-98, 54, -104, 22); });
      o.dol('#23282E', .86, c => { kutu(c, -78, -12, 150, 30, 6); kutu(c, -58, -44, 104, 28, 6); }); o.dol('#C22A33', 1, c => kutu(c, -14, -92, 30, 46, 4)); o.dol('#23282E', 1, c => kutu(c, -16, -96, 34, 14, 4));
      o.dol('#C6DBC9', .55, c => { for (let i = 0; i < 7; i++) kutu(c, -68 + i * 20, -5, 11, 14, 3); for (let i = 0; i < 5; i++) kutu(c, -48 + i * 19, -37, 11, 12, 3); });
      o.cek('#2C6FA8', .7, 8, c => { for (let i = 0; i < 5; i++) { c.moveTo(-108 + i * 44, 84); c.quadraticCurveTo(-97 + i * 44, 72, -86 + i * 44, 84); c.quadraticCurveTo(-75 + i * 44, 96, -64 + i * 44, 84); } });
    },
    ampul(o) {
      o.dol('#F0C62B', .95, c => { c.moveTo(-28, 44); c.bezierCurveTo(-30, 12, -64, 4, -64, -36); c.bezierCurveTo(-64, -112, 64, -112, 64, -36); c.bezierCurveTo(64, 4, 30, 12, 28, 44); });
      o.cek(CIZGI, .7, 7, c => { c.moveTo(-28, 44); c.bezierCurveTo(-30, 12, -64, 4, -64, -36); c.bezierCurveTo(-64, -112, 64, -112, 64, -36); c.bezierCurveTo(64, 4, 30, 12, 28, 44); c.closePath(); });
      o.dol(CIZGI, 1, c => { c.moveTo(12, -74); c.lineTo(-28, -20); c.lineTo(-4, -20); c.lineTo(-14, 24); c.lineTo(28, -34); c.lineTo(4, -34); c.closePath(); });
      o.dol('#5A646B', .95, c => { kutu(c, -27, 52, 54, 12, 6); kutu(c, -23, 69, 46, 12, 6); kutu(c, -13, 86, 26, 10, 5); });
    },
    su(o) {
      const yol = c => { c.moveTo(0, -96); c.bezierCurveTo(26, -48, 66, -12, 66, 30); c.bezierCurveTo(66, 108, -66, 108, -66, 30); c.bezierCurveTo(-66, -12, -26, -48, 0, -96); };
      o.dol('#3A8FCB', .95, yol); o.cek(CIZGI, .7, 7, c => { yol(c); c.closePath(); });
      o.cek('#E8F3F4', 1, 10, c => { c.moveTo(-38, 34); c.quadraticCurveTo(-34, 62, -8, 68); }); o.cek('#E8F3F4', .8, 6, c => { for (const y of [2, 24]) { c.moveTo(-22, y); c.quadraticCurveTo(-5, y - 14, 10, y); c.quadraticCurveTo(26, y + 14, 42, y); } });
    },
    fon(o) { // madeni para kulesi
      const p = (x, y) => { o.dol('#8A6414', .75, c => c.ellipse(x, y + 13, 42, 17, 0, 0, 7)); o.dol('#E3B23A', .92, c => c.ellipse(x, y, 42, 17, 0, 0, 7)); o.cek('#8A6414', .7, 4, c => c.ellipse(x, y, 42, 17, 0, 0, 7)); };
      for (let i = 0; i < 3; i++) p(-46, 62 - i * 20); for (let i = 0; i < 2; i++) p(48, 66 - i * 20);
      o.dol('#2C5FB8', .95, c => daire(c, 6, -36, 58)); o.cek('#E3B23A', 1, 8, c => daire(c, 6, -36, 54)); o.yaz('₺', 6, -34, 78, '#FFFFFF', 800, 200, 1);
    },
    vergi(o) {
      o.dol('#F4F1E4', .85, c => { c.moveTo(-54, -84); c.lineTo(54, -84); c.lineTo(54, 78); for (let i = 0; i < 6; i++) { c.lineTo(45 - i * 18, 92); c.lineTo(36 - i * 18, 78); } c.closePath(); });
      o.cek(CIZGI, .7, 6, c => { c.moveTo(-54, -84); c.lineTo(54, -84); c.lineTo(54, 78); for (let i = 0; i < 6; i++) { c.lineTo(45 - i * 18, 92); c.lineTo(36 - i * 18, 78); } c.closePath(); });
      o.yaz('%', 0, -30, 88, '#C22A33', 800, 200, 1); o.cek('#7E8A84', .7, 6, c => { for (const y of [22, 40, 58]) { c.moveTo(-34, y); c.lineTo(y === 58 ? 8 : 34, y); } });
    },
    elmas(o) {
      const dis = c => { c.moveTo(-48, -62); c.lineTo(48, -62); c.lineTo(86, -20); c.lineTo(0, 82); c.lineTo(-86, -20); c.closePath(); };
      o.dol('#8FC9E6', .9, dis); o.dol('#C9E8F5', 1, c => { c.moveTo(-48, -62); c.lineTo(0, -62); c.lineTo(-34, -20); c.lineTo(-86, -20); c.closePath(); c.moveTo(-34, -20); c.lineTo(34, -20); c.lineTo(0, 82); c.closePath(); });
      o.dol('#5FA6CB', .8, c => { c.moveTo(34, -20); c.lineTo(86, -20); c.lineTo(0, 82); c.closePath(); });
      o.cek(CIZGI, .65, 6, c => { dis(c); c.moveTo(-86, -20); c.lineTo(86, -20); c.moveTo(0, -62); c.lineTo(-34, -20); c.lineTo(0, 82); c.lineTo(34, -20); c.lineTo(0, -62); });
    },
    ok(o) { o.dol('#C22A33', 1, c => { c.moveTo(-104, 0); c.lineTo(-46, -42); c.lineTo(-46, -17); c.lineTo(100, -17); c.lineTo(84, 0); c.lineTo(100, 17); c.lineTo(-46, 17); c.lineTo(-46, 42); c.closePath(); }); },
    parmak(o) { // demir parmaklıklı pencere
      o.dol('#5B4630', .9, c => { kutu(c, -84, -84, 168, 168, 12); kutu(c, -66, -66, 132, 132, 4); }); o.dol('#1C2333', .15, c => kutu(c, -66, -66, 132, 132, 4));
      o.dol('#E9DDA8', .3, c => { daire(c, 24, -26, 19); }); o.dol('#1C2333', .15, c => daire(c, 33, -32, 16));
      for (const x of [-40, -13, 13, 40]) { o.dol('#AEB8BD', 1, c => kutu(c, x - 6, -68, 12, 136, 5)); } o.dol('#AEB8BD', .95, c => { kutu(c, -68, 16, 136, 11, 5); });
    },
    kelepce(o) {
      for (const [x, y] of [[-46, 26], [46, 26]]) { o.cek(CIZGI, .7, 26, c => daire(c, x, y, 38)); o.cek('#C3CCD0', 1, 16, c => daire(c, x, y, 38)); }
      o.dol(CIZGI, .7, c => { kutu(c, -66, -36, 40, 32, 8); kutu(c, 26, -36, 40, 32, 8); }); o.dol('#C3CCD0', 1, c => { kutu(c, -61, -31, 30, 22, 5); kutu(c, 31, -31, 30, 22, 5); });
      o.cek(CIZGI, .8, 15, c => { c.moveTo(-40, -46); c.quadraticCurveTo(0, -96, 40, -46); }); o.c.setLineDash([12, 14]); o.cek('#C3CCD0', 1, 8, c => { c.moveTo(-40, -46); c.quadraticCurveTo(0, -96, 40, -46); }); o.c.setLineDash([]);
    },
    ucak(o) { // üstten yolcu uçağı
      const g = c => { c.moveTo(0, -104); c.quadraticCurveTo(15, -92, 15, -62); c.lineTo(15, -30); c.lineTo(100, 30); c.lineTo(100, 50); c.lineTo(15, 22); c.lineTo(12, 66); c.lineTo(38, 88); c.lineTo(38, 102); c.lineTo(0, 90); c.lineTo(-38, 102); c.lineTo(-38, 88); c.lineTo(-12, 66); c.lineTo(-15, 22); c.lineTo(-100, 50); c.lineTo(-100, 30); c.lineTo(-15, -30); c.lineTo(-15, -62); c.quadraticCurveTo(-15, -92, 0, -104); };
      o.dol('#23282E', .92, g); o.dol('#C6DBC9', .6, c => { c.moveTo(-9, -72); c.quadraticCurveTo(0, -84, 9, -72); c.lineTo(8, -64); c.lineTo(-8, -64); c.closePath(); });
      o.dol('#E9B52E', 1, c => { kutu(c, -54, -4, 13, 26, 5); kutu(c, 41, -4, 13, 26, 5); }); o.dol('#C22A33', 1, c => { c.moveTo(-4, 60); c.lineTo(4, 60); c.lineTo(3, 88); c.lineTo(-3, 88); c.closePath(); });
    },
    tekne(o) { // Dalyan'ın tenteli kanal teknesi
      o.dol('#23282E', .92, c => { c.moveTo(-104, 14); c.quadraticCurveTo(-40, 26, 60, 20); c.quadraticCurveTo(92, 14, 108, -8); c.quadraticCurveTo(104, 40, 76, 60); c.lineTo(-78, 60); c.quadraticCurveTo(-98, 48, -104, 14); });
      o.dol('#C22A33', 1, c => { c.moveTo(-84, -58); c.lineTo(52, -58); c.lineTo(62, -40); c.lineTo(-90, -40); c.closePath(); }); o.dol('#F4F1E4', 1, c => { for (let i = 0; i < 4; i++) { c.moveTo(-68 + i * 36, -58); c.lineTo(-52 + i * 36, -58); c.lineTo(-51 + i * 38, -40); c.lineTo(-70 + i * 38, -40); c.closePath(); } });
      o.cek('#23282E', .85, 7, c => { for (const x of [-76, -30, 16, 48]) { c.moveTo(x, -40); c.lineTo(x, 18); } }); o.cek('#C6DBC9', .6, 6, c => { c.moveTo(-88, 34); c.quadraticCurveTo(0, 44, 84, 32); });
      o.cek('#2C6FA8', .7, 8, c => { for (let i = 0; i < 5; i++) { c.moveTo(-108 + i * 44, 84); c.quadraticCurveTo(-97 + i * 44, 72, -86 + i * 44, 84); c.quadraticCurveTo(-75 + i * 44, 96, -64 + i * 44, 84); } });
    },
    park(o) {
      o.dol('#2257A8', .95, c => kutu(c, -44, -100, 88, 88, 16)); o.cek('#FFFFFF', 1, 6, c => kutu(c, -36, -92, 72, 72, 10)); o.yaz('P', 1, -54, 70, '#FFFFFF', 800, 200, 1);
      o.dol('#C22A33', 1, c => { c.moveTo(-88, 62); c.lineTo(-88, 40); c.quadraticCurveTo(-86, 28, -64, 26); c.quadraticCurveTo(-44, 0, -18, 0); c.lineTo(22, 0); c.quadraticCurveTo(44, 2, 58, 26); c.quadraticCurveTo(88, 28, 90, 44); c.lineTo(90, 62); c.closePath(); });
      o.dol('#DDEBF0', .7, c => { c.moveTo(-50, 25); c.quadraticCurveTo(-38, 9, -18, 9); c.lineTo(-6, 9); c.lineTo(-6, 25); c.closePath(); c.moveTo(4, 9); c.lineTo(20, 9); c.quadraticCurveTo(36, 11, 45, 25); c.lineTo(4, 25); c.closePath(); });
      for (const x of [-52, 54]) { o.dol('#1D2226', 1, c => daire(c, x, 62, 20)); o.dol('#B9C2C6', .8, c => daire(c, x, 62, 9)); }
    }
  };
  const BUY = s => s.toLocaleUpperCase('tr'), AYRI0 = { 5: ['HAYDARPAŞA', 'TREN İSTASYONU'], 15: ['KADIKÖY', 'VAPUR İSKELESİ'], 25: ['KABATAŞ', 'VAPUR İSKELESİ'], 35: ['SİRKECİ', 'TREN İSTASYONU'], 12: ['ELEKTRİK', 'İDARESİ'], 28: ['SULAR', 'İDARESİ'], 4: ['GELİR', 'VERGİSİ'], 38: ['LÜKS', 'VERGİSİ'] };
  const SORU = { 7: '#B8307F', 22: '#2A86C4', 36: '#DD7A22' };
  // Bir kenarın şeridi: 10.6 birim (solda 9. kare, sağda köşe) x 1.6 birim
  function serit(c, yuk, s) {
    const o = cizer(c, yuk), T = 1.6 * D, W = 10.6 * D, AYRI = { ...AYRI0, ...V_.AYRI }, SG = V_.SIMGE || {};
    o.dol(ZEMIN, .5, c => c.rect(0, 0, W, T));
    for (let k = 1; k < 10; k++) {
      const n = s * 10 + k, q = KARE[n], x = (9 - k) * D, m = x + D / 2, gr = q.tip === 'arsa' && GRUP[q.grup];
      if (gr) { o.dol(gr.renk, .5, c => c.rect(x, 0, D, .36 * D)); o.yaz(BUY(q.ad), m, .55 * D, 43, LACI, 700, D - 34); }
      else if (AYRI[n]) AYRI[n].forEach((y, i) => o.yaz(y, m, 42 + i * 40, i || q.tip === 'vergi' || q.tip === 'kamu' ? 36 : 40, LACI, i ? 600 : 800, D - 30));
      else o.yaz(BUY(q.ad), m, 46, 42, LACI, 700, D - 30);
      const sim = SG[n] ? SG[n] : q.tip === 'ist' ? (n === 5 || n === 35 ? 'tren' : 'vapur') : n === 12 ? 'ampul' : n === 28 ? 'su' : n === 4 ? 'vergi' : n === 38 ? 'elmas' : q.deste === 'fon' ? 'fon' : 0;
      if (sim) o.ic(m, .84 * D, sim === 'vapur' || sim === 'tekne' ? 1.2 : 1.16, 0, () => SIM[sim](o));
      if (SORU[n]) { o.c.lineJoin = 'round'; o.c.font = fnt(330, 800); o.c.strokeStyle = o.r(CIZGI, .75); o.c.lineWidth = 16; o.c.textAlign = 'center'; o.c.textBaseline = 'middle'; o.c.strokeText('?', m, .93 * D); o.yaz('?', m, .93 * D, 330, SORU[n], 800, 900, 1); }
      const p = q.fiyat || q.tutar; if (p) o.yaz(`₺${p}`, m, 1.44 * D, 46, LACI, 700);
    }
    // köşe: içerik köşeden bakana düz durur
    const kx = 9.8 * D, ky = .8 * D, a = -Math.PI / 4;
    if (s === 0) { o.ic(kx, ky, 1, a, () => { o.yaz('Geçerken', 0, -118, 44, LACI, 600); o.yaz('₺200 maaş al', 0, -70, 44, LACI, 600); o.yaz('BAŞLANGIÇ', 0, 0, 84, LACI, 800, 470); o.ic(0, 92, 1.35, 0, () => SIM.ok(o)); }); }
    if (s === 1) { // kodes: içteki kare içerisi, dış şerit ziyaretçi
      const k = 1.16 * D, x = W - k; o.dol('#DD7A22', .62, c => c.rect(x, 0, k, k)); // iç köşe sağ üst (kenar 1 çerçevesinde merkez sağda değil, solda)
      o.dol('#DD7A22', .62, c => c.rect(9 * D, 0, 0, 0));
      o.dol(ZEMIN, .5, c => c.rect(9 * D, 0, T, T)); o.dol('#DD7A22', .62, c => c.rect(9 * D, 0, k, k)); o.cek(CIZGI, .28, 9, c => c.rect(9 * D, 0, k, k));
      o.ic(9 * D + k / 2, k / 2, 1, a, () => { o.ic(0, 0, .98, 0, () => SIM.parmak(o)); o.yaz('KODES', 0, -124, 56, LACI, 800); });
      o.yaz('ZİYARETÇİ', 9 * D + k / 2 + 10, k + .22 * D, 62, LACI, 700); o.ic(9 * D + k + .22 * D, k / 2 + 10, 1, -R90, () => o.yaz('ZİYARETÇİ', 0, 0, 62, LACI, 700));
    }
    if (s === 2) o.ic(kx, ky, 1, a, () => { o.yaz('ÜCRETSİZ', 0, -152, 62, LACI, 800); o.ic(0, 4, 1.28, 0, () => SIM.park(o)); o.yaz('OTOPARK', 0, 146, 62, LACI, 800); });
    if (s === 3) o.ic(kx, ky, 1, a, () => { o.yaz('KODESE', 0, -146, 70, LACI, 800); o.ic(0, 6, 1.4, 0, () => SIM.kelepce(o)); o.yaz('GİR', 0, 144, 70, LACI, 800); });
    // ayırma çizgileri
    const cz = (x, y, w, h) => { if (yuk) for (let i = 9; i > 0; i--) { c.fillStyle = `rgba(56,56,56,.10)`; c.fillRect(x - i * 2, y - i * 2, w + i * 4, h + i * 4); } o.dol(CIZGI, .22, c => c.rect(x, y, w, h)); };
    for (let k = 0; k <= 9; k++) cz(k * D - 5, 0, 10, T); cz(0, 0, W, 5); for (let k = 1; k < 10; k++) if (KARE[s * 10 + k].tip === 'arsa') cz((9 - k) * D, .36 * D - 5, D, 10);
  }
  let DESTE = { sans: [1.95, 2.45], fon: [-1.95, -2.45] }; const DESTE0 = DESTE, KG = 2.5, KY = 1.6; // orta: deste yerleri ve boyu
  // Muğla: kıyının kabartma resmi (kıyı çizgisi Natural Earth, kamu malı), üstünde yerler, tekneler ve caretta
  const SINIR = [27.02, 29.62, 35.9008, 37.98], KON = { 1: 'u', 3: 'u', 9: 'u', 8: 'r', 21: 'l', 11: 'r', 18: 'l', 13: 'r', 14: 'd', 19: 'l', 16: 'd', 23: 'l', 24: 'u', 26: 'r', 27: 'r', 29: 'r', 6: 'u', 31: 'd', 32: 'd', 34: 'd', 37: 'r', 39: 'l' };
  function muglaCiz(o, c, yuk, N, R) {
    c.drawImage(yuk ? R[1] : R[0], 0, 0, N, N); c.save(); c.translate(N / 2, N / 2); c.scale(N / 900, N / 900);
    const xy = (a, b) => [((a - SINIR[0]) / (SINIR[1] - SINIR[0]) - .5) * 900, ((SINIR[3] - b) / (SINIR[3] - SINIR[2]) - .5) * 900];
    // yelkenliler: gövde, iki yelken ve köpüklü iz
    const yel = (a, b, s, d) => { const [x, y] = xy(a, b); o.ic(x, y, s, 0, () => { o.c.scale(d, 1); o.cek('#DDF3EF', .32, 3, c => { c.moveTo(-20, 17); c.quadraticCurveTo(-44, 21, -66, 16); c.moveTo(-18, 22); c.quadraticCurveTo(-38, 28, -54, 25); }); o.dol('#7A3B2A', .6, c => { c.moveTo(-22, 10); c.lineTo(26, 10); c.quadraticCurveTo(18, 22, 8, 22); c.lineTo(-14, 22); c.closePath(); }); o.dol('#FFFFFF', .85, c => { c.moveTo(-1, -40); c.quadraticCurveTo(-24, -10, -20, 6); c.lineTo(-1, 6); c.closePath(); c.moveTo(4, -32); c.quadraticCurveTo(24, -8, 24, 6); c.lineTo(4, 6); c.closePath(); }); }); };
    yel(27.86, 36.93, .62, 1); yel(28.70, 36.44, .74, -1); yel(28.98, 36.28, .60, 1); yel(27.42, 36.62, .52, 1); yel(27.16, 37.33, .5, -1);
    // caretta: İztuzu açıklarında
    const [kx, ky] = xy(28.47, 36.62); o.ic(kx, ky, .40, -.5, () => { o.dol('#8FA85A', .55, c => { for (const [x, y, a] of [[-26, -24, -.7], [26, -24, .7], [-22, 28, -2.4], [22, 28, 2.4]]) { c.moveTo(x, y); c.ellipse(x, y, 9, 24, a, 0, 7); } daire(c, 0, -46, 12); }); o.dol('#8A5A2B', .75, c => c.ellipse(0, 0, 28, 36, 0, 0, 7)); o.cek('#E3C27A', .9, 4, c => { c.ellipse(0, 0, 27, 35, 0, 0, 7); c.moveTo(0, -30); c.lineTo(0, 30); c.moveTo(-24, -10); c.lineTo(24, -10); c.moveTo(-24, 12); c.lineTo(24, 12); }); });
    // yerler: grubunun renginde nokta, beyaz kenarlı yazı
    for (const k in V_.YER) { const [x, y] = xy(...V_.YER[k]), q = KARE[k], y0 = KON[k], px = 15, w = (o.c.font = fnt(px, 700), o.c.measureText(q.ad).width / 2 + 9), tx = x + (y0 === 'r' ? w : y0 === 'l' ? -w : 0), ty = y + (y0 === 'u' ? -14 : y0 === 'd' ? 15 : 1);
      o.dol('#FFFFFF', .62, c => daire(c, x, y, 6.6)); o.dol(GRUP[q.grup].renk, .62, c => daire(c, x, y, 4.8));
      if (!yuk) { o.c.textAlign = 'center'; o.c.textBaseline = 'middle'; o.c.strokeStyle = 'rgba(255,255,255,.92)'; o.c.lineWidth = 4.2; o.c.lineJoin = 'round'; o.c.strokeText(q.ad, tx, ty); o.c.fillStyle = LACI; o.c.fillText(q.ad, tx, ty); } }
    if (!yuk) { o.c.globalAlpha = .55; o.c.fillStyle = '#EAF7F5'; o.c.textAlign = 'center'; o.c.font = 'italic ' + fnt(20, 600); for (const [t, a, b, r] of [['Gökova Körfezi', 27.88, 36.985, -.06], ['Fethiye Körfezi', 28.93, 36.60, .5], ['Akdeniz', 28.52, 36.12, 0]]) { const [x, y] = xy(a, b); o.c.save(); o.c.translate(x, y); o.c.rotate(r); if (t === 'Akdeniz') o.c.font = 'italic ' + fnt(38, 600); else o.c.font = 'italic ' + fnt(15, 600); o.c.fillText(t, 0, 0); o.c.restore(); } o.c.globalAlpha = 1; }
    c.restore();
  }
  function orta(c, yuk, N, R) {
    const o = cizer(c, yuk), b = N / 9; if (R) muglaCiz(o, c, yuk, N, R);
    else o.dol(ZEMIN, .5, c => c.rect(0, 0, N, N)); c.save(); c.translate(N / 2, N / 2); c.scale(b, b);
    if (!R) {
    // tapu senedi gibi ince işleme
    const gul = (r, d, n, faz) => o.cek('#A9C6AF', .36, .016, c => { for (let i = 0; i <= 720; i++) { const u = i / 720 * Math.PI * 2, q = r + d * Math.cos(n * u + faz); i ? c.lineTo(Math.cos(u) * q, Math.sin(u) * q) : c.moveTo(q, 0); } });
    for (let i = 0; i < 8; i++) { gul(3.62, .30, 24, i * Math.PI / 4); gul(2.42, .22, 20, i * Math.PI / 4); }
    o.cek('#8FB39A', .3, .03, c => { daire(c, 0, 0, 3.98); daire(c, 0, 0, 3.26); daire(c, 0, 0, 2.70); daire(c, 0, 0, 2.14); });
    }
    c.scale(.01, .01);
    for (const ad in DESTE) { const [x, y] = DESTE[ad], S = ad === 'sans', k = S ? '#DD7A22' : '#A9CBE6', kk = S ? '#B95E12' : '#6E9CC4';
      o.ic(x * 100, y * 100, 1, 0, () => { o.dol(k, .5, c => c.rect(-KG * 50 + 1, -KY * 50 + 1, KG * 100 - 2, KY * 100 - 2)); o.cek(kk, .3, 4, c => kutu(c, -KG * 50 + 11, -KY * 50 + 11, KG * 100 - 22, KY * 100 - 22, 8));
        if (S) { o.yaz('?', -62, 4, 128, '#FFFFFF', 800, 900, 1); o.yaz('Şans', 36, 2, 50, '#FFFFFF', 800, 900, .9); } else { o.ic(-66, 4, .56, 0, () => SIM.fon(o)); o.yaz('Kamu', 40, -17, 40, LACI, 800); o.yaz('Fonu', 40, 21, 40, LACI, 800); } }); }
    c.restore(); o.dol(CIZGI, .22, c => { c.rect(0, 0, N, N); c.rect(4, 4, N - 8, N - 8); });
  }

  /* ---------- geometri ---------- */
  function geometri() {
    const v = [], kose = (p, n, u, r, d) => v.push(...p, ...n, ...u, ...r, d); // konum3 yön3 uv2 renk3 doku1
    const dort = (P, n, U, r, d) => { for (const i of [0, 1, 2, 0, 2, 3]) kose(P[i], n, U[i], r, d); };
    const K = 6.1, SW = 3392 / 4096, sUV = (s, x, z) => [(x + 4.5) / 10.6 * SW, (s * 512 + (z - 4.5) * D) / 2048], oUV = (x, z) => [(x + 4.5) / 9, (z + 4.5) / 9], sf = [0, 0], bey = [1, 1, 1], kara = [.075, .085, .10];
    // pahlı yükselti: üst yüz ve kenarları alttaki dokudan renk alır
    const yukselt = (x0, x1, z0, z1, y0, y1, p, a, uv, r, d, ic) => {
      const cev = (x, y, z) => { const [X, Z] = dondur(x, z, a); return [X, y, Z]; }, yon = (x, y, z) => { const l = Math.hypot(x, y, z), [X, Z] = dondur(x / l, z / l, a); return [X, y / l, Z]; };
      const u = (x, z) => uv(cl(x, x0 + ic, x1 - ic), cl(z, z0 + ic, z1 - ic)), yuz = (L, n) => dort(L.map(q => cev(...q)), yon(...n), L.map(q => u(q[0], q[2])), r, d);
      yuz([[x0 + p, y1, z0 + p], [x1 - p, y1, z0 + p], [x1 - p, y1, z1 - p], [x0 + p, y1, z1 - p]], [0, 1, 0]);
      const kk = [[x0, z0, x1, z0, 0, -1], [x1, z0, x1, z1, 1, 0], [x1, z1, x0, z1, 0, 1], [x0, z1, x0, z0, -1, 0]];
      for (const [ax, az, bx, bz, nx, nz] of kk) {
        const i = (x, z) => [x === x0 ? x0 + p : x1 - p, z === z0 ? z0 + p : z1 - p], [aX, aZ] = i(ax, az), [bX, bZ] = i(bx, bz);
        yuz([[aX, y1, aZ], [bX, y1, bZ], [bx, y1 - p, bz], [ax, y1 - p, az]], [nx, 1, nz]); yuz([[ax, y1 - p, az], [bx, y1 - p, bz], [bx, y0, bz], [ax, y0, az]], [nx, 0, nz]);
      }
    };
    for (let s = 0; s < 4; s++) {
      const a = s * R90, uv = (x, z) => sUV(s, x, z), P = [[-4.5, 4.5], [K, 4.5], [K, K], [-4.5, K]];
      // 1. kenarda (köşe kodes) çizim sağ köşe, içi solda: şerit zaten kenar çerçevesinde
      dort(P.map(([x, z]) => { const [X, Z] = dondur(x, z, a); return [X, 0, Z]; }), [0, 1, 0], P.map(q => uv(...q)), bey, 1);
      for (let k = 1; k < 10; k++) if (KARE[s * 10 + k].tip === 'arsa') yukselt(4.5 - k + .02, 5.5 - k - .02, 4.515, 4.845, 0, .075, .022, a, uv, bey, 1, .035);
      yukselt(-K - .3, K + .3, K, K + .3, -.24, .05, .035, a, () => sf, kara, 0, 0);
    }
    const O = [[-4.5, -4.5], [4.5, -4.5], [4.5, 4.5], [-4.5, 4.5]]; dort(O.map(([x, z]) => [x, 0, z]), [0, 1, 0], O.map(q => oUV(...q)), bey, 2);
    for (const ad in DESTE) { const [x, z] = DESTE[ad]; for (let i = 0; i < 5; i++) { const e = [.03, -.02, .015, -.03, 0][i], f = [-.02, .02, .025, -.01, 0][i]; yukselt(x - KG / 2 + e, x + KG / 2 + e, z - KY / 2 + f, z + KY / 2 + f, i * .06, i * .06 + .056, .008, 0, i < 4 ? () => sf : oUV, i < 4 ? [.95, .94, .90] : bey, i < 4 ? 0 : 2, .03); } }
    const n0 = v.length / 12, B = 40; dort([[-B, -.24, -B], [B, -.24, -B], [B, -.24, B], [-B, -.24, B]], [0, 1, 0], [sf, sf, sf, sf], [0, 0, 0], 3);
    return { v: new Float32Array(v), n: n0 };
  }

  /* ---------- gölgeleyiciler ---------- */
  const VS = `#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 u;layout(location=3) in vec4 r;
  uniform mat4 VP,LP;out vec3 w,N;out vec2 U;out vec4 C;out vec4 G;void main(){w=p;N=n;U=u;C=r;G=LP*vec4(p+n*.02,1.);gl_Position=VP*vec4(p,1.);}`;
  const ORTAK = `#version 300 es
  precision highp float;precision highp sampler2DShadow;uniform sampler2DShadow gol;uniform vec3 goz,isik,VX,VY,VZ;uniform float gy;out vec4 o;
  float golge(vec4 G){vec3 q=G.xyz/G.w*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;float s=0.,d=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    #define OR(f) {float a=(f)*2.39996+d,r=sqrt(((f)+.5)/12.)*gy;s+=texture(gol,vec3(q.xy+vec2(cos(a),sin(a))*r,q.z-.0012));}
    // önce çevredeki dört örnek: hepsi aynıysa gölge sınırı burada değildir, kalan sekizi atlanır
    OR(8.)OR(9.)OR(10.)OR(11.)if(s<.001)return 0.;if(s>3.999)return 1.;OR(0.)OR(1.)OR(2.)OR(3.)OR(4.)OR(5.)OR(6.)OR(7.)return s/12.;}
  float s2(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}`;
  const FT = ORTAK + `
  in vec3 w,N;in vec2 U;in vec4 C;in vec4 G;uniform sampler2D k1,k2,h1,h2;uniform vec4 P[8];uniform int np;uniform vec4 hal;uniform vec4 hed;uniform vec2 hdA;uniform float yu;
  float yuk(sampler2D t,vec2 u){return texture(t,u).r;}
  void main(){
    float s=golge(G);
    if(C.a>2.5){vec2 q=abs(w.xz+vec2(.10,-.10))-6.35;float d=yu<0.?9.:yu>0.?max(length(w.xz+vec2(.10,-.10))-yu,0.):length(max(q,0.));float a=.34*(1.-s)+.26*exp(-d*3.2)*(1.-.5*(1.-s));o=vec4(vec3(.10,.05,0.)*a,a);return;}
    vec3 n=normalize(N),k=C.rgb;float ko=1.;
    if(C.a>.5){bool a=C.a<1.5;k=a?texture(k1,U,-.75).rgb:texture(k2,U,-.6).rgb;
      if(n.y>.5){vec2 e=a?vec2(1.4/2048.,1.4/1024.):vec2(1.2/768.);float hx,hz;
        if(a){hx=yuk(h1,U+vec2(e.x,0))-yuk(h1,U-vec2(e.x,0));hz=yuk(h1,U+vec2(0,e.y))-yuk(h1,U-vec2(0,e.y));ko=1.-.45*max(0.,.5-yuk(h1,U));}
        else{hx=yuk(h2,U+vec2(e.x,0))-yuk(h2,U-vec2(e.x,0));hz=yuk(h2,U+vec2(0,e.y))-yuk(h2,U-vec2(0,e.y));ko=1.-.3*max(0.,.5-yuk(h2,U));}
        vec2 d=vec2(hx,hz)*1.75;if(a){float t=float(int(U.y*4.))*1.5707963;d=vec2(d.x*cos(t)-d.y*sin(t),d.x*sin(t)+d.y*cos(t));}
        n=normalize(n+vec3(-d.x,0.,-d.y));}}
    for(int i=0;i<np;i++){vec2 d=w.xz-P[i].xy;ko*=1.-.42*P[i].w*exp(-dot(d,d)/(P[i].z*P[i].z));}
    vec3 V=normalize(goz-w),H=normalize(V+isik),r=reflect(-V,n);float nl=max(dot(n,isik),0.);
    vec3 c=k*(.50+.10*n.y+.52*nl*s)*ko;
    float x=dot(r,VX),y=dot(r,VY),z=dot(r,VZ);float pen=s2(.50,1.,-.45*x+.75*y+.48*z);
    c+=vec3(1.,.98,.94)*(.16*pow(max(dot(n,H),0.),70.)*s+.055*pen)*ko;
    // sıradaki piyonun halkası ve varış karesi
    if(hal.w>0.&&w.y<.2){float d=length(w.xz-hal.xy);float t=s2(.045,.012,abs(d-hal.z));c=mix(c,vec3(1.),t*hal.w);}
    if(hed.w>0.&&w.y<.2){vec2 q=w.xz-hed.xy;float co=cos(hdA.y),si=sin(hdA.y);q=abs(vec2(q.x*co+q.y*si,-q.x*si+q.y*co))-vec2(hed.z,hdA.x);float d=max(q.x,q.y);float t=s2(.0,-.02,d)*s2(-.11,-.075,d)+.22*s2(.0,-.02,d);c=mix(c,vec3(1.,.97,.80),t*hed.w);}
    o=vec4(c,1.);}`;
  const FC = ORTAK + `
  in vec3 w,N;in vec2 U;in vec4 C;in vec4 G;uniform sampler2D kc;uniform float aci,seg,vurgu,mrk;
  void main(){float s=golge(G),co=cos(aci),si=sin(aci),R=length(w.xz);vec2 q=vec2(w.x*co+w.z*si,-w.x*si+w.z*co);vec3 k=texture(kc,.5+q/5.8).rgb;
    float f=abs(atan(w.x,-w.z)-mrk),ic=s2(seg*.5+.02,seg*.5-.01,f)*step(.5,R);k*=mix(1.,mix(.42,1.14,ic),vurgu);
    vec3 n=vec3(0.,1.,0.),V=normalize(goz-w),H=normalize(V+isik),r=reflect(-V,n);float ao=1.-.45*s2(2.55,2.90,R)-.4*s2(.62,.40,R);
    vec3 c=k*(.56+.50*isik.y*s)*ao;float x=dot(r,VX),y=dot(r,VY),z=dot(r,VZ);c+=vec3(1.,.98,.94)*(.14*pow(max(dot(n,H),0.),60.)*s+.07*s2(.50,1.,-.45*x+.75*y+.48*z+.10*w.x));
    float b=ic*s2(seg*.5-.06,seg*.5-.03,f)*vurgu;c=mix(c,vec3(1.,.93,.66),.8*b*step(R,2.86));o=vec4(c,1.);}`;
  const VM = `#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float a;uniform mat4 VP,LP,M;uniform vec3 lo,hi;out vec3 w,N,q;out float A;out vec4 G;
  void main(){q=mix(lo,hi,p);w=(M*vec4(q,1.)).xyz;N=mat3(M)*n;A=a;G=LP*vec4(w+normalize(N)*.03,1.);gl_Position=VP*vec4(w,1.);}`;
  const FM = ORTAK + `
  in vec3 w,N,q;in float A;in vec4 G;uniform vec4 plas;uniform mat4 M;uniform sampler2D hzt;
  float nokta(float m,vec2 u,out vec2 y){float d=.235,e=9.;vec2 c;
  #define K(X,Y) c=u-vec2(X,Y);if(length(c)<e){e=length(c);y=c;}
  if(m==1.||m==3.||m==5.){K(0.,0.)}if(m>1.){K(-d,d)K(d,-d)}if(m>3.){K(d,d)K(-d,-d)}if(m==6.){K(-d,0.)K(d,0.)}return e;}
  float env(vec3 r,float k){float x=dot(r,VX),y=dot(r,VY),z=dot(r,VZ);float e=.10+.32*s2(-.5-k,1.+k,y);e+=1.25*s2(.62-k,.93+k,-.50*x+.70*y+.52*z);e+=.75*s2(.80-k,.97+k,.88*x+.28*y+.38*z);e+=.55*s2(.72-k,.98+k,.15*x+.98*y-.1*z);e+=.16*s2(.55-k,1.,-y);e+=.22*s2(.3,.9,z);return e*(1.-.40*s2(.24,.0,abs(y+.06)));}
  void main(){vec3 n=normalize(N),V=normalize(goz-w),r=reflect(-V,n);float s=golge(G);
    float yer=.62+.38*s2(0.,.45,w.y); // yere yakın kısımlar tahtadan kararır
    bool hz=plas.a>3.5;if(plas.a>1.5&&plas.a<2.5||hz){vec3 a=abs(q),X,Y;vec2 u,y=vec2(0.);float m;
      if(a.x>a.y&&a.x>a.z){m=q.x>0.?3.:4.;u=q.yz;X=vec3(0,1,0);Y=vec3(0,0,1);}else if(a.y>a.z){m=q.y>0.?1.:6.;u=q.xz;X=vec3(1,0,0);Y=vec3(0,0,1);}else{m=q.z>0.?2.:5.;u=q.xy;X=vec3(1,0,0);Y=vec3(0,1,0);}
      float e=nokta(m,u,y),R=m==1.?.115:.088,p=max(fwidth(e),.004),k=1.-smoothstep(R-p,R+p,e);vec3 eg=normalize(mat3(M)*(X*y.x+Y*y.y)+1e-5)*length(y);
      n=normalize(n-eg*smoothstep(R+.012,R-.02,e)*6.);r=reflect(-V,n);float nl=max(dot(n,isik),0.);vec3 H=normalize(V+isik);
      vec3 gv=mix(vec3(.965,.935,.865),vec3(.10,.13,.26),k);if(hz){if(m>3.5)n=normalize(N);vec2 t=clamp((m>5.5?vec2(u.x,u.y):vec2(u.x,-u.y))/.74+.5,.01,.99);vec4 dk=texture(hzt,vec2((m-4.+t.x)/3.,t.y));gv=m<3.5?mix(vec3(.115,.185,.47),vec3(.97,.93,.82),k):dk.rgb;}
      vec3 c=gv*(.47+.12*n.y+.50*nl*s)*yer;c+=vec3(1.)*(.30*pow(max(dot(n,H),0.),60.)*s+.07*s2(.55,1.,-.45*dot(r,VX)+.75*dot(r,VY)+.48*dot(r,VZ)));o=vec4(c,1.);return;}
    if(plas.a>2.5)yer=1.;
    if(plas.a>.5&&plas.a<1.5){float nl=max(dot(n,isik),0.);vec3 H=normalize(V+isik);vec3 c=plas.rgb*(.42+.14*n.y+.62*nl*s)*(.45+.55*A)*yer;c+=vec3(1.)*(.35*pow(max(dot(n,H),0.),48.)*s+.10*s2(.55,1.,-.45*dot(r,VX)+.75*dot(r,VY)+.48*dot(r,VZ)));o=vec4(c,1.);return;}
    float e=(env(r,.10)*2.+env(normalize(r+n*.22),.18))/3.;float f=pow(1.-max(dot(n,V),0.),4.);float d=.5+.5*(-.45*dot(n,VX)+.70*dot(n,VY)+.55*dot(n,VZ));
    float c=e*.80+.20*d+f*.10;c*=(.20+.80*A)*(.72+.28*s)*yer;c*=1.-.35*s2(.62,.05,A);
    c=c*1.30;c=c/(1.+.22*c);c=pow(clamp(c,0.,1.15),1./1.7);c=c+.16*(c-.52)*(1.4-c)*1.6;float k=s2(.65,.1,c);
    vec3 b=vec3(.955-.03*k,.970-.02*k,1.+.05*k)*c;b=mix(b,b*vec3(.86,.97,.88),.35*s2(.2,-.7,r.y)); // alttan tahtanın yeşili
    if(plas.a>2.5)b*=plas.rgb;o=vec4(b,1.);}`;
  // Banknotlar: tek ağ, örnekleme ile çizilir. a: yer ve dönüş, b: yatış, kıvrım, resim no, boy
  const VB = `#version 300 es
  layout(location=0) in vec2 p;layout(location=1) in vec4 a;layout(location=2) in vec4 b;uniform mat4 VP,LP;out vec3 w,N;out vec2 U;out vec4 G;
  void main(){float x=p.x*1.36*b.w,z=p.y*.68*b.w,y=b.y*(x*x*1.7-.22)+b.y*.10*sin(x*5.+a.x);vec3 n=normalize(vec3(-b.y*(3.4*x+.5*cos(x*5.+a.x)),1.,0.));float c=cos(b.x),s=sin(b.x);vec3 q=vec3(x*c-y*s,x*s+y*c,z);n=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);
    c=cos(a.w);s=sin(a.w);w=vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c)+a.xyz;N=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);U=(vec2(mod(b.z,2.),floor(b.z/2.))+clamp(p+.5,.004,.996))*vec2(.5,.25);G=LP*vec4(w+N*.012,1.);gl_Position=VP*vec4(w,1.);}`;
  const FB = ORTAK + `
  in vec3 w,N;in vec2 U;in vec4 G;uniform sampler2D kb;
  void main(){float s=golge(G);vec3 V=normalize(goz-w),n=normalize(N);if(dot(n,V)<0.)n=-n;vec3 k=texture(kb,U).rgb;float nl=max(dot(n,isik),0.);vec3 c=k*(.50+.10*n.y+.50*nl*s)+vec3(.05)*s2(.5,1.,dot(reflect(-V,n),normalize(vec3(-.4,.8,.4))));o=vec4(c,1.);}`;
  const FG = `#version 300 es
  void main(){}`;

  /* ---------- matris ---------- */
  const carp = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  const nor = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, vek = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const bak = (e, x, y, z) => new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -ic(x, e), -ic(y, e), -ic(z, e), 1]);
  const ISIK = nor([-.52, .80, .42]);

  // ara: ağır adımların arasında beklenir, hazırlık sırasında ekran takılmaz
  async function kur(tuval, ara = async () => {}, harita = g.VERI) {
    const hr = () => { V_ = harita; KARE = V_.KARE; GRUP = V_.GRUP; DESTE = V_.DESTE || DESTE0; }; hr();
    const RS = harita.YER ? await Promise.all(['mugla', 'mugla-h'].map(async n => { const m = new Image(); m.src = `harita/${n}.webp`; await m.decode(); return m; })) : null; hr();
    const gl = tuval.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) return null;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    const pT = prog(VS, FT); await ara(); const pM = prog(VM, FM); await ara(); const pTg = prog(VS, FG), pMg = prog(VM, FG);
    const G = geometri(), vT = gl.createVertexArray(); await ara(); gl.bindVertexArray(vT); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, G.v, gl.STATIC_DRAW);
    [[3, 0], [3, 12], [2, 24], [4, 32]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); });
    const MD = g.MODEL.map(m => { const s = atob(m.v), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const a = gl.createVertexArray(); gl.bindVertexArray(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b.subarray(0, m.n * 10), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.subarray(m.n * 10), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 10, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 10, 6); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, 10, 9); return { a, t: m.t, lo: m.a, hi: m.b }; });
    { // zar ağı: her yüz 10x10, köşeler yuvarlak (yarı kenar .5, yuvarlama .13)
      const N = 10, V = [], I = [], E = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
      for (const [a, b, c] of E) for (const g of [1, -1]) { const t = V.length / 6; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const p = [0, 0, 0], bol = x => { const u = x / N; return u < .3 ? -.5 + .13 * Math.tan(u / .3 * Math.PI / 4) : u > .7 ? .5 - .13 * Math.tan((1 - u) / .3 * Math.PI / 4) : kar(-.37, .37, (u - .3) / .4); }; p[a] = g * .5; p[b] = bol(i); p[c] = bol(j); const k = p.map(x => cl(x, -.37, .37)), n = nor(p.map((x, h) => x - k[h] || 0)); V.push(...k.map((x, h) => x + n[h] * .13), ...n); }
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = t + i * (N + 1) + j; I.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } }
      const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.vertexAttrib1f(2, 1); MD.push({ a, t: I.length, lo: [0, 0, 0], hi: [1, 1, 1] });
    }
    { // sahip işareti: üstü pahlı ince çubuk
      const V = [], I = [], yz = (L, n) => { const t = V.length / 6; for (const q of L) V.push(...q, ...nor(n)); I.push(t, t + 1, t + 2, t, t + 2, t + 3); }, a = .5, b = .11, y = .10, p = .03;
      yz([[-a + p, y, -b + p], [a - p, y, -b + p], [a - p, y, b - p], [-a + p, y, b - p]], [0, 1, 0]);
      for (const [q, w, n] of [[[-a, -b], [a, -b], [0, -1]], [[a, -b], [a, b], [1, 0]], [[a, b], [-a, b], [0, 1]], [[-a, b], [-a, -b], [-1, 0]]]) { const ic = ([x, z]) => [x > 0 ? x - p : x + p, z > 0 ? z - p : z + p], A = ic(q), B = ic(w); yz([[A[0], y, A[1]], [B[0], y, B[1]], [w[0], y - p, w[1]], [q[0], y - p, q[1]]], [n[0], 1, n[1]]); yz([[q[0], y - p, q[1]], [w[0], y - p, w[1]], [w[0], 0, w[1]], [q[0], 0, q[1]]], [n[0], 0, n[1]]); }
      const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.vertexAttrib1f(2, 1); MD.push({ a: v, t: I.length, lo: [0, 0, 0], hi: [1, 1, 1] });
    }
    { // piyonun altındaki renkli disk
      const V = [], I = [], n = 40, L = [[.40, 0, 1, 0], [.40, .035, 1, .2], [.375, .055, .5, 1], [0, .055, 0, 1]];
      for (let i = 0; i <= n; i++) { const u = i / n * Math.PI * 2, c = Math.cos(u), q = Math.sin(u); for (const [r, y, a, b] of L) { const k = Math.hypot(a, b); V.push(r * c, y, r * q, a / k * c, b / k, a / k * q); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
      const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.vertexAttrib1f(2, 1); MD.push({ a: v, t: I.length, lo: [0, 0, 0], hi: [1, 1, 1] });
    }
    gl.bindVertexArray(null);
    await ara();
    // dokular; küçük doku sınırı olan telefonda yarı boy
    const kd = gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096 ? .5 : 1;
    const an = gl.getExtension('EXT_texture_filter_anisotropic'), doku = (w, h, yuk, fn) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, yuk ? gl.R8 : gl.RGBA8, yuk ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, yuk ? 1 : 8); c.width = 1; return t; };
    const seritler = (x, k, yuk) => { for (let s = 0; s < 4; s++) { x.save(); x.scale(k, k); x.translate(0, s * 512); x.beginPath(); x.rect(0, 0, 3392, 512); x.clip(); serit(x, yuk, s); x.restore(); } };
    const T = []; for (const [w, h, y, f] of [[4096 * kd, 2048 * kd, 0, x => seritler(x, kd, 0)], [RS ? 2048 : 1536, RS ? 2048 : 1536, 0, x => orta(x, 0, RS ? 2048 : 1536, RS)], [2048, 1024, 1, x => seritler(x, .5, 1)], [768, 768, 1, x => orta(x, 1, 768, RS)]]) { hr(); T.push(doku(w, h, y, f)); await ara(); }
    // hız zarının özel yüzleri: otobüs, tapu, dur
    let HZ = null; const hizYuz = () => { if (HZ) return HZ; HZ = doku(768, 256, 0, c => { c.fillStyle = '#1D2F78'; c.fillRect(0, 0, 768, 256); const o = cizer(c, 0), K = '#F7EDD1', L = '#1D2F78';
      o.ic(128, 128, 1, 0, () => { o.dol(K, 1, c => kutu(c, -84, -58, 168, 96, 18)); o.dol(L, 1, c => { for (let i = 0; i < 3; i++) kutu(c, -68 + i * 48, -42, 40, 36, 7); }); o.dol(K, 1, c => { daire(c, -44, 44, 22); daire(c, 44, 44, 22); }); o.dol(L, 1, c => { daire(c, -44, 44, 10); daire(c, 44, 44, 10); }); });
      o.ic(384, 128, 1, 0, () => { o.dol(K, 1, c => kutu(c, -62, -84, 124, 168, 14)); o.dol(L, 1, c => { kutu(c, -48, -70, 96, 34, 6); kutu(c, -42, -14, 84, 11, 5); kutu(c, -42, 12, 84, 11, 5); kutu(c, -42, 38, 54, 11, 5); }); });
      o.ic(640, 128, 1, 0, () => { const s = r => c => { for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }; o.dol(K, 1, s(94)); o.dol('#C22A33', 1, s(84)); o.yaz('DUR', 0, 4, 62, '#FFFFFF', 900, 150); }); }); return HZ; };
    // gölge haritası
    const GB = 2048, gt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, gt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, GB, GB);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, gt, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // c: { hx, hz, yon, egim, uzak }, P: [{ m, x, y, z, yon, egil, olcek }]
    function ciz(c, P, ek = {}) {
      const W = tuval.width, H = tuval.height, S = Math.sin(c.yon), K = Math.cos(c.yon), ce = Math.cos(c.egim), se = Math.sin(c.egim), hed = [c.hx, c.hy || 0, c.hz];
      const VZ = [-S * ce, se, K * ce], VX = [K, 0, S], VY = vek(VZ, VX), goz = hed.map((h, i) => h + VZ[i] * c.uzak), tf = Math.tan(c.fov / 2), n = .5, f = 80;
      const VP = carp(new Float32Array([1 / (tf * W / H), 0, 0, 0, 0, 1 / tf, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]), bak(goz, VX, VY, VZ));
      const r = Math.min(9.6, c.uzak * tf * 1.9 + 1.2), lx = nor(vek([0, 0, 1], ISIK)), ly = vek(ISIK, lx), o = r > 9 ? [0, 0, 0] : hed; const LP = carp(new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -1 / 14, 0, 0, 0, 0, 1]), bak(o, lx, ly, ISIK));
      const mat = P.map(p => { if (p.R) { const o = p.olcek, R = p.R; return new Float32Array([R[0] * o, R[1] * o, R[2] * o, 0, R[3] * o, R[4] * o, R[5] * o, 0, R[6] * o, R[7] * o, R[8] * o, 0, p.x, p.y, p.z, 1]); } const a = p.yon, C = Math.cos(a) * p.olcek, Q = Math.sin(a) * p.olcek, e = p.egil || 0, E = Math.cos(e), I = Math.sin(e); // eğilme: burun yukarı
        return new Float32Array([C * E, -I * p.olcek * -1 * -1, Q * E, 0, C * I, E * p.olcek, Q * I, 0, -Q, 0, C, 0, p.x, p.y, p.z, 1]); });
      const icerde = p => { const x = p.x, y = p.y + .4, z = p.z, w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15], pay = w + 1.1 / tf; return w > 0 && Math.abs(VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) < pay * Math.max(1, H / W) && Math.abs(VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) < pay; };
      const modeller = (u, renkli) => P.forEach((p, i) => { if (!p.hep && (renkli ? !icerde(p) : Math.hypot(p.x - o[0], p.z - o[2]) > r * 1.5 + 1.2)) return; const m = MD[p.m]; gl.bindVertexArray(m.a); gl.uniformMatrix4fv(u.M, false, mat[i]); gl.uniform3fv(u.lo, m.lo); gl.uniform3fv(u.hi, m.hi); if (renkli) gl.uniform4fv(u.plas, p.plas ? p.plas : p.m === 8 ? [.13, .56, .27, 1] : p.m === 9 ? [.80, .15, .17, 1] : p.m === 10 ? [1, 1, 1, 2] : [0, 0, 0, 0]); gl.drawElements(gl.TRIANGLES, m.t, gl.UNSIGNED_SHORT, 0); });
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, GB, GB); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      gl.useProgram(pTg.p); gl.uniformMatrix4fv(pTg.u.VP, false, LP); gl.bindVertexArray(vT); if (!ek.cark && !ek.para) gl.drawArrays(gl.TRIANGLES, 0, G.n); gl.useProgram(pMg.p); gl.uniformMatrix4fv(pMg.u.VP, false, LP); modeller(pMg.u);
      if (ek.para) { gl.useProgram(PB.g.p); gl.uniformMatrix4fv(PB.g.u.VP, false, LP); gl.bindVertexArray(PB.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, PB.n, ek.para); } gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      [...T, gt].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      sonVP = VP; const pr = ek.cark ? [pT, pM, pC] : ek.para ? [pT, pM, PB.r] : [pT, pM]; for (const q of pr) { const u = q.u; gl.useProgram(q.p); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniformMatrix4fv(u.LP, false, LP); gl.uniform3fv(u.goz, goz); gl.uniform3fv(u.isik, ISIK); gl.uniform3fv(u.VX, VX); gl.uniform3fv(u.VY, VY); gl.uniform3fv(u.VZ, VZ); gl.uniform1i(u.gol, 4); gl.uniform1f(u.gy, .055 / r); }
      gl.useProgram(pM.p); if (P.some(p => p.plas && p.plas[3] === 4)) { gl.activeTexture(gl.TEXTURE5); hizYuz(); gl.bindTexture(gl.TEXTURE_2D, HZ); } gl.uniform1i(pM.u.hzt, 5); modeller(pM.u, 1); gl.useProgram(pT.p); const u = pT.u; ['k1', 'k2', 'h1', 'h2'].forEach((a, i) => gl.uniform1i(u[a], i));
      const L = P.filter(p => p.m < 8 || p.m === 10).slice(0, 8), A = new Float32Array(32); L.forEach((p, i) => A.set([p.x, p.z, p.m === 10 ? .62 : .34, p.m === 10 ? 1 : cl(1 - p.y * 1.6)], i * 4)); gl.uniform4fv(u.P, A); gl.uniform1i(u.np, L.length);
      gl.uniform4fv(u.hal, ek.halka || [0, 0, 0, 0]); gl.uniform4fv(u.hed, ek.hedef || [0, 0, 0, 0]); gl.uniform2fv(u.hdA, ek.hedefA || [0, 0]); gl.uniform1f(u.yu, ek.cark ? 3.40 : ek.para ? -1 : 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vT); if (!ek.cark && !ek.para) gl.drawArrays(gl.TRIANGLES, 0, G.v.length / 12);
      else if (ek.para) {
        gl.drawArrays(gl.TRIANGLES, G.n, G.v.length / 12 - G.n); gl.useProgram(PB.r.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, PB.doku); gl.uniform1i(PB.r.u.kb, 0); gl.bindVertexArray(PB.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, PB.n, ek.para);
      } else {
        gl.drawArrays(gl.TRIANGLES, G.n, G.v.length / 12 - G.n); const K_ = ek.cark, v = pC.u; gl.useProgram(pC.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, K_.doku); gl.uniform1i(v.kc, 0); gl.uniform1f(v.aci, K_.aci); gl.uniform1f(v.seg, K_.seg); gl.uniform1f(v.vurgu, K_.vurgu); gl.uniform1f(v.mrk, (Math.floor(-K_.aci / K_.seg) + .5) * K_.seg + K_.aci); gl.bindVertexArray(CK.yuz); gl.drawArrays(gl.TRIANGLES, 0, 96 * 3);
      }
      gl.bindVertexArray(null);
    }

    /* ---------- para dağıtımı ---------- */
    let sonVP = null, PB = null;
    // resim: 2 x 4 gözlü banknot resmi
    function paraKur(resim) {
      if (PB) return; const a = gl.createVertexArray(), V = [], N = 14, ENCOK = 260; for (let i = 0; i <= N; i++) V.push(i / N - .5, -.5, i / N - .5, .5);
      gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const t = gl.createBuffer(), v = new Float32Array(ENCOK * 8); gl.bindBuffer(gl.ARRAY_BUFFER, t); gl.bufferData(gl.ARRAY_BUFFER, v.byteLength, gl.DYNAMIC_DRAW); for (const [i, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
      const d = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, d); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, resim); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      PB = { a, t, v, n: V.length / 2, doku: d, r: prog(VB, FB), g: prog(VB, FG), ENCOK };
    }
    const ras = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
    // piyonlar: model numaraları (oturma sırasıyla, saat yönünde), banknot: bir oyuncuya verilecek banknotların resim numaraları
    function dagitim({ piyonlar, banknot, resim }) {
      paraKur(resim); const n = piyonlar.length, K = banknot.length, top = n * K, AR = Math.max(95, Math.min(190, 7800 / top)), UC = 560, BEK = 1300, TOP = 900, ARA = 450, dongu = ARA + top * AR + UC + BEK + TOP, YER = -.235;
      const a = tuval.width / tuval.height, rx = 2.02, rz = Math.min(3.7, Math.max(2.2, 3.62 / a - 1.72)), alt = k => k.z > .1, koltuk = piyonlar.map((_, i) => { const u = Math.PI / 2 + i * 2 * Math.PI / n; return { x: Math.cos(u) * rx, z: Math.sin(u) * rz, u }; }), grup = []; banknot.forEach((b, i) => grup.push(i && banknot[i - 1] === b ? grup[i - 1] : (grup[i - 1] ?? -1) + 1)); const son = grup[K - 1] || 1;
      const hedef = koltuk.map((k, i) => banknot.map((_, j) => { const s = i * 40 + j; return { x: k.x + (grup[j] - son / 2) * .115 + (ras(s) - .5) * .10, z: k.z + (ras(s + 9) - .5) * .13 + Math.abs(grup[j] - son / 2) * .03, y: YER + .012 + j * .011, yon: (grup[j] - son / 2) * .075 + (ras(s + 5) - .5) * .16 }; }));
      const cam = () => { const g = tuval.width / tuval.height, t = Math.tan(FOV / 2); return { hx: 0, hy: -.1, hz: .48, yon: 0, egim: 1.02, uzak: Math.max((rx + 1.10) / (t * g), (rz * .86 + 1.2) / t) + .9, fov: FOV }; };
      function kare(t) {
        t %= dongu; const v = PB.v; let m = 0; const koy = (x, y, z, yon, yat, kiv, b, boy) => { if (m < PB.ENCOK) v.set([x, y, z, yon, yat, kiv, b, boy], m++ * 8); };
        const sira = Math.max(0, Math.floor((t - ARA) / AR)), topla = t - (ARA + top * AR + UC + BEK), deste = 16; // ortadaki deste
        for (let i = 0; i < deste; i++) koy((ras(i + 300) - .5) * .05, YER + .014 + i * .021, (ras(i + 330) - .5) * .05, (ras(i + 360) - .5) * .10, 0, 0, i === deste - 1 ? banknot[Math.min(K - 1, Math.floor(sira / n))] : banknot[Math.floor(ras(i + 390) * K)], 1);
        const y0 = YER + .014 + deste * .021;
        for (let q = 0; q < top; q++) {
          const g = (t - ARA - q * AR) / UC; if (g <= 0) break; const i = q % n, j = Math.floor(q / n), h = hedef[i][j], b = banknot[j];
          if (topla > 0) { const e = yum((topla - (K - j) * 9 - i * 30) / (TOP - 330)); if (e >= 1) continue; koy(kar(h.x, 0, e), kar(h.y, y0, e) + .18 * Math.sin(Math.PI * e), kar(h.z, 0, e), kar(h.yon, 0, e), 0, .10 * Math.sin(Math.PI * e), b, 1); continue; }
          if (g >= 1) { koy(h.x, h.y, h.z, h.yon, 0, .012 * ras(q + 70), b, 1); continue; }
          // fırlatılış: hızlı çıkar, dönerek süzülür, kayarak oturur
          const e = 1 - Math.pow(1 - g, 2.6), dn = (ras(q + 40) > .5 ? 1 : -1) * Math.PI * (2 + (ras(q + 41) > .6 ? 1 : 0));
          koy(h.x * e, kar(y0, h.y, e * e) + .42 * Math.sin(Math.PI * Math.min(1, e * 1.04)) * (1 - g * .4), h.z * e, h.yon + dn * (1 - e), .34 * Math.sin(g * 9 + q) * (1 - e), .30 * (1 - e) * Math.cos(g * 7 + q * 2), b, 1);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, PB.t); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v.subarray(0, m * 8));
        ciz(cam(), piyonlar.map((p, i) => { const k = koltuk[i], d = p === 2 ? 0 : k.x > .3 ? Math.PI : 0; return { m: p, x: k.x, y: YER, z: k.z + (alt(k) ? .92 : -.72), yon: d, olcek: OLC[p] * 1.12 }; }), { para: m });
      }
      // isim yazısının ekrandaki yeri (0..1)
      const yazi = i => { const k = koltuk[i], x = k.x, y = YER, z = k.z + (alt(k) ? 1.46 : .82), V = sonVP, w = V[3] * x + V[7] * y + V[11] * z + V[15]; return [(V[0] * x + V[4] * y + V[8] * z + V[12]) / w * .5 + .5, .5 - (V[1] * x + V[5] * y + V[9] * z + V[13]) / w * .5]; };
      return { kare, yazi, dongu, sayac: t => t % dongu < ARA ? -1 : Math.min(top, Math.floor((t % dongu - ARA) / AR)) };
    }

    /* ---------- çarkıfelek ---------- */
    let pC = null, CK = null;
    function carkKur() {
      if (CK) return; pC = prog(VS, FC);
      const ekle = (V, I) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.vertexAttrib1f(2, 1); MD.push({ a, t: I.length, lo: [0, 0, 0], hi: [1, 1, 1] }); return MD.length - 1; };
      // torna: [yarıçap, yükseklik, yön r, yön y] çizgisi döndürülür
      const torna = (L, n) => { const V = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n * Math.PI * 2, c = Math.cos(u), q = Math.sin(u); for (const [rr, y, nr, ny] of L) V.push(rr * c, y, rr * q, nr * c, ny, nr * q); } for (let i = 0; i < n; i++) for (let j = 0; j < L.length - 1; j++) { const a = i * L.length + j; I.push(a, a + 1, a + L.length, a + 1, a + L.length + 1, a + L.length); } return ekle(V, I); };
      const yay = (r0, y0, a, b, u0, u1, n) => Array.from({ length: n + 1 }, (_, i) => { const u = (u0 + (u1 - u0) * i / n) * Math.PI / 180, l = Math.hypot(Math.cos(u) / a, Math.sin(u) / b); return [r0 + a * Math.cos(u), y0 + b * Math.sin(u), Math.cos(u) / a / l, Math.sin(u) / b / l]; });
      const cita = torna(yay(3.0, .08, .17, .17, -30, 210, 14), 120), taban = torna([[3.44, -.24, 1, 0], [3.44, -.04, 1, 0], ...yay(3.36, -.04, .08, .08, 0, 90, 4), [2.8, .04, 0, 1]], 120);
      const gobek = torna([[.56, .05, 1, 0], ...yay(.50, .09, .06, .04, 0, 90, 4), [.40, .13, 0, 1], ...yay(0, .13, .38, .26, 0, 90, 10)], 48), civi = torna([[.058, .04, 1, 0], [.058, .24, 1, 0], ...yay(0, .24, .058, .06, 0, 90, 4)], 14), bas = torna(yay(0, .40, .13, .10, 0, 90, 6), 24);
      // ibre: damla biçimli, kenarı pahlı
      const C = [[-.17, .02], [-.13, -.13], [0, -.19], [.13, -.13], [.17, .02], [.055, .70], [0, .75], [-.055, .70]], V = [], I = [], yz = (L, n) => { const t = V.length / 6; for (const q of L) V.push(...q, ...nor(n)); for (let i = 1; i < L.length - 1; i++) I.push(t, t + i, t + i + 1); }, ust = C.map(([x, z]) => [x * .74, .42, z * .93]);
      yz(ust, [0, 1, 0]); C.forEach((q, i) => { const w = C[(i + 1) % C.length], j = (i + 1) % C.length, nx = w[1] - q[1], nz = -(w[0] - q[0]), g = nx * (q[0] + w[0]) + nz * (q[1] + w[1] - .5) < 0 ? -1 : 1; yz([[q[0], .38, q[1]], [w[0], .38, w[1]], ust[j], ust[i]], [nx * g, .10, nz * g].map((v, h) => h === 1 ? Math.hypot(nx, nz) * .8 : v)); yz([[q[0], .30, q[1]], [w[0], .30, w[1]], [w[0], .38, w[1]], [q[0], .38, q[1]]], [nx * g, 0, nz * g]); });
      const ibre = ekle(V, I);
      const Y = []; for (let i = 0; i < 96; i++) for (const u of [null, i, i + 1]) { const a = (u || 0) / 96 * Math.PI * 2, q = u === null ? 0 : 2.9; Y.push(Math.sin(a) * q, .06, -Math.cos(a) * q, 0, 1, 0, 0, 0, 1, 1, 1, 0); }
      const yuz = gl.createVertexArray(); gl.bindVertexArray(yuz); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Y), gl.STATIC_DRAW); [[3, 0], [3, 12], [2, 24], [4, 32]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); });
      gl.bindVertexArray(null); CK = { cita, taban, gobek, civi, bas, ibre, yuz };
    }
    // c: çark resmi (kare tuval), n dilim, aci saat yönünde dönüş, ibre sapması, vurgu 0..1
    let ckDoku = null, ckKaynak = null;
    function cark({ resim, n, aci, sap = 0, vurgu = 0 }) {
      carkKur(); if (ckKaynak !== resim) { ckKaynak = resim; if (ckDoku) gl.deleteTexture(ckDoku); ckDoku = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ckDoku); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, resim); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
      const pir = [1.02, .80, .42, 3], ceviz = [.33, .17, .09, 1], seg = Math.PI * 2 / n, P = [[CK.taban, ceviz], [CK.cita, pir], [CK.gobek, pir]].map(([m, plas]) => ({ m, plas, x: 0, y: 0, z: 0, yon: 0, olcek: 1, hep: 1 }));
      for (let i = 0; i < n; i++) { const u = i * seg + aci; P.push({ m: CK.civi, plas: pir, x: Math.sin(u) * 2.70, y: 0, z: -Math.cos(u) * 2.70, yon: 0, olcek: 1, hep: 1 }); }
      P.push({ m: CK.ibre, plas: [.74, .13, .13, 1], x: 0, y: 0, z: -3.20, yon: sap, olcek: 1, hep: 1 }, { m: CK.bas, plas: pir, x: 0, y: 0, z: -3.20, yon: 0, olcek: 1, hep: 1 });
      const a = tuval.width / tuval.height; ciz({ hx: 0, hy: 0, hz: -.05, yon: 0, egim: 1.16, uzak: Math.max(3.62 / a, 3.45) / Math.tan(FOV / 2) + .4, fov: FOV }, P, { cark: { doku: ckDoku, aci, seg, vurgu } });
    }

    /* ---------- yerleşim ve hareket ---------- */
    const OLC = [.42, .43, .46, .43, .42, .42, .38, .43];
    // karedeki yer: kenar çerçevesinde x, z
    function yer(poz, i, n, kodes) {
      const k = poz % 10, s = Math.floor(poz / 10); let x = yerX(k), z = n < 2 ? 5.74 : kar(n > 2 ? 5.02 : 5.24, n > 2 ? 5.92 : 5.88, i / (n - 1)); if (!k) { x = 5.3; z = n < 2 ? 5.35 : kar(4.9, 5.75, i / (n - 1)); }
      if (poz === 10) { if (kodes) { x = 5.08; z = n < 2 ? 5.12 : kar(4.8, 5.45, i / (n - 1)); } else { x = 5.2; z = 5.88 - i * .02; if (n > 1) x = kar(5.6, 4.95, i / (n - 1)); } }
      const [X, Z] = dondur(x, z, s * R90); return { x: X, z: Z, a: s * R90, k: n < 3 ? 1 : n < 5 ? .86 : .74 };
    }
    const dizi = (L, on) => L.map((p, i) => { const g = L.map((q, j) => j).filter(j => L[j].poz === p.poz && !!L[j].kodes === !!p.kodes).sort((a, b) => (a === on) - (b === on) || a - b); return yer(p.poz, g.indexOf(i), g.length, p.kodes); });
    const evler = ev => { const o = []; (ev || []).forEach((n, k) => { if (!n) return; const s = Math.floor(k / 10), x = yerX(k % 10); if (n > 4) { const [X, Z] = dondur(x, 4.68, s * R90); o.push({ m: 9, x: X, y: .075, z: Z, yon: s * R90, olcek: .25 }); } else for (let i = 0; i < n; i++) { const [X, Z] = dondur(x + (1.5 - i) * .235, 4.68, s * R90); o.push({ m: 8, x: X, y: .075, z: Z, yon: (s + 1) * R90, olcek: .188 }); } }); return o; };
    const UST = { 1: [1, 0, 0, 0, 1, 0, 0, 0, 1], 6: [1, 0, 0, 0, -1, 0, 0, 0, -1], 3: [0, 1, 0, -1, 0, 0, 0, 0, 1], 4: [0, -1, 0, 1, 0, 0, 0, 0, 1], 2: [1, 0, 0, 0, 0, -1, 0, 1, 0], 5: [1, 0, 0, 0, 0, 1, 0, -1, 0] }, ZB = 1.16;
    const zarlar = (z, yon) => (z || []).map((n, i) => { const [x, y] = dondur(i ? .84 : -.80, i ? .16 : -.10, yon), a = yon + (i ? -.34 : .26), M = UST[n], R = []; for (let k = 0; k < 9; k += 3) { const [X, Z] = dondur(M[k], M[k + 2], a); R.push(X, M[k + 1], Z); } return { m: 10, x, y: ZB / 2, z: y, R, olcek: ZB }; });
    // köşelerde kamera 45 derece döner, kenar boyunca sabit kalır
    const kamYon = q => { const s = Math.floor(q / 10), k = q - s * 10; return (s + (k < 1 ? -.5 + .5 * yum(k) : k > 9 ? .5 * yum(k - 9) : 0)) * R90; };
    const FOV = .60, tamUzak = () => { const a = tuval.width / tuval.height, t = Math.tan(FOV / 2); return 6.62 / (t * Math.min(a, 1)) + .3; };
    const genel = yon => ({ hx: 0, hz: 0, hy: 0, yon, egim: 1.50, uzak: tamUzak(), fov: FOV });
    // Süreler (ms): genel haritanın görünmesi, bir kare, kayarak gidiş, varınca bekleme
    const SURE = { genel: 1000, kare: 575, kay: 3030, var: 1000 };
    // d: { piyonlar:[{ m, poz, kodes }], kim, yeni:{ poz, kodes }, kay: kayarak, geri: geri geri, yakin: kamera zaten yakında, zar:[a, b], evler }
    function oyun(d) {
      const A = dizi(d.piyonlar, d.kim), sonra = d.piyonlar.map((p, i) => i === d.kim ? { ...p, ...d.yeni } : p), B = dizi(sonra, d.kim), E = evler(d.evler), ilk = d.piyonlar[d.kim].poz, son = d.yeni.poz, geri = d.geri ? -1 : 1, N = d.kay ? 1 : (geri * (son - ilk) + 40) % 40 || 40;
      const bek = d.yakin ? 350 : SURE.genel, git = d.kay ? SURE.kay : cl(N * SURE.kare, 1660, N > 12 ? 9800 : 6960), dur = d.ara ? 700 : SURE.var, gec = d.yakin ? 0 : Math.min(700, git * .2), sure = bek + git + dur, y0 = kamYon(ilk), a0 = A[d.kim], b0 = B[d.kim];
      const yb = Math.floor(ilk / 10) * R90, Z3 = zarlar(d.zar, yb), durak = i => i <= 0 ? a0 : i >= N ? b0 : yer((ilk + geri * i + 40) % 40, 0, 1);
      function kare(t) {
        const o0 = genel(yb), u = cl((t - bek) / git), q = u * N, i = Math.min(N - 1, Math.floor(q)), f = q - i, P = d.piyonlar.map((p, j) => { const k = yum(u * 1.6), a = A[j], b = B[j]; return { m: p.m, x: kar(a.x, b.x, k), y: 0, z: kar(a.z, b.z, k), yon: a.a, olcek: OLC[p.m] * kar(a.k, b.k, k) }; }), ben = P[d.kim];
        let kx, kz, ky;
        if (d.kay) { const k = yum(u); ben.x = kar(a0.x, b0.x, k); ben.z = kar(a0.z, b0.z, k); ben.y = .32 * Math.sin(Math.PI * k) ; let da = b0.a - a0.a; da -= Math.round(da / (4 * R90)) * 4 * R90; ben.yon = a0.a + da * k; kx = ben.x; kz = ben.z; let dy = kamYon(son) - y0; dy -= Math.round(dy / (4 * R90)) * 4 * R90; ky = y0 + dy * k; }
        else {
          const h = yum((f - .12) / .72), a = durak(i), b = durak(i + 1); ben.x = kar(a.x, b.x, h); ben.z = kar(a.z, b.z, h); let da = b.a - a.a; da -= Math.round(da / (4 * R90)) * 4 * R90; ben.yon = a.a + da * h;
          ben.y = u > 0 && u < 1 ? .52 * 4 * h * (1 - h) : 0; ben.egil = u > 0 && u < 1 ? .30 * Math.sin(2 * Math.PI * h) * -geri : 0;
          // kamera piyonu zıplamadan, akıcı izler
          const v = cl(q, 0, N), j = Math.min(N - 1, Math.floor(v)), c = durak(j), e = durak(j + 1); kx = kar(c.x, e.x, v - j); kz = kar(c.z, e.z, v - j); ky = kamYon(ilk + geri * v); }
        // yaklaşma hareketten biraz sonra başlar, tam varışta biter; bu sırada piyon hep görüntüde kalır
        const z = d.yakin ? 1 : yum((t - bek - gec) / (git - gec)), kq = kar(yb, ky, z), S = Math.sin(kq), K = Math.cos(kq), uz = o0.uzak * Math.pow(7.6 / o0.uzak, z), eg = kar(1.50, .74, z);
        const yari = Math.tan(FOV / 2) * uz, pay = .84 * (1 - z * z), en = yari * tuval.width / tuval.height * pay, boy = yari * pay, cek = (v, m) => Math.sign(v) * Math.max(0, Math.abs(v) - m);
        const sag = cek(kx * K + kz * S, en), asa = cek(-kx * S + kz * K, boy) - .85 * z;
        const c = { hx: sag * K - asa * S, hz: sag * S + asa * K, hy: .1 * z, yon: kq, egim: eg, uzak: uz, fov: FOV };
        const at = .55 + .45 * Math.sin(t / 130), hk = 1 - yum((t - bek + 100) / 250), kose = son % 10 === 0, hs = son === 10 ? 0 : yum((t - bek - git + 60) / 260), [hx, hz] = dondur(kose ? 5.3 : yerX(son % 10), 5.3, Math.floor(son / 10) * R90);
        ciz(c, P.concat(E, d.yakin || t >= (d.zarGec || 0) ? Z3 : []), { halka: [ben.x, ben.z, .62 + .10 * at, .95 * hk], hedef: [hx, hz, kose ? .8 : .5, hs], hedefA: [.8, Math.floor(son / 10) * R90] });
      }
      return { sure, bas: d.yakin ? 0 : bek, bit: bek + git, kare, vurus: d.kay ? [bek + git * .97] : Array.from({ length: N }, (_, i) => bek + (i + .82) * git / N) };
    }
    // Üstten serbest bakış: k = { hx, hz, uzak, yon }
    function bakis(k, piyonlar, ev) { const A = dizi(piyonlar, -1); ciz({ ...k, hy: 0, egim: 1.53, fov: FOV }, piyonlar.map((p, i) => ({ m: p.m, x: A[i].x, y: 0, z: A[i].z, yon: A[i].a, olcek: OLC[p.m] * A[i].k })).concat(evler(ev))); }
    ciz(genel(0), OLC.map((_, m) => ({ m, x: m - 4, y: 0, z: 0, yon: 0, olcek: .4 })).concat(evler([0, 1, 0, 5]), zarlar([1, 2], 0))); // ilk çizimin gecikmesi burada yaşansın
    // Online sahnesinin yapı taşları (sahne.js): yerler, ekran ile tahta arası dönüşüm
    const izdusum = (x, y, z) => { const V = sonVP; if (!V) return [.5, .5]; const w = V[3] * x + V[7] * y + V[11] * z + V[15]; return [(V[0] * x + V[4] * y + V[8] * z + V[12]) / w * .5 + .5, .5 - (V[1] * x + V[5] * y + V[9] * z + V[13]) / w * .5]; };
    return { ciz, yer, dizi, evler, yerX, dondur, kamYon, UST, OLC, izdusum, R90, oyun, bakis, cark, dagitim, gl, zarBoy: ZB, zarYer: [[-.80, -.10], [.84, .16]], uzak: tamUzak, FOV };
  }
  g.TAHTA = { kur };
})(globalThis);
