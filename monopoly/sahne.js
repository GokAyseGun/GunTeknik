// Online oyunun sürekli duran 3B tahtası. Durumu tutar, hareketleri sırayla oynatır; hareket yokken hiç çizmez, pili yormaz.
// SAHNE.kur(tuval, harita) -> sahne. Yavaşlık SAHNE.sure çarpanından gelir (1 normal, .6 hızlı)
(function (g) {
  'use strict';
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), yum = x => { x = cl(x); return x * x * (3 - 2 * x); }, kar = (a, b, t) => a + (b - a) * t;
  const ras = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const renk = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const carp = (a, b) => { const r = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
  // Satır vektörü düzeni (tahta3b'deki R ile aynı): eksen çevresinde dönüş
  const don = (x, y, z, a) => { const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]; };

  async function kur(tuval, harita, ara) {
    const s = await g.TAHTA.kur(tuval, ara, harita); if (!s) return null;
    const { R90, FOV, OLC, UST } = s, ZB = 1.12, tf = Math.tan(FOV / 2), EG = 1.24;
    let P = [], ev = {}, sahip = {}, sira = -1, zar = null, W = 300, H = 300, q = 1, cam = null, gez = null, kam = null, hedef = null, sars = 0, kapali = false, rafi = 0, son = 0, ort = 16, say = 0;
    const cur = [], tw = new Set(), evAn = {}, sahAn = {}, ses = {};
    // Tahtanın dört köşesi görüntüye tam sığsın: uzaklık ve dikey kayma ölçüye göre bulunur
    let kad = null; const kadraj = () => { const o = W / H; if (kad && kad.o === o) return kad; const se = Math.sin(EG), ce = Math.cos(EG), R = 6.44;
      for (let u = 14; u < 60; u += .1) { const yn = (z, hz) => { const dz = z - hz; return [u - dz * ce, dz * se]; }; let hz = 0; for (let i = 0; i < 12; i++) { const [w1, y1] = yn(R, hz), [w2, y2] = yn(-R, hz); hz += (y1 / w1 + y2 / w2) * u * .5; } const [w1, y1] = yn(R, hz); if (R / (w1 * tf * o) < .985 && y1 / (w1 * tf) < .97) return kad = { o, uzak: u, hz }; } return kad = { o, uzak: 30, hz: 0 }; };
    const uzak0 = () => kadraj().uzak;
    const genel = () => ({ hx: 0, hz: kadraj().hz, hy: 0, yon: 0, egim: EG, uzak: uzak0(), fov: FOV });
    const RK = g.RENKO.map(renk);

    /* çizim */
    function kisiler(dt) {
      const L = P.map((p, i) => ({ ...p, i })).filter(p => !p.yok), A = s.dizi(L, L.findIndex(p => p.i === sira)); let dur = true;
      const o = L.map((p, j) => { const a = A[j], c = cur[p.i] || (cur[p.i] = { x: a.x, z: a.z, a: a.a, k: a.k }), f = dt ? 1 - Math.exp(-dt / 95) : 0; if (p.ov) { Object.assign(c, { x: p.ov.x, z: p.ov.z, a: p.ov.a, k: 1 }); return { m: p.m, x: p.ov.x, y: p.ov.y || 0, z: p.ov.z, yon: p.ov.a, egil: p.ov.egil || 0, olcek: OLC[p.m] * 1.08 }; }
        let da = a.a - c.a; da -= Math.round(da / (4 * R90)) * 4 * R90; c.x += (a.x - c.x) * f; c.z += (a.z - c.z) * f; c.a += da * f; c.k += (a.k - c.k) * f; if (Math.abs(a.x - c.x) + Math.abs(a.z - c.z) + Math.abs(da) > .004) dur = false; return { m: p.m, x: c.x, y: 0, z: c.z, yon: c.a, olcek: OLC[p.m] * 1.08 * c.k }; });
      return [o.flatMap((q, j) => [q, { m: 12, x: q.x, y: q.y > .02 ? q.y : 0, z: q.z, yon: 0, egil: q.egil, olcek: 1.05 * (P[L[j].i].ov ? 1 : cur[L[j].i].k), plas: [...RK[L[j].i], 1] }]).map((q, n) => n % 2 ? q : { ...q, y: q.y + .05 }), dur, L];
    }
    const sekme = u => { if (u >= 1) return 0; const [a, b, h] = u < .5 ? [0, .5, 1] : u < .78 ? [.5, .28, .16] : [.78, .22, .04], v = (u - a) / b; return a ? h * 4 * v * (1 - v) : h * (1 - v * v); };
    function yapilar(t) {
      const o = []; for (const k in ev) {
        const n = ev[k], a = evAn[k], L = Array(40).fill(0); L[k] = n; let M = n ? s.evler(L) : [];
        if (a) { const u = (t - a.t0) / a.sure; if (a.n0 < n) M = M.map((m, i) => i < a.n0 && n < 5 ? m : { ...m, y: m.y + 3.1 * sekme(u), egil: 0 });
          else { const E = Array(40).fill(0); E[k] = a.n0; const X = s.evler(E); M = (n === 0 || a.n0 === 5 ? M.concat(X) : M.concat(X.slice(n))).map((m, i) => i < M.length ? m : { ...m, y: m.y - .1 * u + (a.dep ? .06 * Math.sin(u * 40 + i) * (1 - u) : .5 * yum(u)), egil: a.dep ? (ras(i + +k) - .5) * 2.6 * yum(u * 1.3) : 0, olcek: m.olcek * (1 - yum(a.dep ? (u - .35) / .65 : u)) }); } }
        o.push(...M);
      } return o;
    }
    function isaretler(t) {
      const o = []; for (const k in sahip) { const h = sahip[k], n = +k, kn = Math.floor(n / 10), a = sahAn[k], u = a ? yum((t - a) / 420) : 1, [x, z] = s.dondur(s.yerX(n % 10), 6.25, kn * R90), r = RK[h.s], b = h.ip ? .45 : 1;
        o.push({ m: 11, x, y: .05 + (1 - u) * 1.2, z, yon: kn * R90, olcek: (h.ip ? .42 : .86) * Math.max(.02, u), plas: [r[0] * b + (1 - b) * .35, r[1] * b + (1 - b) * .35, r[2] * b + (1 - b) * .35, 1] }); }
      return o;
    }
    function ciz(t = performance.now(), dt = 0) {
      const [K, dur, L] = kisiler(dt), c = { ...(kam || (gez ? { ...genel(), ...gez } : genel())) }; if (sars) { c.hx += (Math.random() - .5) * .34 * sars; c.hz += (Math.random() - .5) * .34 * sars; c.yon += (Math.random() - .5) * .025 * sars; }
      cam = c; const Z = zar ? zar.map(z => ({ m: 10, x: z.x, y: z.y, z: z.z, R: z.R, olcek: ZB * z.b, plas: z.hiz ? [0, 0, 0, 4] : undefined })).filter(z => z.olcek > .02) : [], j = L.findIndex(p => p.i === sira), ek = {};
      if (j >= 0 && !P[sira].ov) ek.halka = [K[j * 2].x, K[j * 2].z, .60, .95];
      if (hedef) { const kose = hedef.k % 10 === 0, kn = Math.floor(hedef.k / 10), [x, z] = s.dondur(kose ? 5.3 : s.yerX(hedef.k % 10), 5.3, kn * R90); ek.hedef = [x, z, kose ? .8 : .5, hedef.g]; ek.hedefA = [.8, kn * R90]; }
      s.ciz(c, K.concat(yapilar(t), isaretler(t), Z), ek); return dur;
    }
    function olcu() { const d = Math.min(g.devicePixelRatio || 1, 2.6) * q, w = Math.round(W * d), h = Math.round(H * d); if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; } }
    function adim(t) {
      rafi = 0; if (kapali || s.gl.isContextLost()) return; const dt = son ? Math.min(60, t - son) : 16; if (son && t - son < 100) { ort = ort * .94 + (t - son) * .06; if (++say > 24 && ort > 25 && q > .55) { q *= .86; say = 0; ort = 16; olcu(); } } son = t;
      for (const w of [...tw]) { const u = w.sure ? cl((t - w.t0) / w.sure) : 1; try { w.fn(u, t); } catch (e) { console.warn(e); } if (u >= 1) { tw.delete(w); w.coz(); } }
      const dur = ciz(t, dt); if (tw.size || !dur) iste(); else { son = 0; if (q < .99) { const e = q; q = 1; olcu(); ciz(t, 0); q = e; } }
    }
    const iste = () => { if (!rafi && !kapali) rafi = requestAnimationFrame(t => { if (!son && q < 1) olcu(); adim(t); }); };
    // Süreli hareket: fn(0..1). Sayfa arkada kaldıysa zamanı gelince biter
    const sur = (ms, fn) => new Promise(coz => { ms *= g.SAHNE.sure; tw.add({ t0: performance.now(), sure: ms, fn, coz }); iste(); });

    /* zar: kenardan atılır, seker, yuvarlanır, söylenen yüz üstte durur */
    const cal = (k, ...a) => { if (ses[k]) try { ses[k](...a); } catch (e) {} };
    async function zarAt(L, no = 0) {
      const n = L.length, YER = n === 1 ? [[0, .1]] : n === 2 ? [[-.86, -.12], [.88, .18]] : [[-1.25, -.55], [1.15, -.45], [.05, 1.05]]; let vur = 0;
      const D = L.map((v, i) => { const R0 = carp(UST[v], don(0, 1, 0, (ras(no * 7 + i) - .5) * 1.5)), a = ras(no * 5 + i + 3) * .7 - .35, yx = i % 2 ? -1 : 1; return { v, i, R0, hiz: i === 2, x1: YER[i][0], z1: YER[i][1], x0: YER[i][0] - 3.4 * yx * (.6 + ras(no + i)), z0: 7.4 + i * .8, ex: [-1, a, yx * .55], ac: -(9.2 + 3 * ras(no * 3 + i)), gec: i * .07, x: 0, y: 0, z: 0, b: 1 }; });
      zar = D; const ilk = kam; kam = null;
      await sur(1650, u => { for (const d of D) { const v = cl((u - d.gec) / (1 - .14)), e = 1 - Math.pow(1 - v, 1.9), R = carp(d.R0, don(...d.ex, d.ac * Math.pow(1 - v, 1.35))), des = ZB * (.37 * (Math.abs(R[1]) + Math.abs(R[4]) + Math.abs(R[7])) + .13), h = v < .34 ? 2.9 * (1 - (v / .34) ** 2) : v < .60 ? 1.05 * 4 * ((v - .34) / .26) * (1 - (v - .34) / .26) : v < .78 ? .34 * 4 * ((v - .60) / .18) * (1 - (v - .60) / .18) : 0;
        d.R = R; d.x = kar(d.x0, d.x1, e); d.z = kar(d.z0, d.z1, e); d.y = des + h; const w = v > .78 ? 3 : v > .60 ? 2 : v > .34 ? 1 : 0; if (w > (d.w || 0)) { d.w = w; if (vur++ < 9) cal('zar', [1, .6, .3][w - 1]); } } }); kam = ilk;
    }
    async function zarGizle() { if (!zar) return; const D = zar; await sur(260, u => { for (const d of D) d.b = 1 - yum(u); }); if (zar === D) zar = null; iste(); }

    /* piyon: yol = gelinen kareler, kay: son ayak kayarak kodese */
    async function yuru(kim, yol, kay) {
      const p = P[kim]; if (!p || yol.length < 2) return; const es = genel(), YK = { egim: .86, uzak: 8.8 }; let z = 0, ky = s.kamYon(yol[0]); gez = null;
      const kamera = (x, zz, yn, k) => { const e = yum(k); kam = { hx: x * e * .82, hz: zz * e * .82 + (1 - e) * es.hz, hy: 0, yon: yn * e, egim: kar(es.egim, YK.egim, e), uzak: es.uzak * Math.pow(YK.uzak / es.uzak, e), fov: FOV }; };
      // Kamera açısı 0..2π; genel görünüme kısa yoldan dönsün
      const kisa = a => { a %= 4 * R90; return a > 2 * R90 ? a - 4 * R90 : a < -2 * R90 ? a + 4 * R90 : a; }; ky = kisa(ky);
      for (let j = 1; j < yol.length; j++) {
        const a = yol[j - 1], b = yol[j], sonA = j === yol.length - 1, kayar = kay && sonA, geri = (b - a + 40) % 40 === 37 && !kayar ? -1 : 1, N = kayar ? 1 : (geri * (b - a) + 40) % 40 || 40, ms = kayar ? 1700 : Math.min(N * 330, 5400) + 160;
        const tek = [{ poz: a, kodes: j === 1 ? p.kodes : 0 }], A = j === 1 && cur[kim] ? { x: cur[kim].x, z: cur[kim].z, a: cur[kim].a } : s.dizi(tek, 0)[0], B = s.dizi([{ poz: b, kodes: kayar }], 0)[0], du = i => i <= 0 ? A : i >= N ? B : s.yer((a + geri * i + 40) % 40, 0, 1);
        const z0 = z; let v0 = -1, y0 = ky;
        hedef = { k: b, g: 0 };
        await sur(ms, u => {
          const w = u * N, i = Math.min(N - 1, Math.floor(w)), f = w - i, o = {}; hedef.g = b === 10 ? 0 : yum((u - .8) * 5) * .9;
          if (kayar) { const k = yum(u); o.x = kar(A.x, B.x, k); o.z = kar(A.z, B.z, k); o.y = .7 * Math.sin(Math.PI * k); let da = B.a - A.a; da -= Math.round(da / (4 * R90)) * 4 * R90; o.a = A.a + da * k + 2 * Math.PI * k; let dy = kisa(s.kamYon(b)) - y0; dy -= Math.round(dy / (4 * R90)) * 4 * R90; ky = y0 + dy * k; kamera(o.x, o.z, ky, z = Math.max(z0, yum(u * 1.6))); }
          else {
            const h = yum((f - .10) / .74), c = du(i), e = du(i + 1); let da = e.a - c.a; da -= Math.round(da / (4 * R90)) * 4 * R90; o.x = kar(c.x, e.x, h); o.z = kar(c.z, e.z, h); o.a = c.a + da * h; o.y = u < 1 ? .56 * 4 * h * (1 - h) : 0; o.egil = u < 1 ? .3 * Math.sin(2 * Math.PI * h) * -geri : 0;
            const v = cl(w, 0, N), m = Math.min(N - 1, Math.floor(v)), c1 = du(m), e1 = du(m + 1), yn = s.kamYon(((a + geri * v) % 40 + 40) % 40); let dy = yn - ky; dy -= Math.round(dy / (4 * R90)) * 4 * R90; ky += dy; z = Math.max(z0, yum(u * N / Math.min(N, 5))); kamera(kar(c1.x, e1.x, v - m), kar(c1.z, e1.z, v - m), ky, z);
            const vn = Math.floor(w + .16); if (vn > v0) { v0 = vn; if (vn > 0) cal('piyon', vn >= N); }
          }
          p.ov = o;
        });
        p.poz = b; if (sonA) p.kodes = kay ? 1 : 0; if (kayar) cal('piyon', true); if (!sonA) await sur(420, () => {});
      }
      p.ov = null; await sur(480, () => {}); const y1 = kisa(ky), k0 = { ...kam }; k0.yon = y1;
      await sur(560, u => { const e = yum(u), G = genel(); kam = {}; for (const k in G) kam[k] = kar(k0[k], G[k], e); if (hedef) hedef.g = .9 * (1 - e); }); kam = null; hedef = null; iste();
    }

    /* yapılar, sahip işaretleri, deprem */
    async function evYap(k, n, dep) { const n0 = ev[k] || 0; if (n0 === n) return; ev[k] = n; const a = evAn[k] = { t0: performance.now(), sure: (dep ? 1500 : n > n0 ? 720 : 480) * g.SAHNE.sure + 1, n0, dep }; let v = 0; await sur(dep ? 1500 : n > n0 ? 720 : 480, u => { if (!dep && n > n0 && u > .5 && !v) { v = 1; cal('ev'); } }); if (evAn[k] === a) delete evAn[k]; if (!ev[k]) delete ev[k]; iste(); }
    async function sahipYap(k, h) { const e = sahip[k]; if (!h) { delete sahip[k]; iste(); return; } sahip[k] = h; if (!e || e.s !== h.s) { sahAn[k] = performance.now(); await sur(430 / Math.max(.01, g.SAHNE.sure), () => {}); } iste(); }
    async function deprem(L) { cal('deprem'); L.forEach(k => evYap(k, 0, 1)); await sur(1900, u => { sars = Math.sin(Math.PI * Math.min(1, u * 1.15)) * (u < .87 ? 1 : 0); }); sars = 0; iste(); }

    // Hepsini olduğu gibi yerleştirir (animasyonsuz)
    function koy(d) { P = d.P.map(p => ({ ...p, ov: null })); ev = { ...d.ev }; sahip = { ...d.sahip }; sira = d.sira; zar = null; kam = null; hedef = null; cur.length = 0; for (const k in evAn) delete evAn[k]; iste(); }

    /* dokunma: sürükle, iki parmakla yaklaştır, kareye dokun */
    const isin = (nx, ny) => { const c = cam || genel(), S = Math.sin(c.yon), K = Math.cos(c.yon), ce = Math.cos(c.egim), se = Math.sin(c.egim), VZ = [-S * ce, se, K * ce], VX = [K, 0, S], VY = [VZ[1] * VX[2] - VZ[2] * VX[1], VZ[2] * VX[0] - VZ[0] * VX[2], VZ[0] * VX[1] - VZ[1] * VX[0]], a = (nx * 2 - 1) * tf * W / H, b = (1 - ny * 2) * tf, d = [0, 1, 2].map(i => VX[i] * a + VY[i] * b - VZ[i]), o = [c.hx + VZ[0] * c.uzak, VZ[1] * c.uzak, c.hz + VZ[2] * c.uzak], t = -o[1] / d[1]; return [o[0] + d[0] * t, o[2] + d[2] * t]; };
    function kare(nx, ny) { const [x, z] = isin(nx, ny); for (let n = 0; n < 4; n++) { const [X, Z] = s.dondur(x, z, -n * R90); if (Z > 4.5 && Z < 6.45 && X > -4.5 && X < 6.45) return n * 10 + (X > 4.5 ? 0 : Math.floor(5.5 - X)); } return -1; }
    const pt = new Map(); let bas = null; let sonTik = 0;
    const no = e => { const r = tuval.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }, sinirla = k => { k.uzak = cl(k.uzak, 7, uzak0()); const m = Math.max(0, 6.4 * (1 - (k.uzak - 7) / (uzak0() - 7)) + .2); k.hx = cl(k.hx, -m, m); k.hz = cl(k.hz, -m, m + kadraj().hz); if (k.uzak > uzak0() - .3) return null; return k; };
    tuval.addEventListener('pointerdown', e => { try { tuval.setPointerCapture(e.pointerId); } catch (x) {} pt.set(e.pointerId, no(e)); bas = { k: { ...genel(), ...gez }, p: [...pt.values()].map(x => [...x]), t: performance.now(), oy: 0 }; });
    tuval.addEventListener('pointermove', e => { if (!pt.has(e.pointerId) || !bas) return; pt.set(e.pointerId, no(e)); if (kam) return; const A = bas.p, B = [...pt.values()], or = L => [L.reduce((t, x) => t + x[0], 0) / L.length, L.reduce((t, x) => t + x[1], 0) / L.length]; if (A.length !== B.length) return; const [ax, ay] = or(A), [bx, by] = or(B); bas.oy = Math.max(bas.oy, Math.hypot((bx - ax) * W, (by - ay) * H)); if (bas.oy < 8 && B.length < 2) return;
      const k = { ...bas.k }; if (B.length > 1) { const u = L => Math.hypot((L[0][0] - L[1][0]) * W, (L[0][1] - L[1][1]) * H); k.uzak = bas.k.uzak * u(A) / Math.max(20, u(B)); bas.oy = 99; } const b = 2 * tf * k.uzak; k.hx = bas.k.hx - (bx - ax) * b * W / H; k.hz = bas.k.hz - (by - ay) * b / Math.sin(EG); const y = sinirla(k); gez = y ? { hx: y.hx, hz: y.hz, uzak: y.uzak } : { hx: 0, hz: kadraj().hz, uzak: uzak0() }; iste(); });
    const birak = e => { if (!pt.has(e.pointerId)) return; const p = pt.get(e.pointerId); pt.delete(e.pointerId); if (bas && !pt.size) { const t = performance.now(); if (e.type === 'pointerup' && bas.oy < 8 && t - bas.t < 450) { if (t - sonTik < 320) { const a = gez ? { ...gez } : { hx: 0, hz: kadraj().hz, uzak: uzak0() }, [x, z] = isin(...p), b = gez && gez.uzak < uzak0() - 1 ? { hx: 0, hz: kadraj().hz, uzak: uzak0() } : sinirla({ hx: x, hz: z, uzak: 11 }); sonTik = 0; clearTimeout(birak.z); sur(320 / Math.max(.01, g.SAHNE.sure), u => { const e2 = yum(u); gez = { hx: kar(a.hx, b.hx, e2), hz: kar(a.hz, b.hz, e2), uzak: kar(a.uzak, b.uzak, e2) }; }); } else { sonTik = t; const k = kare(...p); clearTimeout(birak.z); birak.z = setTimeout(() => { if (k >= 0 && api.sec) api.sec(k); }, 330); } } bas = null; } else if (pt.size) bas = { k: { ...genel(), ...gez }, p: [...pt.values()].map(x => [...x]), t: 0, oy: 99 }; };
    tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', birak);
    tuval.addEventListener('wheel', e => { e.preventDefault(); if (kam) return; const k = { ...genel(), ...gez }; k.uzak *= Math.exp(e.deltaY * .0012); const y = sinirla(k); gez = y ? { hx: y.hx, hz: y.hz, uzak: y.uzak } : null; iste(); }, { passive: false });
    tuval.addEventListener('webglcontextlost', () => { kapali = true; for (const w of tw) w.coz(); tw.clear(); if (api.kayip) api.kayip(); });

    const api = { s, ses, koy, zarAt, zarGizle, yuru, evYap, sahipYap, deprem, ciz: iste, kare, sec: null, kayip: null,
      boyut(w, h) { W = w; H = h; const e = q; if (!tw.size) q = 1; olcu(); if (!kapali) ciz(performance.now(), 0); q = e; }, siraYap(i) { sira = i; iste(); }, cikar(i) { if (P[i]) P[i].yok = 1; iste(); }, yerle(i, poz, kodes) { if (P[i]) { P[i].poz = poz; P[i].kodes = kodes; iste(); } },
      // Karenin ya da piyonun ekrandaki yeri (0..1)
      ekran(k) { const kn = Math.floor(k / 10), [x, z] = s.dondur(s.yerX(k % 10), 5.3, kn * R90); return s.izdusum(x, 0, z); }, piyonYer(i) { const c = cur[i]; return c ? s.izdusum(c.x, .4, c.z) : [.5, .5]; },
      dagitim: o => s.dagitim(o), cark: o => s.cark(o), dur(v) { kapali = v; if (!v) iste(); }, kapat() { kapali = true; for (const w of tw) w.coz(); tw.clear(); const x = s.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
    return api;
  }
  g.SAHNE = { kur, sure: 1 };
})(globalThis);
