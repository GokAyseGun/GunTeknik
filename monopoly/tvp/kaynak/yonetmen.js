// TV yönetmeni: kamera, ışık, piyonlar, yapılar ve efektler. Kare hızını sürekli ölçer, 30'un altına düşmeden önce çözünürlüğü kısar.
(function (g) {
  'use strict';
  const { yum, kar, karL, cl, ras, don, carp3, dondur, yerX, kamYon, OLC, BUY, UST, R90 } = g.TVC, PI = Math.PI, TAU = PI * 2;
  // yükseklik, ayrıntı (2 tam ağ, 1 seyrek ağ, 0 düz deniz), süs
  const KAL = [[1080, 2, 1], [990, 2, 1], [900, 2, 1], [810, 2, 1], [720, 2, 1], [720, 1, 1], [630, 1, 1], [560, 1, 0], [480, 0, 0]];
  const kisa = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; }, FOV = .70;

  async function kur(tuval, ay) {
    const c = await g.TVC.kur(tuval, ay), { RK } = c;
    let P = [], ev = {}, sahip = {}, sira = -1, zar = null, para = [], sars = 0, hedef = null, saat = 8.5, saatHiz = 24 / (9 * 60000), son = 0, zaman = 0, ZH = 1, dur = false, polis = 0, kutlama = null, buyukP = null, yapiKir = true;
    const cur = [], tw = new Set(), evAn = {}, sahAn = {}, parca = [], ses = {}; const cal = (k, ...a) => { if (ses[k]) try { ses[k](...a); } catch (e) { void e; } };

    /* ---------- kalite: ölçer, gerekirse iner, rahatsa çıkar ---------- */
    let q = 3; try { const k = +localStorage.getItem('tv_kal'); if (k > 0 && k < KAL.length) q = k; } catch (e) { void e; } const kalYaz = () => { try { localStorage.setItem('tv_kal', Math.min(q, 6)); } catch (e) { void e; } }; let top = 0, sy = 0, rahat = 0, bekle = 30, fps = 60; const yasak = {}; const enY = () => Math.round(innerHeight * Math.min(2, g.devicePixelRatio || 1));
    function olcu() { const h = Math.min(KAL[q][0], Math.max(480, enY())), w = Math.round(h * innerWidth / innerHeight); if (tuval.height !== h || tuval.width !== w) { tuval.width = w; tuval.height = h; } }
    function olc(ms) { if (ms > 260) return; if (bekle > 0) { bekle--; return; } top += ms; if (++sy < 40) return; const o = top / sy; fps = 1000 / o; top = sy = 0;
      if (o > 33.9 && q < KAL.length - 1) { yasak[q] = { an: zaman, n: (yasak[q] ? yasak[q].n : 0) + 1 }; q += o > 48 && q < KAL.length - 2 ? 2 : 1; rahat = 0; bekle = 12; olcu(); kalYaz(); }
      else if (o < 21 && q > 0) { const y = yasak[q - 1]; if (Math.min(KAL[q - 1][0], enY()) === Math.min(KAL[q][0], enY()) && KAL[q - 1][1] === KAL[q][1]) { q--; return; } if (++rahat >= 5 && !(y && (y.n > 2 || zaman - y.an < 120000 * y.n))) { q--; rahat = 0; bekle = 12; olcu(); kalYaz(); } } else rahat = 0; }
    olcu(); addEventListener('resize', olcu);

    /* ---------- günün ışığı ---------- */
    function isikHes() { const alt = Math.sin((saat - 6) / 12 * PI), gun = yum((alt + .12) / .36), sc = Math.exp(-Math.pow((alt - .08) / .17, 2)), ge = 1 - gun, az = PI * (saat - 6) / 12, w = v => [v[0] * (1 + .12 * sc), v[1] * (1 - .05 * sc), v[2] * (1 - .24 * sc)], m = [-.5, .72, -.42], s = [Math.cos(az) * .95, Math.max(.24, alt), -.42], L = karL(m, s, gun), l = Math.sqrt(L[0] * L[0] + L[1] * L[1] + L[2] * L[2]);
      return { ge, L: L.map(v => v / l), sert: kar(.55, .82, gun), yer: w(karL([.41, .50, .84], [1.06, 1.04, 1.0], gun)), kagit: w(karL([.42, .48, .70], [.97, .95, .92], gun)), parla: w(karL([.20, .26, .42], [.50, .64, .70], gun)), lamba: [1.08, .74, .34].map(v => v * yum((ge - .2) / .5)), metal: w(karL([.66, .72, .95], [.98, .97, .96], gun)), plas: w(karL([.62, .66, .84], [1, 1, 1], gun)), zar: w(karL([.92, .95, 1.08], [1.22, 1.2, 1.16], gun)), para: kar(.78, .95, gun), yazi: kar(.86, .97, gun), bulut: .26 * gun, ic: karL(karL([.055, .075, .20], [.16, .24, .45], gun), [.36, .19, .27], sc * .75), dis: karL(karL([.012, .018, .06], [.035, .055, .14], gun), [.10, .045, .12], sc * .7) }; }

    /* ---------- kamera ---------- */
    const kam = { hx: 0, hy: 0, hz: .1, yon: .5, egim: .5, uzak: 26, kx: -.14, ky: 0 }, hz_ = {}; let mod = { ad: 'genel', t0: 0 }, tau = 900, yan = -.165;
    const GEZ = c.muglaMi ? [[27.42, 37.08, -.5, .1, 4.6, .42], [28.64, 36.83, .7, .1, 4.4, .46], [29.14, 36.56, -1.1, -.4, 4.4, .42], [28.27, 36.87, .3, -.4, 4.8, .44], [27.75, 36.73, 1.0, .4, 5.0, .40], [28.36, 37.05, -.3, -1.0, 5.0, .46], [28.95, 36.74, .5, 1.1, 4.6, .42], [29.3, 36.85, -.6, .1, 5.4, .46], [28.05, 36.25, .2, .8, 5.6, .44]].map(x => { const [a, b] = c.cog(x[0], x[1]); return { x: a, z: b, y0: x[2], y1: x[3], uzak: x[4], egim: x[5] }; }) : [[-3, 5, .4, -.2, 6, .5], [5, -2, 1.9, 1.3, 6, .5], [2, -5, 2.9, 3.5, 6, .5], [-5, 1, -1.8, -1.2, 6, .5]].map(x => ({ x: x[0], z: x[1], y0: x[2], y1: x[3], uzak: x[4], egim: x[5] }));
    function hedefKam() {
      const t = zaman - mod.t0, u = zaman / 1000; let h;
      const genel = { hx: 0, hy: 0, hz: .12, yon: Math.sin(u * .11) * .13, egim: .97 + Math.sin(u * .083) * .05, uzak: 17.3 + Math.sin(u * .061) * .5, kx: yan, ky: 0 };
      if (mod.ad === 'genel') { h = genel; if (mod.gez && t > 15000) { const w = t - 15000, n = Math.floor(w / 24000), v = w % 24000; if (v < 11500) { const G = GEZ[(n * 4 + (mod.bas || 0)) % GEZ.length], e = v / 11500; h = { hx: G.x, hy: c.yuk(G.x, G.z) * .5, hz: G.z, yon: kar(G.y0, G.y1, e), egim: G.egim, uzak: G.uzak + e * .6, kx: yan * .6, ky: .02 }; } } }
      else if (mod.ad === 'gezi') { const n = Math.floor(t / 11000), G = GEZ[(n * 4) % GEZ.length], e = t % 11000 / 11000; h = { hx: G.x, hy: c.yuk(G.x, G.z) * .5, hz: G.z, yon: kar(G.y0, G.y1, e), egim: G.egim, uzak: G.uzak + 1.4, kx: mod.kx || 0, ky: 0 }; }
      else if (mod.ad === 'takip') { const a = P[mod.i], x = a && a.ov ? a.ov.x : cur[mod.i] ? cur[mod.i].x : 0, z = a && a.ov ? a.ov.z : cur[mod.i] ? cur[mod.i].z : 0, k = mod.q === undefined ? a ? a.poz : 0 : mod.q; h = { hx: x * .74, hy: 0, hz: z * .74, yon: kamYon((k % 40 + 40) % 40) + Math.sin(u * .3) * .09, egim: .62, uzak: 8.2, kx: yan * .35, ky: 0 }; }
      else if (mod.ad === 'kare') { const k = mod.i, kn = Math.floor(k / 10), [x, z] = dondur(k % 10 ? yerX(k % 10) : 5.2, 5.1, kn * R90); h = { hx: x * .80, hy: 0, hz: z * .80, yon: kn * R90 + Math.sin(t / 2600 - .6) * .35, egim: .52, uzak: 6.4, kx: yan * .35, ky: 0 }; }
      else if (mod.ad === 'zar') h = { hx: ZY[0][0] * .5 + .1, hy: 0, hz: c.muglaMi ? 1.9 : .6, yon: Math.sin(u * .2) * .1, egim: .86, uzak: 12.6, kx: yan * .8, ky: 0 };
      else if (mod.ad === 'kutla') h = { hx: 0, hy: .7, hz: 0, yon: u * .16, egim: .36, uzak: 11.5, kx: mod.kx === undefined ? yan : mod.kx, ky: .06 };
      else h = genel; return h;
    }
    function kamera(ad, ek = {}, t = 900) { if (mod.ad === ad && mod.i === ek.i && ad !== 'takip') { Object.assign(mod, ek); return; } mod = { ad, t0: zaman, bas: Math.floor(Math.random() * 9), ...ek }; tau = t; }
    function kamAd(dt) { const h = hedefKam(); h.yon = kam.yon + kisa(h.yon - kam.yon); const o = 2 / tau * 1.9, x = o * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x); for (const k in h) { const f = kam[k] - h[k], v = hz_[k] || 0, w = (v + o * f) * dt; hz_[k] = (v - o * w) * e; kam[k] = h[k] + (f + w) * e; } }

    /* ---------- parçacıklar ---------- */
    const at = p => { if (parca.length < 260) parca.push({ t0: zaman + (p.gec || 0), vx: 0, vy: 0, vz: 0, g: 0, b1: p.b, a: 1, don: 0, ...p }); };
    const toz = (x, z, n = 6, b = .5, r = [.86, .80, .68], y = .05) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random(), h = .5 + Math.random() * .8; at({ ad: 'duman', x: x + Math.cos(a) * .15, y, z: z + Math.sin(a) * .15, vx: Math.cos(a) * h * .9, vz: Math.sin(a) * h * .9, vy: .35 + Math.random() * .3, sure: 620 + Math.random() * 300, b: b * .5, b1: b * 1.7, r, a: .5 }); } };
    const pirilti = (x, y, z, r, n = 10, ya = .7) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; at({ ad: 'yildiz', x: x + Math.cos(a) * Math.random() * ya, y: y + Math.random() * .6, z: z + Math.sin(a) * Math.random() * ya, vy: .5 + Math.random() * .7, sure: 700 + Math.random() * 600, gec: Math.random() * 300, b: .34 + Math.random() * .3, b1: .05, r, ek: 1, don: Math.random() * 3 }); } };
    const dalga = (x, z, b = 1.6, gec = 0) => at({ ad: 'dalga', yer: 1, x, y: .02, z, sure: 950, gec, b: .3, b1: b, r: [.86, .95, .95], a: .75 }), su = (x, z) => { for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, h = .7 + Math.random() * 1.1; at({ ad: 'isik', x, y: .1, z, vx: Math.cos(a) * h, vz: Math.sin(a) * h, vy: 1.6 + Math.random() * 1.8, g: 6.5, sure: 520, b: .16, b1: .05, r: [.85, .95, 1], a: .9 }); } };
    const patla = (x, y, z, r, n = 22) => { at({ ad: 'isik', x, y, z, sure: 520, b: 5.5, b1: .6, r, a: .9, ek: 1 }); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, b = Math.acos(2 * Math.random() - 1), h = 3.4 + Math.random() * 1.3; at({ ad: i % 3 ? 'isik' : 'yildiz', x, y, z, vx: Math.sin(b) * Math.cos(a) * h, vy: Math.cos(b) * h, vz: Math.sin(b) * Math.sin(a) * h, g: 2.2, sure: 1300 + Math.random() * 600, b: .62, b1: .1, r, ek: 1, don: Math.random() * 3 }); } };

    /* ---------- karenin çizimi ---------- */
    const sekme = u => { if (u >= 1) return 0; const [a, b, h] = u < .5 ? [0, .5, 1] : u < .78 ? [.5, .28, .16] : [.78, .22, .04], v = (u - a) / b; return a ? h * 4 * v * (1 - v) : h * (1 - v * v); };
    function piyonlar(dt) { const L = P.map((p, i) => ({ ...p, i })).filter(p => !p.yok), A = c.dizi(L, L.findIndex(p => p.i === sira)); return L.map((p, j) => { const a = A[j], w = cur[p.i] || (cur[p.i] = { x: a.x, z: a.z, a: a.a, k: a.k }), f = 1 - Math.exp(-dt / 110); if (p.ov) { Object.assign(w, { x: p.ov.x, z: p.ov.z, a: p.ov.a, k: 1 }); return { m: p.m, i: p.i, x: p.ov.x, y: .05 + (p.ov.y || 0), z: p.ov.z, yon: p.ov.a, egil: p.ov.egil || 0, olcek: OLC[p.m] * BUY * (p.ov.b || 1), oy: p.ov.oy, disk: p.i, dk: 1 }; } let da = a.a - w.a; da -= Math.round(da / TAU) * TAU; w.x += (a.x - w.x) * f; w.z += (a.z - w.z) * f; w.a += da * f; w.k += (a.k - w.k) * f; const s = p.i === sira && mod.ad !== 'kutla' ? Math.max(0, Math.sin(zaman / 340)) * .06 : 0; return { m: p.m, i: p.i, x: w.x, y: .05 + s, z: w.z, yon: w.a, olcek: OLC[p.m] * BUY * w.k, disk: p.i, dk: w.k }; }); }
    function yapilar() { const D_ = [], H_ = []; for (const k in sahip) { const h = sahip[k], n = +k, kn = Math.floor(n / 10), a = sahAn[k], u = a ? yum((zaman - a) / 460) : 1, [x, z] = dondur(yerX(n % 10), 6.27, kn * R90), r = { o: (h.ip ? c.BAYI : c.BAY)[h.s], x, y: .01 + (1 - u) * 1.6, z, yon: kn * R90 }; (u < 1 ? H_ : D_).push(r); }
      for (const k in ev) { const n = ev[k], a = evAn[k], M = c.evler(+k, n); if (!a) { D_.push(...M); continue; } const u = cl((zaman - a.t0) / a.sure); if (a.n0 < n) M.forEach((m, i) => { if (i < a.n0 && n < 5) return D_.push(m); const v = cl(u * 1.25 - (n < 5 ? (i - a.n0) * .12 : 0)); H_.push({ ...m, y: 4.2 * sekme(v), olcek: m.olcek * (v < .5 ? 1.25 - .5 * v : 1) }); }); else { const X = c.evler(+k, a.n0); D_.push(...(a.n0 === 5 ? [] : M)); (n === 0 || a.n0 === 5 ? X : X.slice(n)).forEach((m, i) => H_.push({ ...m, y: a.dep ? .05 * Math.abs(Math.sin(u * 40 + i)) * (1 - u) : 1.4 * yum(u), egil: a.dep ? (ras(i + +k) - .5) * 2.8 * yum(u * 1.3) : 0, olcek: m.olcek * (1 - yum(a.dep ? (u - .4) / .6 : u)) })); if (n && a.n0 === 5) H_.push(...M.map(m => ({ ...m, olcek: m.olcek * yum(u) }))); } }
      return [D_, H_]; }
    let yapiAn = false;
    function ciz(dt) {
      const I = isikHes(), K = piyonlar(dt), kal = KAL[q], han = Object.keys(evAn).length || Object.keys(sahAn).some(k => zaman - sahAn[k] < 480); if (yapiKir || han || yapiAn) { const [a, b] = yapilar(); c.yapiKur(a.concat(b)); yapiKir = false; } yapiAn = !!han;
      const kk = { ...kam, fov: FOV }; if (sars) { kk.hx += (Math.random() - .5) * .36 * sars; kk.hz += (Math.random() - .5) * .36 * sars; kk.yon += (Math.random() - .5) * .03 * sars; }
      const T = zaman / 1000, canli = []; if (kal[2]) c.CANLI.forEach((s, i) => { const u = T / s.s + i * .37, [x, z] = c.yolK(s.y, u), [x2, z2] = c.yolK(s.y, u + .004), a = Math.atan2(z2 - z, x2 - x); canli.push({ a: s.a, x, y: s.a === 'caretta' ? -.02 + Math.sin(T * .8) * .015 : .004 + Math.sin(T * 1.3 + i) * .006, z, yon: a, egil: Math.sin(T * 1.1 + i * 2) * .06, olcek: s.o * 1.12, iz: s.a !== 'caretta' }); });
      // Dalaman ile Milas-Bodrum arasında uçak, Ölüdeniz üstünde yamaç paraşütü, akşam öncesi balon
      if (kal[2] && c.muglaMi) { const u = T % 75 / 26; if (u < 1) { const [ax, az] = c.cog(28.79, 36.71), [bx, bz] = c.cog(27.66, 37.25), gd = Math.floor(T / 75) % 2, e = gd ? 1 - u : u, x = kar(ax, bx, e), z = kar(az, bz, e) + .5 * Math.sin(PI * u), y = .12 + 1.7 * Math.pow(Math.sin(PI * u), .8), dx = (bx - ax) * (gd ? -1 : 1), dz = (bz - az) * (gd ? -1 : 1) + .5 * PI * Math.cos(PI * u); canli.push({ a: 'ucak', x, y, z, yon: Math.atan2(dz, dx), egil: Math.cos(PI * u) * .3, olcek: 1.25, gl: 1 }); }
        const [px, pz] = c.cog(29.10, 36.53), pa = T * .32; canli.push({ a: 'parasut', x: px + Math.cos(pa) * .42, y: .95 + Math.sin(T * .21) * .18, z: pz + Math.sin(pa) * .34, yon: pa + PI / 2, olcek: .95, gl: 1 }); if (I.ge < .75) { const [bx, bz] = c.cog(28.62, 37.33); canli.push({ a: 'balon', x: bx + Math.sin(T * .05) * .7, y: .95 + Math.sin(T * .13) * .14, z: bz + Math.cos(T * .04) * .35, yon: T * .1, olcek: 1, gl: 1 }); } }
      const Z = zar ? zar.map(z => ({ x: z.x, y: z.y, z: z.z, R: z.R, olcek: ZB * z.b, hiz: z.hiz, h: z.h })).filter(z => z.olcek > .02) : [], pl = K.find(k => k.i === sira); if (buyukP) K.push(buyukP);
      const golge = () => {
        if (pl && !P[sira].ov && !kutlama) { const n = .5 + .5 * Math.sin(T * 2.6), r = RK[sira]; c.yere('halka', pl.x, .012, pl.z, 1.9 + n * .25, 1.9 + n * .25, r, .8, 0); c.yere('isik', pl.x, .013, pl.z, 2.8, 2.8, r, .35 + n * .15, 1); }
        if (hedef && hedef.g > .01) { const kose = hedef.k % 10 === 0, kn = Math.floor(hedef.k / 10), [x, z] = dondur(kose ? 5.3 : yerX(hedef.k % 10), 5.3, kn * R90), r = RK[Math.max(0, sira)]; c.yere('hedef', x, .014, z, (kose ? 1.75 : 1.18) * 1.36, 1.75 * 1.36, r.map(v => v * 1.2), hedef.g, 0, kn * R90); }
        for (const k of K) { const h = k.y - .05; c.yere('golge', k.x + .07 + h * .3, .015, k.z + .07 + h * .1, 1.35 * (k.dk || 1) + h * .4, 1.15 * (k.dk || 1) + h * .4, [0, 0, 0], .62 / (1 + h * 1.4)); }
        for (const k in ev) { const kn = Math.floor(k / 10), [x, z] = dondur(yerX(k % 10), 4.74, kn * R90), t = kn % 2, n = ev[k] === 5 ? .7 : .3 + ev[k] * .24; c.yere('golge', x + .04, .012, z + .05, t ? .62 : n + .35, t ? n + .35 : .62, [0, 0, 0], .5); }
        for (const z of Z) c.yere('golge', z.x + .12 + z.h * .3, .016, z.z + .12, 1.9 + z.h * .3, 1.7 + z.h * .3, [0, 0, 0], .72 / (1 + z.h) * Math.min(1, z.olcek));
        for (const s of canli) { if (s.gl) c.yere('golge', s.x + s.y * .25, c.yuk(s.x, s.z) + .02, s.z + s.y * .15, .42, .34, [0, 0, 0], .26); else if (s.iz) { const a = s.yon, b = s.olcek; c.yere('iz', s.x - Math.cos(a) * .24 * b, .008, s.z - Math.sin(a) * .24 * b, .52 * b, .30 * b, I.kagit, .55, 0, a); } }
        for (const p of parca) if (p.yer) parcaCiz(p);
      };
      const ust = () => {
        if (I.ge > .12) { const n = yum((I.ge - .12) / .5); for (const k in ev) { const kn = Math.floor(k / 10), [x, z] = dondur(yerX(k % 10), 4.69, kn * R90); c.dik('isik', x, .16, z, ev[k] === 5 ? 1.35 : 1.15, .85, [1, .74, .36], .55 * n, 1); } for (const s of canli) if (s.iz) c.dik('isik', s.x, .12, s.z, .55, .4, [1, .8, .45], .55 * n, 1); }
        if (kal[2] && c.muglaMi && kam.uzak > 6) for (let i = 0; i < 5; i++) { const u = (T / (150 + i * 23) + i * .21) % 1, x = -7 + 14 * u, z = -3.4 + i * 1.65 + Math.sin(i * 5 + T * .02) * .3, a = Math.min(1, u * 5, (1 - u) * 5) * .34 * kar(.35, 1, 1 - I.ge); c.dik('bulut', x, 1.75 + (i % 3) * .2, z, 2.1 + (i % 2) * .7, 1.05, karL([.35, .40, .62], [.92, .90, .87], 1 - I.ge), a, 0); }
        if (polis > zaman) { const [x, z] = dondur(5.2, 5.2, R90), n = Math.floor(zaman / 160) % 2; c.dik('isik', x, .5, z, 5, 5, n ? [1, .1, .1] : [.15, .3, 1], .7, 1); }
        for (const p of parca) if (!p.yer) parcaCiz(p);
        if (buyukP) c.dik('isik', 0, 1.2, 0, 6.5, 6.5, [1, .8, .4], .28, 1);
      };
      c.ciz({ kam: kk, piyon: K, zar: Z, para, canli, golge, ust, yazi: kutlama ? 0 : kam.uzak > 14 ? .027 : .038 }, { ayr: kal[1], isik: I, zaman: T % 3600 });
    }
    function parcaCiz(p) { const t = zaman - p.t0; if (t < 0) return; const u = t / p.sure, s = t / 1000, b = kar(p.b, p.b1, u), a = p.a * (p.ek ? 1 - u * u : (1 - u) * Math.min(1, u * 8 + .2)); if (p.yer) return c.yere(p.ad, p.x, p.y, p.z, b, b, p.r, a, p.ek); c.dik(p.ad, p.x + p.vx * s, Math.max(.02, p.y + p.vy * s - .5 * p.g * s * s), p.z + p.vz * s, b, b * (p.or || 1), p.r, a, p.ek, p.don + s * (p.dh || 0)); }

    /* ---------- döngü: süreli hareketler ---------- */
    function adim(t) {
      if (dur) return; requestAnimationFrame(adim); if (c.gl.isContextLost()) return; const ham = son ? t - son : 16, dt = Math.min(100, ham); son = t; zaman += dt; if (document.visibilityState === 'visible') olc(ham);
      saat = (saat + dt * saatHiz) % 24; for (const w of Array.from(tw)) { const u = w.sure ? cl((zaman - w.t0) / w.sure) : 1; try { w.fn(u); } catch (e) { console.warn('hareket', e); } if (u >= 1) { tw.delete(w); w.coz(); } }
      for (let i = parca.length - 1; i >= 0; i--) if (zaman - parca[i].t0 > parca[i].sure) { parca[i] = parca[parca.length - 1]; parca.pop(); }
      if (kutlama && zaman > kutlama.son) { kutlama.son = zaman + 380 + Math.random() * 520; const r = RK[kutlama.i], L = [r.map(v => Math.min(1, v * 1.3)), [1, .8, .3], [.5, .85, 1], [1, .5, .6]]; patla((Math.random() - .5) * 11, 2.2 + Math.random() * 2.6, (Math.random() - .5) * 11, L[Math.floor(Math.random() * 4)], KAL[q][2] ? 34 : 16); cal('havai'); }
      kamAd(dt); ciz(dt);
    }
    const sur = (ms, fn) => new Promise(coz => tw.add({ t0: zaman, sure: ms * ZH, fn, coz }));

    /* ---------- zar: Akdeniz'e atılır, su sıçratır, sıra değişene kadar durur ---------- */
    const ZB = 1.06, ZY = c.muglaMi ? [[.42, 1.86], [1.62, 1.62], [.62, 3.12]] : [[-.8, -.1], [.9, .3], [.1, 1.35]];
    async function zarAt(L, no = 0) {
      const D_ = L.map((v, i) => { const yx = i % 2 ? -1 : 1; return { v, hiz: i === 2, R0: carp3(UST[v], don(0, 1, 0, (ras(no * 7 + i) - .5) * 1.3)), x1: ZY[i][0], z1: ZY[i][1], x0: ZY[i][0] - 3.6 * yx * (.6 + ras(no + i)), z0: 8.6 + i * .8, ex: [-1, ras(no * 5 + i + 3) * .7 - .35, yx * .55], ac: -(9.6 + 3 * ras(no * 3 + i)), gec: i * .07, x: 0, y: 9, z: 0, b: 1, h: 0, R: UST[v], w: 0 }; }); zar = D_; let vur = 0;
      await sur(1750, u => { for (const d of D_) { const v = cl((u - d.gec) / .86), e = 1 - Math.pow(1 - v, 1.9), R = carp3(d.R0, don(d.ex[0], d.ex[1], d.ex[2], d.ac * Math.pow(1 - v, 1.35))), ds = ZB * (.37 * (Math.abs(R[1]) + Math.abs(R[4]) + Math.abs(R[7])) + .13); d.h = v < .34 ? 3.1 * (1 - Math.pow(v / .34, 2)) : v < .60 ? 4.4 * ((v - .34) / .26) * (1 - (v - .34) / .26) : v < .78 ? 1.4 * ((v - .60) / .18) * (1 - (v - .60) / .18) : 0; d.R = R; d.x = kar(d.x0, d.x1, e); d.z = kar(d.z0, d.z1, e); d.y = ds + d.h; const w = v > .78 ? 3 : v > .60 ? 2 : v > .34 ? 1 : 0; if (w > d.w) { d.w = w; if (vur++ < 9) cal('zar', [1, .6, .3][w - 1]); const den = c.muglaMi && Math.abs(d.x) < 4.4 && Math.abs(d.z) < 4.4; if (den) { dalga(d.x, d.z, 2.6 - w * .5); if (w < 3) { dalga(d.x, d.z, 1.7, 140); su(d.x, d.z); } } else toz(d.x, d.z, 5, .4); } } });
    }
    async function zarGizle() { if (!zar) return; const D_ = zar; await sur(300, u => { for (const d of D_) d.b = 1 - yum(u); }); if (zar === D_) zar = null; }

    /* ---------- piyon ---------- */
    async function yuru(kim, yol, kay) {
      const p = P[kim]; if (!p || yol.length < 2) return; for (let j = 1; j < yol.length; j++) {
        const a = yol[j - 1], b = yol[j], sonA = j === yol.length - 1, kayar = kay && sonA, geri = (b - a + 40) % 40 === 37 && !kayar ? -1 : 1, N = kayar ? 1 : (geri * (b - a) + 40) % 40 || 40, ms = kayar ? 2300 : Math.min(N * 400, 6400) + 200, A = j === 1 && cur[kim] ? { x: cur[kim].x, z: cur[kim].z, a: cur[kim].a } : c.dizi([{ poz: a, kodes: j === 1 ? p.kodes : 0 }], 0)[0], B = c.dizi([{ poz: b, kodes: kayar }], 0)[0], du = i => i <= 0 ? A : i >= N ? B : c.yer((a + geri * i + 40) % 40, 0, 1); let v0 = 0;
        hedef = { k: b, g: 0 }; kamera('takip', { i: kim, q: a }, 780); if (kayar) { cal('siren'); polis = zaman + ms * ZH + 900; hedef = null; }
        await sur(ms, u => { const o = {}; if (hedef) hedef.g = (N < 2 ? yum(u * 2) : yum((u - .25) * 3)) * (.65 + .35 * Math.sin(zaman / 130));
          if (kayar) { const k = yum(u); o.x = kar(A.x, B.x, k); o.z = kar(A.z, B.z, k); o.y = 2.1 * Math.sin(PI * k); let da = B.a - A.a; da -= Math.round(da / TAU) * TAU; o.a = A.a + da * k + TAU * 2 * k; let dq = b - a; if (dq > 20) dq -= 40; if (dq < -20) dq += 40; mod.q = a + dq * k; }
          else { const w = u * N, i = Math.min(N - 1, Math.floor(w)), f = w - i, h = yum((f - .10) / .74), x = du(i), e = du(i + 1); let da = e.a - x.a; da -= Math.round(da / TAU) * TAU; o.x = kar(x.x, e.x, h); o.z = kar(x.z, e.z, h); o.a = x.a + da * h; o.y = u < 1 ? .62 * 4 * h * (1 - h) : 0; o.egil = u < 1 ? .3 * Math.sin(TAU * h) * -geri : 0; const ez = f < .1 ? 1 - f / .1 : f > .86 ? (f - .86) / .14 : 0; o.oy = u < 1 ? 1 - .10 * ez : 1; mod.q = a + geri * w; const vn = Math.floor(w + .16); if (vn > v0) { v0 = vn; cal('piyon', vn >= N); const t = du(vn); if (vn >= N) { toz(t.x, t.z, 9, .75); dalga(t.x, t.z, 2.2); } else toz(t.x, t.z, 3, .34); } } p.ov = o; });
        p.poz = b; if (sonA) p.kodes = kay ? 1 : 0; if (kayar) { cal('demir'); toz(B.x, B.z, 12, 1); sars = .5; sur(260, u => { sars = .5 * (1 - u); }); } if (!sonA) await sur(480, () => {});
      } p.ov = null; const H = hedef; sur(700, u => { if (H) H.g = .8 * (1 - u); }).then(() => { if (hedef === H) hedef = null; }); await sur(520, () => {});
    }

    /* ---------- yapılar, sahip bayrakları, para, deprem ---------- */
    async function evYap(k, n, dep) { const n0 = ev[k] || 0; if (n0 === n) return; ev[k] = n; const s = dep ? 1700 : n > n0 ? 1000 : 600, a = evAn[k] = { t0: zaman, sure: s * ZH + 1, n0, dep }; let v = 0; await sur(s, u => { if (!dep && n > n0 && u > .42 && !v) { v = 1; cal('ev'); const [x, z] = dondur(yerX(k % 10), 4.69, Math.floor(k / 10) * R90); toz(x, z, 9, .6); pirilti(x, .3, z, [1, .8, .35], 8, .5); } if (dep && u > .25 && !v) { v = 1; const [x, z] = dondur(yerX(k % 10), 4.69, Math.floor(k / 10) * R90); toz(x, z, 7, .9, [.70, .62, .52]); } }); if (evAn[k] === a) delete evAn[k]; if (!ev[k]) delete ev[k]; yapiKir = true; }
    async function sahipYap(k, h) { const e = sahip[k]; yapiKir = true; if (!h) { delete sahip[k]; return; } sahip[k] = h; if (!e || e.s !== h.s) { sahAn[k] = zaman; const [x, z] = dondur(yerX(k % 10), 6.27, Math.floor(k / 10) * R90); await sur(470, () => {}); toz(x, z, 4, .4); pirilti(x, .1, z, RK[h.s].map(v => v * 1.3), 9, .5); delete sahAn[k]; yapiKir = true; } }
    async function deprem(L) { cal('deprem'); L.forEach(k => evYap(k, 0, 1)); await sur(2400, u => { sars = Math.sin(PI * Math.min(1, u * 1.12)) * (u < .89 ? 1.1 : 0); }); sars = 0; }
    const nok = x => typeof x === 'number' ? cur[x] ? [cur[x].x, .7, cur[x].z] : [0, .6, 0] : x === 'otopark' ? (z => [z[0], .3, z[1]])(dondur(5.3, 5.3, 2 * R90)) : [c.muglaMi ? .9 : 0, .5, c.muglaMi ? 2.2 : 0];
    const BD = [500, 100, 50, 20, 10, 5, 1];
    // Banknotlar 3B uçar: verenden alana kıvrılarak gider
    async function ucur(den, nere, tutar) { const A = nok(den), B = nok(nere), L = []; let k = tutar; BD.forEach((d, b) => { while (k >= d && L.length < 11) { L.push(b); k -= d; } }); while (L.length < 5) L.push(L[L.length - 1] || 6); const uz = Math.sqrt(Math.pow(A[0] - B[0], 2) + Math.pow(A[2] - B[2], 2)), yuk = 1.6 + uz * .16; await Promise.all(L.map((b, i) => { const p = { b, x: A[0], y: A[1], z: A[2], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], kiv: 0, olcek: .01 }, r = ras(i + tutar) - .5, r2 = ras(i * 3 + 5) - .5; para.push(p); return sur(1180 + i * 60, u => { const v = yum(cl((u - i * .035) / (1 - i * .035))), s = Math.sin(PI * v); p.x = kar(A[0], B[0], v) + r * 2.2 * s; p.y = kar(A[1], B[1], v) + (yuk + r2) * s; p.z = kar(A[2], B[2], v) + r2 * 2.2 * s; p.olcek = Math.min(1, v * 7, (1 - v) * 6) * .92 + .01; p.kiv = .8 * Math.sin(v * 13 + i); p.R = carp3(don(1, 0, .4, Math.sin(v * 8 + i) * .8), don(0, 1, 0, i + v * 4)); }).then(() => { const n = para.indexOf(p); if (n >= 0) para.splice(n, 1); }); })); if (typeof nere === 'number') pirilti(B[0], .4, B[2], [1, .82, .35], 9, .6); }
    // Oyunun başında paralar ortadan oyunculara yağar
    async function dagit(n) { for (let i = 0; i < n * 9; i++) { const a = i / n * TAU + i * .31, p = { b: i % 7, x: 0, y: 0, z: 0, R: [1, 0, 0, 0, 1, 0, 0, 0, 1], kiv: 0, olcek: .01 }, g_ = i * 95; sur(g_, () => {}).then(() => { para.push(p); cal('hisir'); return sur(1700, u => { const v = yum(u), R = 1.2 + 5.4 * v; p.x = Math.cos(a + v * 1.4) * R; p.z = Math.sin(a + v * 1.4) * R; p.y = .3 + 3.1 * Math.sin(PI * Math.min(1, v * 1.05)); p.olcek = Math.min(1, u * 6, (1 - u) * 5) * .95 + .01; p.kiv = .8 * Math.sin(v * 12 + i); p.R = carp3(don(1, 0, .4, Math.sin(v * 9 + i) * .8), don(0, 1, 0, i + v * 5)); }); }).then(() => { const x = para.indexOf(p); if (x >= 0) para.splice(x, 1); }); } await sur(n * 9 * 95 + 1700, () => {}); }

    function koy(d) { P = d.P.map(p => ({ ...p, ov: null })); ev = { ...d.ev }; sahip = { ...d.sahip }; sira = d.sira; zar = null; hedef = null; para = []; kutlama = null; buyukP = null; polis = 0; sars = 0; cur.length = 0; for (const k in evAn) delete evAn[k]; for (const k in sahAn) delete sahAn[k]; yapiKir = true; }
    requestAnimationFrame(adim);
    return { c, ses, koy, zarAt, zarGizle, yuru, evYap, sahipYap, deprem, ucur, dagit, kamera, pirilti: (i, r) => { const w = cur[i]; if (w) pirilti(w.x, .5, w.z, r || [1, .82, .35], 16, .8); },
      kutla(i) { kutlama = { i, son: 0 }; if (saat > 5 && saat < 20.5) sur(2200, u => { saat = kar(saat, 21, u * .12); }); saatHiz = 0; saat = saat > 5 && saat < 20.5 ? saat : 21; if (P[i]) buyukP = { m: P[i].m, x: 0, y: .35, z: 0, yon: 0, olcek: OLC[P[i].m] * 3.6, dk: 3, i: -1 }; sur(1e7, () => { if (buyukP) buyukP.yon = zaman / 1600; }); kamera('kutla', {}, 1500); }, kutlaBit() { kutlama = null; buyukP = null; saatHiz = 24 / (9 * 60000); if (mod.ad === 'kutla') kamera('genel'); },
      siraYap(i) { sira = i; }, cikar(i) { if (P[i]) { P[i].yok = 1; const w = cur[i]; if (w) toz(w.x, w.z, 12, 1); } }, yerle(i, poz, kodes) { if (P[i] && !P[i].ov) { P[i].poz = poz; P[i].kodes = kodes; } }, hiz(v) { ZH = v; }, yan(v) { yan = v; },
      bilgi: () => ({ fps: Math.round(fps), kal: q, boy: tuval.width + 'x' + tuval.height, saat }), saatKoy(v) { saat = v; }, kaliteKoy(v) { q = v; bekle = 1e9; olcu(); }, kamKoy(k) { Object.assign(kam, k); for (const x in hz_) hz_[x] = 0; }, dur() { dur = true; }, _: { cur, kam, parca, hedefKam } };
  }
  g.TVY = { kur, KAL };
})(typeof globalThis !== 'undefined' ? globalThis : window);
