// Çarkıfelek: dilimlerin resmi ve dönüş hesabı. Çizim tahta3b.js içindeki çark sahnesinde yapılır
(function (g) {
  'use strict';
  const TAU = Math.PI * 2, RT = { 0: '#23272F', 50: '#6B3FA0', 100: '#1F5FA8', 150: '#1C7A44', 200: '#B3261E', 300: '#C2620F', 400: '#0F7377', 500: '#A67A0C' };
  const koyu = (h, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  // L: [{ y: yazı, r: renk, im: piyon resmi }]
  function resim(L) {
    const N = 1280, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), n = L.length, w = TAU / n, R = N / 2, b = N / 5.8; // b: bir birim
    x.translate(R, R);
    L.forEach((d, i) => {
      const a = i * w - Math.PI / 2; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a, a + w); x.closePath(); const q = x.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, koyu(d.r, .62)); q.addColorStop(.55, d.r); q.addColorStop(1, koyu(d.r, .84)); x.fillStyle = q; x.fill();
      x.save(); x.rotate((i + .5) * w); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFF8E6'; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 10; x.shadowOffsetY = 3;
      const yr = d.im ? 2.24 : 1.98, en = 2 * (yr - .16) * Math.tan(Math.min(w, 1.5) / 2) * b * .86; let px = d.im ? .44 * b : .66 * b; x.font = `900 ${px}px Gabarito, sans-serif`; const m = x.measureText(d.y).width; if (m > en) { px *= en / m; x.font = `900 ${px}px Gabarito, sans-serif`; } x.fillText(d.y, 0, -yr * b);
      if (d.im) { const e = Math.min(1.0, 2.5 * Math.tan(Math.min(w, 1.2) / 2)) * b, o = d.im.naturalWidth / d.im.naturalHeight, gw = o > 1 ? e : e * o, gh = o > 1 ? e / o : e; x.shadowBlur = 16; x.drawImage(d.im, -gw / 2, -1.42 * b - gh / 2, gw, gh); }
      x.restore();
    });
    x.strokeStyle = '#D9A93C'; x.lineWidth = 7; for (let i = 0; i < n; i++) { const a = i * w - Math.PI / 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * R, Math.sin(a) * R); x.stroke(); }
    x.lineWidth = 5; for (const r of [2.62, .82]) { x.beginPath(); x.arc(0, 0, r * b, 0, TAU); x.stroke(); }
    return c;
  }
  // İbrenin k. dilimin içinde durduğu açı; kay dilim içindeki yeri (-.36 .. .36)
  const acisi = (n, k, kay) => -(k + .5 + kay) * TAU / n;
  // Dönüş: bas açısından başlar, altı tam turdan sonra hedefte sürtünmeyle durur
  function donus(n, bas, hedef) {
    const w = TAU / n; let D = (hedef - bas) % TAU; if (D < 0) D += TAU; D += TAU * 6; const sure = 6400;
    const aci = t => { const u = Math.min(1, t / sure); return bas + D * (1 - Math.pow(1 - u, 3.3)); }, civi = t => Math.floor(aci(t) / w + 1e-6);
    // ibre: çivi geçerken iter, bırakınca geri yaylanır
    const sap = t => { const p = aci(t) / w, f = p - Math.floor(p), hiz = Math.pow(1 - Math.min(1, t / sure), 2.3); return -(f < .16 ? .30 * (1 - f / .16) : f > .90 ? .30 * (f - .90) / .10 : 0) * (hiz > .25 ? .75 + .25 * Math.sin(t) : 1); };
    return { sure, aci, civi, sap };
  }
  g.CARK3 = { resim, acisi, donus, RT };
})(globalThis);
