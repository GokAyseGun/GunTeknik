// Muğla haritası (yalnız Online). Fiyatlar, kiralar, sıra ve kurallar İstanbul ile birebir aynıdır; yalnız adlar ve yazılar değişir.
(function (g) {
  'use strict';
  const V = g.VERI, AD = {
    1: 'Kavaklıdere', 3: 'Yatağan', 5: 'Dalaman Havalimanı', 6: 'Seydikemer', 8: 'Ula', 9: 'Menteşe', 11: 'Köyceğiz', 13: 'Ortaca', 14: 'Dalaman', 15: 'Dalyan Tekne İskelesi',
    16: 'Sarıgerme', 18: 'Dalyan', 19: 'İztuzu', 21: 'Akyaka', 23: 'İçmeler', 24: 'Marmaris', 25: 'Marmaris İskelesi', 26: 'Göcek', 27: 'Fethiye', 29: 'Ölüdeniz',
    31: 'Datça', 32: 'Gümüşlük', 34: 'Bodrum', 35: 'Milas-Bodrum Havalimanı', 37: 'Türkbükü', 39: 'Yalıkavak'
  };
  const KARE = V.KARE.map((k, i) => AD[i] ? { ...k, ad: AD[i] } : k), GRUP = { ...V.GRUP, ist: { ...V.GRUP.ist, ad: 'Havalimanı ve iskeleler' } };
  const YAZI = { 5: 'Dalaman Havalimanı’na git. Başlangıçtan geçersen maaşını al.', 11: 'Köyceğiz’e git. Başlangıçtan geçersen maaşını al.', 24: 'Marmaris’e git. Başlangıçtan geçersen maaşını al.', 39: 'Yalıkavak’a git.' };
  const KART = { sans: V.KART.sans.map(c => YAZI[c.git] ? { ...c, y: YAZI[c.git] } : c.yakin === 'ist' ? { ...c, y: 'Sıradaki ilk havalimanı ya da iskeleye git. Boşsa alabilirsin. Sahibi varsa kiranın iki katını öde.' } : c), fon: V.KART.fon };
  const H = V.HABER, HABER = { ...H,
    turizm:  { ...H.turizm, r: 'yayla', b: 'Yayla şenliği başladı', m: 'Seydikemer, Ula ve Menteşe yaylaları doldu taştı. Buralarda kira iki katı.', s: 'Seydikemer, Ula ve Menteşe’de kira iki kat', bb: 'Yayla şenliği bitti', bm: 'Konuklar döndü. Seydikemer, Ula ve Menteşe’de kira normale indi.' },
    derbi:   { ...H.derbi, r: 'portakal', b: 'Portakal şenliği var', m: 'Köyceğiz, Ortaca ve Dalaman portakal şenliğine gelenlerle doldu. Buralarda kira iki katı.', s: 'Köyceğiz, Ortaca ve Dalaman’da kira iki kat', bb: 'Portakal şenliği bitti', bm: 'Tezgâhlar toplandı. Köyceğiz, Ortaca ve Dalaman’da kira normale indi.' },
    lodos:   { ...H.lodos, r: 'lodosM', m: 'Uçaklar kalkmıyor, tekneler bağlı. Havalimanı ve iskelelerin hiçbiri kira alamaz.', s: 'Havalimanı ve iskeleler kira alamaz', bm: 'Seferler başladı. Havalimanı ve iskeleler yeniden kira alır.' },
    trafik:  { ...H.trafik, r: 'sakar', m: 'Sakar rampası tıkandı, yol durdu. Herkes tek zarla ilerler.' },
    ulasim:  { ...H.ulasim, m: 'Havalimanı ya da iskeleye gelen, isterse bir sonrakine geçer.', s: 'Havalimanı ya da iskeleye gelen bir sonrakine geçebilir', bm: 'Havalimanı ve iskeleler arasında bedava geçiş kalktı.' },
    deprem:  { ...H.deprem, b: 'Muğla’da deprem' }
  };
  const O = V.OZELLIK.map((o, i) => i === 1 ? { ...o, e: 'İskeleleri ve Sular İdaresi’ni alamaz, oralarda iki kat kira öder.' }
    : i === 7 ? { ...o, a: 'Kendi iskelelerinde kirayı iki kat alır, başkasının iskelesinde kira ödemez.', e: 'Havalimanlarını alamaz, oralarda iki kat kira öder.', ke: 'Havalimanı alamaz, kirası iki kat' } : o);
  // Harita üzerindeki yerleri: boylam, enlem
  const YER = { 1: [28.36, 37.44], 3: [28.14, 37.34], 6: [29.35, 36.65], 8: [28.42, 37.10], 9: [28.36, 37.215], 11: [28.69, 36.97], 13: [28.77, 36.84], 14: [28.82, 36.765], 16: [28.72, 36.70], 18: [28.64, 36.835], 19: [28.615, 36.785], 21: [28.325, 37.055], 23: [28.23, 36.80], 24: [28.27, 36.86], 26: [28.94, 36.755], 27: [29.12, 36.625], 29: [29.12, 36.55], 31: [27.69, 36.73], 32: [27.235, 37.055], 34: [27.43, 37.037], 37: [27.38, 37.13], 39: [27.29, 37.105] };
  // Tahtada iki satıra bölünen adlar ve simgeleri
  g.VERI_MUGLA = { ...V, ad: 'mugla', baslik: 'Muğla', KARE, GRUP, KART, HABER, OZELLIK: O, YER, DESTE: { sans: [2.75, 3.32], fon: [2.75, -3.32] },
    AYRI: { 5: ['DALAMAN', 'HAVALİMANI'], 15: ['DALYAN', 'TEKNE İSKELESİ'], 25: ['MARMARİS', 'İSKELESİ'], 35: ['MİLAS-BODRUM', 'HAVALİMANI'] }, SIMGE: { 5: 'ucak', 35: 'ucak', 15: 'tekne', 25: 'tekne' } };
  // Online oyuncu renkleri: siyah çerçevede de seçilir
  g.RENKO = ['#E2463D', '#3D7DE6', '#2C9E58', '#A25AD3', '#F08A1D', '#14ACB4'];
  V.ad = 'istanbul'; V.baslik = 'İstanbul'; g.HARITA = { istanbul: V, mugla: g.VERI_MUGLA };
})(typeof globalThis !== 'undefined' ? globalThis : window);
