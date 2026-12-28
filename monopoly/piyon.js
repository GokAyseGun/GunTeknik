// Oyuncu piyonları: döküm metal görünümlü, bu uygulama için modellenmiş figürler (kaynak: piyon/figur.c)
(function (g) {
  'use strict';
  g.PIYON = ['Köpek', 'Kedi', 'Penguen', 'Araba', 'Ördek', 'Şapka', 'Dinozor', 'Gemi'].map(ad => ({ ad }));
  g.piyonResim = n => `<img class="piyon" src="piyon/${g.PIYON[n] ? n : 0}.webp" alt="" draggable="false">`;
})(typeof globalThis !== 'undefined' ? globalThis : window);
