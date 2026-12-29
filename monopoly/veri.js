// Tahta, tapu ve kart verileri. Rakamlar evdeki setin (C1009, Klasik Türkçe) tahtasından ve tapularından alındı.
(function (g) {
  'use strict';
  const GRUP = {
    kahve:   { ad: 'Kahverengi', renk: '#7A3B2A', yazi: '#fff' },
    acik:    { ad: 'Açık mavi',  renk: '#A9D3E6', yazi: '#1F2E63' },
    pembe:   { ad: 'Pembe',      renk: '#B8307F', yazi: '#fff' },
    turuncu: { ad: 'Turuncu',    renk: '#DD7A22', yazi: '#1F1408' },
    kirmizi: { ad: 'Kırmızı',    renk: '#C22A33', yazi: '#fff' },
    sari:    { ad: 'Sarı',       renk: '#F0D21F', yazi: '#2B2505' },
    yesil:   { ad: 'Yeşil',      renk: '#1E8A47', yazi: '#fff' },
    mavi:    { ad: 'Lacivert',   renk: '#2257A8', yazi: '#fff' },
    ist:     { ad: 'İstasyon ve iskeleler', renk: '#2B2F38', yazi: '#fff' },
    kamu:    { ad: 'Elektrik ve su', renk: '#6B7688', yazi: '#fff' }
  };
  const a = (ad, grup, fiyat, ev, ...kira) => ({ ad, tip: 'arsa', grup, fiyat, ev, kira });
  const ist = ad => ({ ad, tip: 'ist', grup: 'ist', fiyat: 200 });
  const kamu = ad => ({ ad, tip: 'kamu', grup: 'kamu', fiyat: 150 });
  const sans = () => ({ ad: 'Şans', tip: 'kart', deste: 'sans' });
  const fon = () => ({ ad: 'Kamu Fonu', tip: 'kart', deste: 'fon' });
  // kira: boş arsa, 1 ev, 2 ev, 3 ev, 4 ev, otel
  const KARE = [
    { ad: 'Başlangıç', tip: 'bos' },
    a('Kasımpaşa', 'kahve', 60, 50, 2, 10, 30, 90, 160, 250),
    fon(),
    a('Dolapdere', 'kahve', 60, 50, 4, 20, 60, 180, 320, 450),
    { ad: 'Gelir Vergisi', tip: 'vergi', tutar: 200 },
    ist('Haydarpaşa Tren İstasyonu'),
    a('Sultanahmet', 'acik', 100, 50, 6, 30, 90, 270, 400, 550),
    sans(),
    a('Karaköy', 'acik', 100, 50, 6, 30, 90, 270, 400, 550),
    a('Sirkeci', 'acik', 120, 50, 8, 40, 100, 300, 450, 600),
    { ad: 'Kodes (ziyaretçi)', tip: 'bos' },
    a('Beyoğlu', 'pembe', 140, 100, 10, 50, 150, 450, 625, 750),
    kamu('Elektrik İdaresi'),
    a('Beşiktaş', 'pembe', 140, 100, 10, 50, 150, 450, 625, 750),
    a('Taksim', 'pembe', 160, 100, 12, 60, 180, 500, 700, 900),
    ist('Kadıköy Vapur İskelesi'),
    a('Harbiye', 'turuncu', 180, 100, 14, 70, 200, 550, 750, 950),
    fon(),
    a('Şişli', 'turuncu', 180, 100, 14, 70, 200, 550, 750, 950),
    a('Mecidiyeköy', 'turuncu', 200, 100, 16, 80, 220, 600, 800, 1000),
    { ad: 'Ücretsiz Otopark', tip: 'otopark' },
    a('Bostancı', 'kirmizi', 220, 150, 18, 90, 250, 700, 875, 1050),
    sans(),
    a('Erenköy', 'kirmizi', 220, 150, 18, 90, 250, 700, 875, 1050),
    a('Caddebostan', 'kirmizi', 240, 150, 20, 100, 300, 750, 925, 1100),
    ist('Kabataş Vapur İskelesi'),
    a('Nişantaşı', 'sari', 260, 150, 22, 110, 330, 800, 975, 1150),
    a('Teşvikiye', 'sari', 260, 150, 22, 110, 330, 800, 975, 1150),
    kamu('Sular İdaresi'),
    a('Maçka', 'sari', 280, 150, 24, 120, 360, 850, 1025, 1200),
    { ad: 'Kodese Gir', tip: 'kodeseGir' },
    a('Levent', 'yesil', 300, 200, 26, 130, 390, 900, 1100, 1275),
    a('Etiler', 'yesil', 300, 200, 26, 130, 390, 900, 1100, 1275),
    fon(),
    a('Bebek', 'yesil', 320, 200, 28, 150, 450, 1000, 1200, 1400),
    ist('Sirkeci Tren İstasyonu'),
    sans(),
    a('Tarabya', 'mavi', 350, 200, 35, 175, 500, 1100, 1300, 1500),
    { ad: 'Lüks Vergisi', tip: 'vergi', tutar: 100 },
    a('Yeniköy', 'mavi', 400, 200, 50, 200, 600, 1400, 1700, 2000)
  ];
  const KART = {
    sans: [
      { y: 'Üç kare geri dön.', geri: 3 },
      { y: 'Başlangıç karesine git, maaşını al.', git: 0 },
      { y: 'Sıradaki ilk idareye git. Boşsa alabilirsin. Sahibi varsa zar at. Tek idare 4 katı, iki idare 10 katı.', yakin: 'kamu' },
      { y: 'Haydarpaşa Tren İstasyonu’na git. Başlangıçtan geçersen maaşını al.', git: 5 },
      { y: 'Beyoğlu’na git. Başlangıçtan geçersen maaşını al.', git: 11 },
      { y: 'Kodese! Başlangıçtan geçilmez, maaş alınmaz.', kodes: 1 },
      { y: 'Sıradaki ilk istasyon ya da iskeleye git. Boşsa alabilirsin. Sahibi varsa kiranın iki katını öde.', yakin: 'ist' },
      { y: 'Caddebostan’a git. Başlangıçtan geçersen maaşını al.', git: 24 },
      { y: 'Sıradaki ilk istasyon ya da iskeleye git. Boşsa alabilirsin. Sahibi varsa kiranın iki katını öde.', yakin: 'ist' },
      { y: 'Kodesten bedava çıkış. Kart sende kalır, takasta da kullanabilirsin.', sakla: 1 },
      { y: 'Hız sınırını aştın: ₺15 ceza.', ode: 15 },
      { y: 'Yönetim kurulunun başına geçtin. Her oyuncuya ₺50 ver.', herkese: 50 },
      { y: 'Bütün yapılarına bakım: ev başına ₺25, otel başına ₺100.', onarim: [25, 100] },
      { y: 'Yeniköy’e git.', git: 39 },
      { y: 'Evinin kirası geldi: ₺150 al.', al: 150 }
    ],
    fon: [
      { y: 'Sana miras kaldı: ₺100 al.', al: 100 },
      { y: 'Başlangıç karesine git, maaşını al.', git: 0 },
      { y: 'Yıllık faizin yattı: ₺100 al.', al: 100 },
      { y: 'Cadde onarımına katıl: ev başına ₺40, otel başına ₺115.', onarim: [40, 115] },
      { y: 'Vergi iaden geldi: ₺20 al.', al: 20 },
      { y: 'Güzellik yarışmasında ikinci oldun: ₺10 al.', al: 10 },
      { y: 'Hisselerini sattın: ₺50 al.', al: 50 },
      { y: 'Kodese! Başlangıçtan geçilmez, maaş alınmaz.', kodes: 1 },
      { y: 'Kodesten bedava çıkış. Kart sende kalır, takasta da kullanabilirsin.', sakla: 1 },
      { y: 'Sigorta ödemen geldi: ₺100 al.', al: 100 },
      { y: 'Hastane masrafı: ₺100 öde.', ode: 100 },
      { y: 'Doğum günün! Her oyuncudan ₺10 al.', herkesten: 10 },
      { y: 'Okul taksidi: ₺50 öde.', ode: 50 },
      { y: 'Danışmanlık ücretin: ₺25 al.', al: 25 },
      { y: 'Banka hesabında lehine hata çıktı: ₺200 al.', al: 200 },
      { y: 'Doktor vizitesi: ₺50 öde.', ode: 50 }
    ]
  };
  const RENK = ['#C8352E', '#2C5FB8', '#1E7A46', '#7B3FA0', '#B85A0C', '#37404F'];
  // Şehir haberleri. b başlık, m açıklama ({..} yerine o anki yer ya da kişi gelir), s: etkisi sürerken görünen kısa yazı
  const HABER = {
    turizm:   { b: 'Turizm sezonu açıldı', m: 'Turistler Sultanahmet, Karaköy ve Sirkeci’ye akın etti. Buralarda kira iki katı.', s: 'Sultanahmet, Karaköy ve Sirkeci’de kira iki kat', yer: [6, 8, 9], bb: 'Turizm sezonu kapandı', bm: 'Turistler döndü. Sultanahmet, Karaköy ve Sirkeci’de kira normale indi.' },
    derbi:    { b: 'Bugün derbi var', m: 'Beşiktaş, Taksim ve Beyoğlu taraftarla doldu. Buralarda kira iki katı.', s: 'Beşiktaş, Taksim ve Beyoğlu’nda kira iki kat', yer: [11, 13, 14], bb: 'Derbi bitti', bm: 'Taraftar dağıldı. Beşiktaş, Taksim ve Beyoğlu’nda kira normale indi.' },
    kesinti:  { b: 'Elektrik ve su kesildi', m: 'Şehir karanlıkta, musluklar kuru. İki idare de kira alamaz.', s: 'Elektrik ve Sular İdaresi kira alamaz', bb: 'Elektrik ve su geldi', bm: 'Kesinti bitti. İki idare de yeniden kira alır.' },
    lodos:    { b: 'Lodos seferleri durdurdu', m: 'Vapurlar ve trenler çalışmıyor. İstasyon ve iskelelerin hiçbiri kira alamaz.', s: 'İstasyon ve iskeleler kira alamaz', bb: 'Lodos dindi', bm: 'Seferler başladı. İstasyon ve iskeleler yeniden kira alır.' },
    yol:      { b: 'Yol çalışması başladı', m: '{yer} kazı içinde kaldı. Buralarda kira yarıya indi.', s: '{yer}: kira yarı yarıya', bb: 'Yol çalışması bitti', bm: '{yer} yeniden açıldı, kira normale döndü.' },
    kampanya: { b: 'Müteahhitten kampanya', m: 'Evler ve oteller yarı fiyatına. Sırası gelen fırsatı kaçırmasın.', s: 'Ev ve otel yarı fiyatına', bb: 'Kampanya bitti', bm: 'Evler ve oteller yeniden tam fiyatına.' },
    yasak:    { b: 'İnşaat yasağı geldi', m: 'Belediye ruhsatları durdurdu. Kimse ev ya da otel kuramaz.', s: 'Ev ve otel kurulamaz', bb: 'İnşaat yasağı kalktı', bm: 'Ruhsatlar açıldı. Sırası gelen yeniden ev ve otel kurabilir.' },
    muzayede: { b: 'Tapu müzayedesi', m: '{yer} tapusu kapalı zarfla satılıyor. En yüksek teklifi yazan alır.' },
    ipotek:   { b: 'İpotekler silindi', m: 'Bankadan büyük jest. Bütün ipotekler tek kuruş ödenmeden kalktı.' },
    emlak:    { b: 'Emlak vergisi günü', m: 'Herkes elindeki her tapu için ₺10 ödüyor.' },
    bayram:   { b: 'Bayram harçlığı', m: 'En varlıklı oyuncu {kim}, herkese ₺50 harçlık veriyor.' },
    zam:      { b: 'Maaşlara zam geldi', m: 'Başlangıç’tan geçen ₺200 yerine ₺300 alır.', s: 'Başlangıç maaşı ₺300', bb: 'Maaş zammı geri alındı', bm: 'Başlangıç’tan geçen yeniden ₺200 alır.' },
    af:       { b: 'Genel af çıktı', m: 'Kodesteki herkes bedava çıktı. Af sürerken kodese giren de sırası gelince bedava çıkar.', s: 'Kodesten çıkış bedava', bb: 'Genel af sona erdi', bm: 'Kodese giren artık kartla, parayla ya da çift atarak çıkar.' },
    trafik:   { b: 'Trafik kilitlendi', m: 'Köprüler ve sahil yolu durdu. Herkes tek zarla ilerler.', s: 'Herkes tek zar atar', bb: 'Trafik açıldı', bm: 'Yollar boşaldı. Herkes yeniden bütün zarlarını atar.' },
    ulasim:   { b: 'Ulaşım bugün bedava', m: 'İstasyon ya da iskeleye gelen, isterse bir sonrakine geçer.', s: 'İstasyona gelen bir sonrakine geçebilir', bb: 'Bedava ulaşım bitti', bm: 'İstasyon ve iskeleler arasında bedava geçiş kalktı.' },
    deprem:   { b: 'Şehirde deprem', m: 'Bütün evler ve oteller yıkıldı. Hepsi kasaya döner, karşılığında para verilmez.' }
  };
  // Piyon özellikleri, piyon.js'teki sırayla. a artısı, e eksisi; ka ve ke sırası gelince adının altında görünen kısaları.
  // alir: kendi yerinde aldığı kiranın katı, oder: başkasında ödediği kiranın katı (0: ödemez), yasak: alamadığı tapular, ev, tapu, vergi: yüzde
  const VAPUR = [15, 25], TREN = [5, 35], SU = 28, kat = (L, n) => Object.fromEntries(L.map(p => [p, n]));
  const OZELLIK = [
    { bos: 2, ev: 120, a: 'Üstünde ev olmayan arsalarında kirayı iki kat alır.', e: 'Ev ve oteli yüzde 20 pahalıya kurar.', ka: 'Evsiz arsasında kira iki kat', ke: 'Ev ve otel yüzde 20 pahalı' },
    { af: 1, vergi: 0, yasak: [...VAPUR, SU], oder: { ...kat(VAPUR, 2), [SU]: 2 }, a: 'Kodesten bedava çıkar, vergi karelerinde ödeme yapmaz.', e: 'Vapur iskelelerini ve Sular İdaresi’ni alamaz, oralarda iki kat kira öder.', ka: 'Kodesten bedava çıkar, vergi ödemez', ke: 'İskele ve Sular’ı alamaz, kirası iki kat' },
    { alirG: { acik: 1.5, mavi: 1.5 }, oderG: { turuncu: 1.5, kirmizi: 1.5 }, a: 'Açık mavi ve lacivert yerlerinde bir buçuk kat kira alır.', e: 'Başkasının turuncu ve kırmızı yerlerinde bir buçuk kat kira öder.', ka: 'Açık mavi ve lacivertte 1,5 kat kira alır', ke: 'Turuncu ve kırmızıda 1,5 kat kira öder' },
    { gaz: 1, maas: -100, a: 'Tahtayı iki kez dolaşmada bir, zarı attıktan sonra isterse 1 kare fazla gider.', e: 'Başlangıç’tan geçince ₺200 yerine ₺100 alır.', ka: 'İki dolaşmada bir 1 kare fazla gidebilir', ke: 'Başlangıç’ta ₺100 eksik alır' },
    { maas: 50, maas3: 20, tekCift: 1, a: 'Başlangıç’tan geçince ₺200 yerine ₺250 alır, üç kişilik oyunda ₺220.', e: 'Çift atınca tekrar oynayamaz.', ka: 'Başlangıç’ta ₺50 fazla alır, üç kişide ₺20', ke: 'Çift atınca tekrar oynayamaz' },
    { tapu: 90, vergi: 150, a: 'Üstüne geldiği boş tapuyu yüzde 10 ucuza alır.', e: 'Gelir ve Lüks Vergisi’ni bir buçuk kat öder.', ka: 'Boş tapu yüzde 10 ucuz', ke: 'Vergiler bir buçuk kat' },
    { ez: 1, ev: 110, a: 'Rakibin evli arsasına gelince kirayı öder, sonra bir evini yıkar. Oteli yıkamaz.', e: 'Ev ve oteli yüzde 10 pahalıya kurar.', ka: 'Kira ödediği yerde bir evi yıkar', ke: 'Ev ve otel yüzde 10 pahalı' },
    { alir: kat(VAPUR, 2), oder: { ...kat(VAPUR, 0), ...kat(TREN, 2) }, yasak: TREN, a: 'Kendi vapur iskelelerinde kirayı iki kat alır, başkasının iskelesinde kira ödemez.', e: 'Tren istasyonlarını alamaz, oralarda iki kat kira öder.', ka: 'İskelesinde kira iki kat, başkasınınki bedava', ke: 'Tren istasyonu alamaz, kirası iki kat' }
  ];
  g.VERI = { OZELLIK, HABER, KARE, KART, GRUP, RENK, MAAS: 200, KODES: 10, KEFALET: 50, EV: 32, OTEL: 12 };
})(typeof globalThis !== 'undefined' ? globalThis : window);
