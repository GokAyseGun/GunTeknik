// Televizyonla oynarken telefondaki zarlar: parmakla tutulunca yükselir, el oynadıkça karışır,
// ekranın üst yarısından yukarı fırlatılınca telefondan çıkar. Zarın kaç geldiğini sunucu belirler.
(function (g) {
  'use strict';
  const Z = g.ZAR3, NK = [[.707, 0, .707], [-.707, 0, .707], [0, 0, 1]], carp = (a, b) => { const r = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
  // Bir eksen çevresinde dönüş
  function don(k, a) { const l = Math.hypot(...k) || 1, [x, y, z] = k.map(q => q / l), c = Math.cos(a), s = Math.sin(a), d = 1 - c; return [x * x * d + c, x * y * d - z * s, x * z * d + y * s, x * y * d + z * s, y * y * d + c, y * z * d - x * s, x * z * d - y * s, y * z * d + x * s, z * z * d + c]; }
  // Küçük yuvarlama hataları birikip zarı eğmesin
  function dik(r) { let a = r.slice(0, 3), b = r.slice(3, 6); const n = v => { const l = Math.hypot(...v); return v.map(x => x / l); }; a = n(a); const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; b = n(b.map((x, i) => x - d * a[i])); return [...a, ...b, a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  const EL = 1.32, KUTU = 7.4; // elde ne kadar büyür, tuvalin zar boyuna göre eni
  // Yerdeki ve eldeki yerler: elde zarlar birbirinin çevresinde döner, hiç iç içe geçmez
  const YER = { 1: [[0, 0]], 2: [[-.70, -.02], [.70, .02]], 3: [[-1.42, .02], [0, -.04], [1.42, .02]] }, ACI = { 1: [0], 2: [Math.PI, 0], 3: [Math.PI, Math.PI / 2, 0] }, YRC = { 1: 0, 2: .80, 3: .95 };

  // kok: Online'ın kutusu; at(): zarı yollar, olmazsa false döner; uyar(m): kısa yazı
  function kur(kok, at, uyar) {
    const e = document.createElement('div'); e.className = 'oEz'; e.innerHTML = '<div class="oEzU"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg><b>TV’ye fırlat</b></div><div class="oEzK"></div>'; kok.append(e); const kt = e.querySelector('.oEzK');
    let yuva = null, n = 2, B = 58, L = [], hal = 'yok', p = [0, 0], h = [0, 0], k = 0, kH = 0, fi = 0, borc = 0, yon = [0, -1], tut = null, v = [0, 0], son = 0, dongu = 0, boyu = '', bos = 0;
    const tuval = () => { if (Z.tuval.parentNode !== kt) kt.replaceChildren(Z.tuval); Z.tuval.style.visibility = ''; };
    const sifirla = () => { L = YER[n].map((q, i) => ({ r: Z.durus([6, 5, 2][i], 0, 0, [.24, -.33, .14][i], i === 2).r, ek: Math.random() * .7 - .35 })); fi = borc = 0; };
    function olc() { const w = Math.round(B * KUTU), a = `${w}|${B}`; if (boyu !== a) { boyu = a; kt.style.width = kt.style.height = w + 'px'; Z.boyut(w, w, B); } }
    // Zarların duracağı yer, düğmenin içindeki boşluktur
    function merkez() { const r = yuva.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
    function yerles() {
      const y = kok.querySelector('.oAt [data-zar]'); if (!y || !Z.var || kok.querySelector('.oPen[open]') && hal !== 'el') { if (hal === 'ucus' || hal === 'gitti') return; if (hal !== 'yok') { hal = 'yok'; tut = null; e.classList.remove('var', 'elde'); } yuva = null; return; }
      const m = +y.dataset.zar, b = Math.min(64, y.clientHeight / 1.75, y.clientWidth / (m === 3 ? 4.6 : 3.1)); if (hal === 'gitti' || hal === 'ucus') { if (y === yuva) return; hal = 'yok'; } if (y !== yuva && hal === 'el') { hal = 'yok'; tut = null; e.classList.remove('elde'); }
      if (hal === 'yok' || m !== n || Math.abs(b - B) > .5 && hal === 'yer') { yuva = y; n = m; B = b; sifirla(); hal = 'yer'; k = kH = 0; tuval(); Z.oynat(false); boyu = ''; olc(); p = h = merkez(); e.classList.add('var'); ciz(); return; }
      yuva = y; if (hal === 'yer') { const q = merkez(); if (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) > .5) { p = h = q; tasi(); } if (Z.tuval.parentNode !== kt) { tuval(); boyu = ''; olc(); ciz(); } }
    }
    const tasi = () => { const w = B * KUTU / 2; kt.style.transform = `translate3d(${(p[0] - w).toFixed(2)}px,${(p[1] - w).toFixed(2)}px,0)`; };
    function ciz() {
      tasi(); const y0 = .5 + k * (11 - 11 / EL) / .88; Z.ciz(L.map((d, i) => { const a = ACI[n][i] + fi, R = YRC[n], u = YER[n][i][0] * (1 - k) + Math.cos(a) * R * k, w = YER[n][i][1] * (1 - k) + Math.sin(a) * R * .62 * k, y = y0 + Math.sin(a) * R * .55 * k; return { p: Z.masa(u, w, y), r: d.r }; }));
    }
    function basla() { if (!dongu) { son = performance.now(); dongu = requestAnimationFrame(kare); } }
    function kare(t) {
      dongu = 0; const dt = Math.min(.05, Math.max(.001, (t - son) / 1000)); son = t; if (hal === 'yok' || !kok.isConnected) return;
      const yum = s => 1 - Math.exp(-dt / s); let dn = 0;
      if (hal === 'ucus') { p = [p[0] + v[0] * dt, p[1] + v[1] * dt]; v[1] -= 2600 * dt; dn = dt * 15; if (p[1] < -B * 3.2) { hal = 'gitti'; e.classList.remove('var'); return; } }
      else {
        // Eldeyken parmağı izler, bırakılınca yerine süzülür. Dönüş yalnız alınan yoldan doğar: el durunca zar da durur
        const o = p.slice(); p = p.map((x, i) => x + (h[i] - x) * yum(hal === 'el' ? .032 : .085)); k += (kH - k) * yum(kH ? .07 : .10); void o;
        const c = borc * yum(.055); borc -= c; dn = c / (B * .62); if (borc < .4) borc = 0;
      }
      if (dn > 0) { fi += dn * .42; L.forEach((d, i) => { const q = NK[i], x = [yon[1] + q[0] * .55 * (i ? -1 : 1) + d.ek, .45 * (i % 2 ? 1 : -1) + d.ek * .6, -yon[0] + q[2] * .35 * (i ? 1 : -1)]; d.r = dik(carp(don(x, dn * (1 + i * .17)), d.r)); }); }
      if (hal === 'don') { // yere inerken en yakın yüzüne oturur
        const f = yum(.07); fi += (Math.round(fi / (2 * Math.PI)) * 2 * Math.PI - fi) * f; L.forEach(d => { let en = 0, s = 1; for (let j = 0; j < 3; j++) if (Math.abs(d.r[3 + j]) > Math.abs(d.r[3 + en])) en = j; s = d.r[3 + en] < 0 ? -1 : 1; const a = [d.r[en] * s, d.r[3 + en] * s, d.r[6 + en] * s], ac = Math.acos(Math.min(1, a[1])); if (ac > .002) d.r = dik(carp(don([-a[2], 0, a[0]], ac * f), d.r)); d.ac = ac; });
        if (k < .004 && Math.hypot(p[0] - h[0], p[1] - h[1]) < .4 && L.every(d => d.ac < .012)) { hal = 'yer'; k = 0; p = h = merkez(); Z.oynat(false); boyu = ''; olc(); ciz(); return; }
      }
      ciz(); const durgun = hal === 'el' && !borc && Math.abs(kH - k) < .002 && Math.hypot(p[0] - h[0], p[1] - h[1]) < .15; if (!durgun) dongu = requestAnimationFrame(kare);
    }
    const ust = () => B * 1.15; // parmak zarları kapatmasın diye zarlar parmağın biraz üstünde durur
    function bas(x) {
      const b = x.target.closest && x.target.closest('.oAt'); if (!b || tut || hal !== 'yer' && hal !== 'don' || !Z.var) return; x.preventDefault();
      tut = { id: x.pointerId, x: x.clientX, y: x.clientY, bx: x.clientX, by: x.clientY, yol: 0, I: [[x.timeStamp, x.clientX, x.clientY]] }; hal = 'el'; kH = 1; h = [x.clientX, x.clientY - ust()]; Z.oynat(true); boyu = ''; olc(); e.classList.add('elde'); try { b.setPointerCapture(x.pointerId); } catch (q) {} basla();
    }
    function oyna(x) {
      if (!tut || x.pointerId !== tut.id || hal !== 'el') return; const dx = x.clientX - tut.x, dy = x.clientY - tut.y, d = Math.hypot(dx, dy); h = [x.clientX, x.clientY - ust()];
      if (d > 1.4) { tut.x = x.clientX; tut.y = x.clientY; tut.yol += d; borc = Math.min(borc + d, B * 7); const m = Math.min(1, d / 14), a = [yon[0] * (1 - m) + dx / d * m, yon[1] * (1 - m) + dy / d * m], l = Math.hypot(...a) || 1; yon = [a[0] / l, a[1] / l]; }
      tut.I.push([x.timeStamp, x.clientX, x.clientY]); while (tut.I.length > 2 && x.timeStamp - tut.I[0][0] > 120) tut.I.shift(); if (x.clientY < 14 && hiz(x.timeStamp)[1] < -250) return firlat(x.timeStamp); basla();
    }
    const hiz = t => { const a = tut.I[0], b = tut.I[tut.I.length - 1], s = Math.max(12, t - a[0]) / 1000; return [(b[1] - a[1]) / s, (b[2] - a[2]) / s]; };
    function firlat(t) {
      const q = hiz(t), y = yuva; tut = null; hal = 'ucus'; v = [Math.max(-900, Math.min(900, q[0])), Math.min(-1100, q[1] * 1.1)]; yon = [q[0] / 2000, -1]; e.classList.remove('elde'); basla();
      Promise.resolve(at()).then(o => { if (o) return; hal = 'yok'; if (y && y.isConnected) yerles(); });
    }
    function birak(x) {
      if (!tut || x.pointerId !== tut.id) return; if (hal !== 'el') { tut = null; return; } const t = tut, q = hiz(x.timeStamp); g.ELZAR.hiz = q; if (yuva && yuva.isConnected && x.clientY < innerHeight / 2 && q[1] < -200) return firlat(x.timeStamp);
      tut = null; e.classList.remove('elde'); if (!yuva || !yuva.isConnected) { hal = 'yok'; e.classList.remove('var'); return; } hal = 'don'; kH = 0; h = merkez(); basla(); bos++; const b = yuva.closest('.oAt'); if (bos > 2 && b) kok.classList.add('zarKolay'); uyar(t.yol < 25 ? 'Zarları parmağınla tut, yukarı fırlat' : x.clientY >= innerHeight / 2 ? 'Ekranın yarısını geçince yukarı fırlat' : 'Bırakırken yukarı doğru fırlat');
    }
    kok.addEventListener('pointerdown', bas); kok.addEventListener('pointermove', oyna); kok.addEventListener('pointerup', birak); kok.addEventListener('pointercancel', birak); const kay = () => yerles(); kok.addEventListener('scroll', kay, { capture: true, passive: true });
    return { yerles, hal: () => hal, _: () => ({ k, borc, p, L, fi, n }), kapat() { hal = 'yok'; cancelAnimationFrame(dongu); e.remove(); if (Z.tuval.parentNode === kt) Z.tuval.remove(); } };
  }
  g.ELZAR = { kur };
})(window);
