// Banknot resimleri: 2 x 4 gözlü tek tuval. Tasarım bize ait, setteki kâğıtların yalnız değer ve renk düzenine uyar
(function (g) {
  'use strict';
  const DEGER = [500, 100, 50, 20, 10, 5, 1], RENK = { 500: '#E6B94A', 100: '#EADBA9', 50: '#C4ABE0', 20: '#BCDCA6', 10: '#A6D4E6', 5: '#F0BAC3', 1: '#E9E6DD' };
  const koyu = (h, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  function resim() {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), W = 512, H = 256;
    DEGER.forEach((d, n) => {
      x.save(); x.translate(n % 2 * W, Math.floor(n / 2) * H); x.beginPath(); x.rect(0, 0, W, H); x.clip(); const r = RENK[d], k = koyu(r, .42), m = koyu(r, .72);
      const q = x.createLinearGradient(0, 0, W, H); q.addColorStop(0, r); q.addColorStop(.5, koyu(r, 1.0)); q.addColorStop(1, koyu(r, .90)); x.fillStyle = '#FBF8EE'; x.fillRect(0, 0, W, H); x.fillStyle = q; x.fillRect(13, 13, W - 26, H - 26);
      // ince dalga işlemesi
      x.save(); x.beginPath(); x.rect(24, 24, W - 48, H - 48); x.clip(); x.strokeStyle = m; x.globalAlpha = .55; x.lineWidth = 1.3; for (let i = -4; i < 24; i++) { x.beginPath(); for (let u = 0; u <= W; u += 6) x.lineTo(u, i * 12 + 15 * Math.sin(u / 38 + i * .55)); x.stroke(); }
      x.globalAlpha = .9; x.translate(W * .735, H / 2); for (let i = 0; i < 9; i++) { x.beginPath(); for (let u = 0; u <= 361; u += 3) { const a = u * Math.PI / 180, R = 66 + 20 * Math.cos(9 * a + i * .7); x.lineTo(Math.cos(a) * R, Math.sin(a) * R); } x.stroke(); }
      x.restore(); x.fillStyle = r; x.beginPath(); x.arc(W * .735, H / 2, 44, 0, 7); x.fill(); x.strokeStyle = k; x.lineWidth = 4; x.stroke();
      x.fillStyle = k; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '900 52px Gabarito, sans-serif'; x.fillText('₺', W * .735, H / 2 + 3);
      x.lineWidth = 5; x.strokeRect(25, 25, W - 50, H - 50); x.lineWidth = 2; x.strokeRect(34, 34, W - 68, H - 68);
      x.lineJoin = 'round'; x.strokeStyle = r; x.lineWidth = 14; x.font = '900 124px Gabarito, sans-serif'; x.strokeText(d, W * .315, H / 2 + 5); x.fillText(d, W * .315, H / 2 + 5);
      x.restore();
    });
    return c;
  }
  g.PARA3 = { DEGER, resim };
})(globalThis);
