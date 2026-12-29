// Oyun motoru: ekrandan bağımsız. Bütün oyun tek bir düz nesnede (S) durur, kaydedilir ve geri alınır.
(function (g) {
  'use strict';
  const { KARE, KART, GRUP, MAAS, KODES, KEFALET, EV, OTEL } = g.VERI;
  const tl = n => '₺' + Number(n).toLocaleString('tr-TR');
  // Türkçe ekler: Ayşe'ye / Ayşe'nin, Mehmet'e / Mehmet'in, Barış'a / Barış'ın
  const sonUnlu = ad => { const a = ad.toLocaleLowerCase('tr-TR'), u = a.match(/[aeıioöuü]/g); return [u ? u[u.length - 1] : 'e', /[aeıioöuü]$/.test(a)]; };
  const ye = ad => { const [u, s] = sonUnlu(ad); return `${ad}’${s ? 'y' : ''}${'aıou'.includes(u) ? 'a' : 'e'}`; };
  const den = ad => { const [u] = sonUnlu(ad); return `${ad}’${/[fstkçşhp]$/.test(ad.toLocaleLowerCase('tr-TR')) ? 't' : 'd'}${'aıou'.includes(u) ? 'a' : 'e'}n`; };
  const nin = ad => { const [u, s] = sonUnlu(ad); return `${ad}’${s ? 'n' : ''}${{ a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[u]}n`; };

  // ── Rastgelelik: tohum telefonun güvenli üretecinden gelir, durumu S.r içinde saklanır.
  // Böylece "geri al" sonrası aynı zar gelir; beğenmeyince yeniden atılamaz.
  function rast(S) {
    let [a, b, c, d] = S.r;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    S.r = [a, b, c, d];
    return t >>> 0;
  }
  function sayi(S, n) { const ust = Math.floor(4294967296 / n) * n; let x; do { x = rast(S); } while (x >= ust); return x % n; }
  function karistir(S, n) {
    const d = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = sayi(S, i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }

  // Oyun başında açılıp kapanan kurallar; oyun boyunca değişmez
  const KURAL0 = { otopark: true, esit: false, setsiz: false, yardim: false, cark: false };
  const kr = S => S.kural || KURAL0;
  // Çarktaki tutarlar (dilim sırası) ve yüzde ihtimalleri. İsim çarkında ihtimal fakirlik sırasına göre artar
  const CARK = [50, 500, 100, 300, 0, 200, 150, 400], CARKP = { 500: 3, 400: 5, 0: 8, 300: 10, 200: 14, 150: 17, 100: 20, 50: 23 };
  const agirlikli = (S, L) => { let x = sayi(S, L.reduce((a, b) => a + b, 0)); return L.findIndex(w => (x -= w) < 0); };
  // En fakir n pay, bir sonraki n-1 pay... en zengin 1 pay; eşitler paylarını bölüşür (paylar iki katı tutulur, tam sayı kalsın)
  function carkPay(S, L) { const V = L.map(i => servet(S, i)); return V.map(v => { const zengin = V.filter(x => x > v).length, esit = V.filter(x => x === v).length; return 2 * zengin + esit + 1; }); }
  const havuz = S => kr(S).otopark ? 'otopark' : 'banka'; // vergi ve cezaların gittiği yer
  const satis = (S, poz) => (KARE[poz].ev || 0) / (kr(S).esit ? 1 : 2); // bir yapının kasaya satış fiyatı
  function yeni(adlar, para, tohum, id, kasaci = null, kural = null) {
    // kasaci: kasayı tutan oyuncu, dagit: başlangıç paraları daha dağıtılmadı
    const S = {
      v: 2, id, basla: Date.now(), bitis: 0, r: tohum.map(x => x | 0),
      o: adlar.map((ad, i) => ({ ad, renk: i, para, poz: 0, kodes: false, deneme: 0, kart: [], iflas: false, kiraAl: 0, kiraVer: 0, gecis: 0, kodesSay: 0 })),
      ilkPara: para, kasaci, dagit: true, kural: { ...KURAL0, ...kural }, tur: 1, ilkKisi: null, cark: null, m: {}, otopark: 0, deste: null, sira: 0, asama: 'ilk',
      ilk: { aday: adlar.map((_, i) => i), i: 0, sonuc: {}, esit: false, kazanan: null },
      zar: null, cift: 0, tekrar: false, is: [], yol: [], olay: [], hamle: 0, ugrak: Array(40).fill(0), cikan: [], log: [], sonuc: null
    };
    for (let i = 0; i < 16; i++) rast(S);
    S.deste = { sans: karistir(S, KART.sans.length), fon: karistir(S, KART.fon.length) };
    return S;
  }

  // ── Yardımcılar
  const kimin = (S, poz) => S.m[poz] ? S.m[poz].s : null;
  const grupKare = grup => KARE.reduce((d, k, i) => (k.grup === grup && d.push(i), d), []);
  const tamSet = (S, i, grup) => grupKare(grup).every(p => kimin(S, p) === i);
  const mulkler = (S, i) => Object.keys(S.m).map(Number).filter(p => S.m[p].s === i).sort((x, y) => x - y);
  const yapi = S => { let ev = EV, otel = OTEL; for (const p in S.m) { const n = S.m[p].ev; if (n === 5) otel--; else ev -= n; } return { ev, otel }; };
  const kalan = S => S.o.map((_, i) => i).filter(i => !S.o[i].iflas);
  const ipotekDeger = poz => KARE[poz].fiyat / 2;
  const ipotekFaiz = poz => Math.ceil(KARE[poz].fiyat / 20);
  // Devralırken yüzde 10'u ödeyen, aynı hamlede kaldırırsa faizi ikinci kez ödemez
  const kaldirBedel = (S, poz) => S.m[poz].fz === S.hamle ? ipotekDeger(poz) : ipotekBedel(poz);
  const ipotekBedel = poz => ipotekDeger(poz) + ipotekFaiz(poz);
  function yaz(S, m) { S.olay.push(m); S.log.push(m); if (S.log.length > 150) S.log.splice(0, S.log.length - 150); }
  // Şu an para bulması / işlem yapması gereken kişi
  const aktif = S => S.is[0] && S.is[0].tip === 'ode' ? S.is[0].kim : S.sira;
  // Ev, otel, ipotek ve takas yalnız sırası gelende; başkasının borcu bekliyorsa para bulabilsin diye onda
  const sirasiz = (S, kim) => kim !== aktif(S) ? 'Sıra kendisinde değil' : null;
  const borc = is => is.kalem.reduce((t, k) => t + k.tutar, 0);

  function kira(S, poz, zarToplam, kat) {
    const k = KARE[poz], m = S.m[poz];
    if (!m || m.ip) return 0;
    if (k.tip === 'ist') return 25 * Math.pow(2, grupKare('ist').filter(p => kimin(S, p) === m.s).length - 1) * (kat || 1);
    if (k.tip === 'kamu') return zarToplam * (tamSet(S, m.s, 'kamu') ? 10 : 4);
    if (m.ev) return k.kira[m.ev];
    return k.kira[0] * (tamSet(S, m.s, k.grup) ? 2 : 1);
  }
  function servet(S, i) {
    let t = S.o[i].para;
    for (const p of mulkler(S, i)) t += (S.m[p].ip ? ipotekDeger(p) : KARE[p].fiyat) + S.m[p].ev * (KARE[p].ev || 0);
    return t;
  }

  // ── Zar
  function zarAt(S) {
    const a = sayi(S, 6) + 1, b = sayi(S, 6) + 1, top = a + b;
    // Başlayanı ve oyun bitirilirken kazananı belirleyen zar turu
    if (S.asama === 'ilk' || S.asama === 'final') {
      const I = S[S.asama], final = S.asama === 'final'; if (S.dagit && !final) return 'Önce kasa paraları dağıtsın'; if (I.kazanan !== null) return final ? 'Kazanan belli' : 'Başlayan belli';
      S.zar = [a, b];
      const kim = I.aday[I.i]; I.sonuc[kim] = top; I.i++; if (final && !I.esit) I.tur[kim] = top;
      if (I.i === I.aday.length) {
        const max = Math.max(...I.aday.map(i => I.sonuc[i])), es = I.aday.filter(i => I.sonuc[i] === max);
        if (es.length === 1) { I.kazanan = es[0]; if (final) S.log.push(`${S.o[es[0]].ad} en yüksek zarı attı: ${max}.`); }
        else S[S.asama] = { ...I, aday: es, i: 0, sonuc: {}, esit: true };
      }
      return null;
    }
    if (S.asama !== 'zar') return 'Şimdi zar atılmaz';
    const p = S.o[S.sira]; if (p.kodes && !S.kodesZar) return 'Önce kodesten nasıl çıkacağını seç';
    S.kodesZar = false; S.zar = [a, b]; S.olay = []; S.yol = [p.poz]; S.hamle++; S.asama = 'hamle'; S.tekrar = false;
    if (p.kodes) {
      if (a === b) { p.kodes = false; p.deneme = 0; yaz(S, `${p.ad} çift attı, kodesten çıktı.`); S.is.push({ tip: 'ilerle', n: top }); }
      else if (++p.deneme >= 3) {
        yaz(S, `${p.ad} üçüncü denemede de çift atamadı.`);
        S.is.push({ tip: 'ode', kim: S.sira, neden: 'Kodes çıkış ücreti', kalem: [{ kime: havuz(S), tutar: KEFALET }] }, { tip: 'cikis' }, { tip: 'ilerle', n: top });
      } else yaz(S, `${p.ad} çift atamadı, kodeste kaldı.`);
    } else if (a === b && ++S.cift === 3) { yaz(S, 'Üst üste üçüncü çift!'); kodese(S); }
    else { S.tekrar = a === b; S.is.push({ tip: 'ilerle', n: top }); }
    isle(S); return null;
  }
  function baslat(S) { S.sira = S.ilkKisi = S.ilk.kazanan; S.tur = 1; S.asama = 'zar'; S.zar = null; S.log.push(`${S.o[S.sira].ad} başlıyor.`); return null; }

  function kodese(S) {
    const p = S.o[S.sira]; p.poz = KODES; p.kodes = true; p.deneme = 0; p.kodesSay++; S.tekrar = false; S.yol.push(KODES);
    yaz(S, `${p.ad} kodese girdi.`);
  }
  function ileri(S, n) {
    const p = S.o[S.sira];
    const gecti = p.poz + n >= 40; if (gecti) p.gecis++;
    p.poz = (p.poz + n) % 40; S.yol.push(p.poz); return gecti;
  }
  // Kasanın vereceği para sıraya iş olarak girer, Tamam'a basılınca işlenir. Maaş, gelinen yerin ödemesinden önce verilir
  // Sosyal yardım açıksa o andaki varlıklara bakılır: geçen kişi tek başına en fakirse maaşı iki katı olur
  function maasEkle(S) {
    const i = { tip: 'kasa', tur: 'maas', kim: S.sira, tutar: MAAS };
    if (kr(S).yardim) { i.hesap = kalan(S).map(x => [x, servet(S, x)]).sort((a, b) => a[1] - b[1]); if (i.hesap[0][0] === S.sira && i.hesap[1] && i.hesap[1][1] > i.hesap[0][1]) i.tutar = MAAS * 2; }
    S.is.unshift(i); S.maas = { n: S.hamle, kim: i.kim, tutar: i.tutar };
  }
  function yuru(S, n, op) { const g = ileri(S, n); varis(S, op); if (g) maasEkle(S); }
  function kasaTamam(S) {
    const i = S.is[0]; if (!i || i.tip !== 'kasa') return 'Kasanın bekleyen işi yok';
    const p = S.o[i.kim]; p.para += i.tutar;
    if (i.tur === 'otopark') { S.otopark -= i.tutar; yaz(S, `Otoparkta biriken ${tl(i.tutar)} ${nin(p.ad)} oldu.`); }
    else yaz(S, `${p.ad} ${i.tutar > MAAS ? 'sosyal yardımla ' : ''}Başlangıç maaşını aldı: ${tl(i.tutar)}.`);
    S.is.shift(); isle(S); return null;
  }

  // Sıradaki işleri, oyuncudan karar isteyen bir işe gelene kadar yürütür
  function isle(S) {
    while (S.is.length && S.asama === 'hamle') {
      const i = S.is[0];
      if (i.tip === 'ilerle') { S.is.shift(); yuru(S, i.n, {}); }
      else if (i.tip === 'cikis') { S.is.shift(); S.o[S.sira].kodes = false; S.o[S.sira].deneme = 0; }
      else return;
    }
  }
  function varis(S, op) {
    const p = S.o[S.sira], poz = p.poz, k = KARE[poz]; S.ugrak[poz]++;
    if (k.fiyat) {
      const m = S.m[poz];
      if (!m) S.is.unshift({ tip: 'al', poz });
      else if (m.s === S.sira) yaz(S, 'Kendi yerinde, ödeme yok.');
      else if (m.ip) yaz(S, `${k.ad} ipotekli, kira yok.`);
      else if (k.tip === 'kamu') S.is.unshift({ tip: 'kamuZar', poz, kat: tamSet(S, m.s, 'kamu') ? 10 : 4 });
      else S.is.unshift({ tip: 'ode', kim: S.sira, poz, neden: 'Kira', kalem: [{ kime: m.s, tutar: kira(S, poz, 0, op.kat) }] });
    } else if (k.tip === 'vergi') S.is.unshift({ tip: 'ode', kim: S.sira, poz, neden: k.ad, kalem: [{ kime: havuz(S), tutar: k.tutar }] });
    else if (k.tip === 'kart') S.is.unshift({ tip: 'kart', deste: k.deste, no: S.deste[k.deste].shift() });
    else if (k.tip === 'kodeseGir') kodese(S);
    else if (k.tip === 'otopark') {
      if (S.otopark) S.is.unshift({ tip: 'kasa', tur: 'otopark', kim: S.sira, tutar: S.otopark });
      else yaz(S, kr(S).otopark ? 'Otoparkta birikmiş para yok.' : 'Ücretsiz otopark, işlem yok.');
    }
  }

  // ── Kartlar
  function kartUygula(S) {
    const i = S.is[0]; if (!i || i.tip !== 'kart') return 'Kart yok';
    S.is.shift();
    const c = KART[i.deste][i.no], ben = S.sira, p = S.o[ben], digerleri = kalan(S).filter(x => x !== ben);
    const cadi = i.deste === 'sans' ? 'Şans kartı' : 'Kamu Fonu kartı';
    if (c.sakla) { p.kart.push(i.deste); yaz(S, `${p.ad} kodesten çıkış kartını sakladı.`); }
    else S.deste[i.deste].push(i.no);
    if (c.al) { p.para += c.al; yaz(S, `${cadi}: ${p.ad} ${tl(c.al)} aldı.`); }
    if (c.ode) S.is.unshift({ tip: 'ode', kim: ben, neden: cadi, kalem: [{ kime: havuz(S), tutar: c.ode }] });
    if (c.herkese) S.is.unshift({ tip: 'ode', kim: ben, neden: cadi, kalem: digerleri.map(x => ({ kime: x, tutar: c.herkese })) });
    if (c.herkesten) {
      for (const x of digerleri) {
        if (S.o[x].para >= c.herkesten) { S.o[x].para -= c.herkesten; p.para += c.herkesten; }
        else S.is.push({ tip: 'ode', kim: x, neden: 'Doğum günü hediyesi', kalem: [{ kime: ben, tutar: c.herkesten }] });
      }
      yaz(S, `${p.ad} her oyuncudan ${tl(c.herkesten)} topladı.`);
    }
    if (c.onarim) {
      let ev = 0, otel = 0; for (const x of mulkler(S, ben)) { const n = S.m[x].ev; if (n === 5) otel++; else ev += n; }
      const t = ev * c.onarim[0] + otel * c.onarim[1];
      if (t) S.is.unshift({ tip: 'ode', kim: ben, neden: `Onarım (${ev} ev, ${otel} otel)`, kalem: [{ kime: havuz(S), tutar: t }] });
      else yaz(S, 'Yapısı yok, onarım ödemedi.');
    }
    if (c.git !== undefined) yuru(S, (c.git - p.poz + 40) % 40, {});
    if (c.geri) { p.poz = (p.poz - c.geri + 40) % 40; S.yol.push(p.poz); varis(S, {}); }
    if (c.yakin) { let n = 1; while (KARE[(p.poz + n) % 40].tip !== c.yakin) n++; yuru(S, n, c.yakin === 'ist' ? { kat: 2 } : {}); }
    if (c.kodes) kodese(S);
    isle(S); return null;
  }
  // v1 kayıtlarında Şans destesinin 14. sırasında kaldırılan Para Yağmuru kartı vardı
  function guncelle(S) {
    if (S.v !== 1) return S;
    const no = n => n > 14 ? n - 1 : n;
    S.deste.sans = S.deste.sans.filter(n => n !== 14).map(no);
    S.is = S.is.filter(i => i.tip !== 'yagmur' && !(i.tip === 'kart' && i.deste === 'sans' && i.no === 14)).map(i => i.tip === 'kart' && i.deste === 'sans' ? { ...i, no: no(i.no) } : i);
    S.v = 2; return S;
  }
  function kamuZar(S) {
    const i = S.is[0]; if (!i || i.tip !== 'kamuZar') return 'Zar gerekmiyor';
    const a = sayi(S, 6) + 1, b = sayi(S, 6) + 1; S.is.shift();
    S.is.unshift({ tip: 'ode', kim: S.sira, poz: i.poz, neden: 'Kira', zar: [a, b], kat: i.kat, kalem: [{ kime: kimin(S, i.poz), tutar: (a + b) * i.kat }] });
    return null;
  }

  // ── Satın alma ve açık artırma
  function al(S) {
    const i = S.is[0]; if (!i || i.tip !== 'al') return 'Satılık yer yok';
    const p = S.o[S.sira], f = KARE[i.poz].fiyat;
    if (p.para < f) return `${tl(f - p.para)} eksik`;
    p.para -= f; S.m[i.poz] = { s: S.sira, ev: 0, ip: false }; S.is.shift();
    yaz(S, `${p.ad}, ${KARE[i.poz].ad} tapusunu ${tl(f)} ile aldı.`); isle(S); return null;
  }
  function almadi(S) {
    const i = S.is[0]; if (!i || i.tip !== 'al') return 'Satılık yer yok';
    S.is[0] = { tip: 'artirma', poz: i.poz }; return null;
  }
  function artirma(S, kim, fiyat) {
    const i = S.is[0]; if (!i || i.tip !== 'artirma') return 'Açık artırma yok';
    const ad = KARE[i.poz].ad;
    if (kim === null) yaz(S, `${ad} açık artırmada satılmadı.`);
    else {
      const p = S.o[kim];
      if (!p || p.iflas) return 'Kazananı seç';
      if (!(Number.isInteger(fiyat) && fiyat >= 10)) return 'Teklifler en az ₺10 ile başlar';
      if (p.para < fiyat) return `${nin(p.ad)} parası ${tl(p.para)}`;
      p.para -= fiyat; S.m[i.poz] = { s: kim, ev: 0, ip: false };
      yaz(S, `${ad} açık artırmada ${tl(fiyat)} ile ${nin(p.ad)} oldu.`);
    }
    S.is.shift(); isle(S); return null;
  }

  // ── Ödeme ve iflas
  function ode(S) {
    const i = S.is[0]; if (!i || i.tip !== 'ode') return 'Borç yok';
    const p = S.o[i.kim], t = borc(i);
    if (p.para < t) return `${tl(t - p.para)} eksik`;
    p.para -= t;
    for (const k of i.kalem) {
      if (k.kime === 'otopark') S.otopark += k.tutar;
      else if (k.kime !== 'banka') { S.o[k.kime].para += k.tutar; if (i.poz !== undefined) { S.o[k.kime].kiraAl += k.tutar; p.kiraVer += k.tutar; } }
    }
    const tek = i.kalem.length === 1 && typeof i.kalem[0].kime === 'number' ? `, ${ye(S.o[i.kalem[0].kime].ad)}` : '';
    yaz(S, `${i.neden}: ${p.ad}${tek} ${tl(t)} ödedi.`);
    S.is.shift(); isle(S); return null;
  }
  // Bütün yapıları satıp bütün tapuları ipotek etse eline geçecek en çok para
  const enCok = (S, kim) => mulkler(S, kim).reduce((t, x) => t + S.m[x].ev * satis(S, x) + (S.m[x].ip ? 0 : ipotekDeger(x)), S.o[kim].para);
  // Oyundan çıkanın nesi kime geçer. borcu: ödenemeyen borç, boşsa oyuncu kendi isteğiyle ayrılıyor.
  // yol: 'kisi' tek alacaklı, 'hepsi' herkese borç, 'kasa' kasaya ya da otoparka borç
  function cikisPlan(S, kim, borcu) {
    const kalem = borcu && borcu.kalem, p = S.o[kim], tapu = mulkler(S, kim), kisi = (kalem || []).filter(k => typeof k.kime === 'number').map(k => k.kime), yol = !kisi.length ? 'kasa' : kisi.length === 1 ? 'kisi' : 'hepsi';
    const satilan = kisi.length ? Math.min(p.para, borcu.yapi || 0) : 0; // borçluyken satılan yapıların parası kasaya döner
    return { kim, yol, alan: yol === 'kisi' ? kisi[0] : null, kisi, satilan, para: p.para - satilan, tapu, kart: p.kart.length, otopark: yol === 'kasa' && !!kalem && kalem[0].kime === 'otopark',
      ev: tapu.reduce((t, x) => t + (S.m[x].ev < 5 ? S.m[x].ev : 0), 0), otel: tapu.filter(x => S.m[x].ev === 5).length,
      ipotek: yol === 'kisi' ? tapu.reduce((t, x) => t + (S.m[x].ip ? 0 : ipotekDeger(x)), 0) : 0 };
  }
  function cikar(S, kim, borcu) {
    const P = cikisPlan(S, kim, borcu), p = S.o[kim]; p.iflas = true; S.cikan.push(kim);
    for (const x of P.tapu) S.m[x].ev = 0; // yapılar kasaya döner, karşılığı kimseye verilmez
    if (P.yol === 'kisi') {
      const al = S.o[P.alan]; al.para += P.para + P.ipotek; al.kart.push(...p.kart);
      for (const x of P.tapu) S.m[x] = { s: P.alan, ev: 0, ip: true };
    } else {
      if (P.yol === 'hepsi') P.kisi.forEach((k, n) => { S.o[k].para += Math.floor(P.para / P.kisi.length) + (n < P.para % P.kisi.length ? 1 : 0); });
      else if (P.otopark) S.otopark += p.para;
      for (const d of p.kart) S.deste[d].push(KART[d].findIndex(c => c.sakla));
      for (const x of P.tapu) { delete S.m[x]; if (P.yol === 'kasa') S.is.push({ tip: 'artirma', poz: x }); }
    }
    p.para = 0; p.kart = []; return P;
  }
  function iflas(S) {
    const i = S.is[0]; if (!i || i.tip !== 'ode') return 'Borç yok';
    const kim = i.kim, p = S.o[kim];
    if (p.para >= borc(i)) return 'Parası yetiyor, iflas edemez';
    if (enCok(S, kim) >= borc(i)) return 'Ev satıp ipotek ederek ödeyebilir, iflas edemez';
    S.is.shift();
    S.is = S.is.filter(x => !(x.tip === 'ode' && (x.kim === kim || x.kalem.some(k => k.kime === kim))));
    if (kim === S.sira) { S.tekrar = false; S.is = S.is.filter(x => x.tip === 'artirma'); }
    const P = cikar(S, kim, i);
    yaz(S, `${p.ad} iflas etti.` + (P.yol === 'kisi' ? ` Parası${P.tapu.length ? ' ve ipotekli tapuları' : ''} ${ye(S.o[P.alan].ad)} geçti.` : (P.yol === 'hepsi' && P.para ? ' Parası eşit paylaşıldı.' : '') + (P.tapu.length ? P.yol === 'hepsi' ? ' Tapuları kasaya döndü.' : ' Tapuları açık artırmaya çıkıyor.' : '')));
    if (P.ipotek) yaz(S, `Kasa, devredilen tapuların ipotek parasını ${ye(S.o[P.alan].ad)} ödedi: ${tl(P.ipotek)}.`);
    if (kalan(S).length === 1) { S.is = []; return bitir(S); }
    isle(S); return null;
  }
  // Batmadan ayrılmak: kasaya batmış gibi işlenir
  function ayrilEngel(S, kim) {
    if (S.asama !== 'zar' && S.asama !== 'hamle') return 'Şu an ayrılmak olmaz';
    if (S.is.length) return 'Önce bekleyen işlemi bitirin';
    if (!S.o[kim] || S.o[kim].iflas) return 'Oyuncuyu seç';
    return null;
  }
  function ayril(S, kim) {
    const e = ayrilEngel(S, kim); if (e) return e;
    const zarda = S.asama === 'zar'; if (zarda) S.olay = [];
    const P = cikar(S, kim, null); S.o[kim].ayrildi = true;
    yaz(S, `${S.o[kim].ad} oyundan ayrıldı.${P.tapu.length ? ' Tapuları açık artırmaya çıkıyor.' : ''}`);
    if (kalan(S).length === 1) { S.is = []; return bitir(S); }
    if (kim === S.sira) { S.tekrar = false; if (zarda) { S.asama = 'hamle'; S.zar = null; S.yol = []; S.kodesZar = false; } }
    else if (zarda && P.tapu.length) { S.asama = 'hamle'; S.don = true; S.zar = null; S.yol = []; } // artırmalar bitince zar sırası aynı kişide kalır
    return null;
  }

  // ── Kodes
  function kefalet(S) {
    const p = S.o[S.sira]; if (S.asama !== 'zar' || !p.kodes) return 'Kodeste değil';
    if (p.para < KEFALET) return `${tl(KEFALET - p.para)} eksik`;
    p.para -= KEFALET; if (kr(S).otopark) S.otopark += KEFALET; p.kodes = false; p.deneme = 0; S.log.push(`${p.ad} ${tl(KEFALET)} ödeyip kodesten çıktı.`); return null;
  }
  // Kodeste üçüncü yol: çift atmayı denemek. Seçilince zar açılır
  function kodesZar(S) { const p = S.o[S.sira]; if (S.asama !== 'zar' || !p.kodes) return 'Kodeste değil'; S.kodesZar = true; return null; }
  function cikisKarti(S) {
    const p = S.o[S.sira]; if (S.asama !== 'zar' || !p.kodes || !p.kart.length) return 'Kart yok';
    const d = p.kart.shift(); S.deste[d].push(KART[d].findIndex(c => c.sakla)); p.kodes = false; p.deneme = 0;
    S.log.push(`${p.ad} kartını kullanıp kodesten çıktı.`); return null;
  }

  // ── Ev, otel, ipotek. *Engel fonksiyonları neden yapılamayacağını söyler (yapılabiliyorsa null)
  function koyEngel(S, poz) {
    const k = KARE[poz], m = S.m[poz];
    if (!m || k.tip !== 'arsa') return 'Buraya yapı kurulmaz';
    const i = m.s; if (sirasiz(S, i)) return sirasiz(S, i);
    const G = grupKare(k.grup);
    if (kr(S).setsiz) { if (m.ip) return 'İpotekli yere yapı kurulmaz'; }
    else if (!tamSet(S, i, k.grup)) return 'Renk takımı tamam değil';
    else if (G.some(p => S.m[p].ip)) return 'Takımda ipotekli arsa var';
    if (m.ev === 5) return 'Otel var, daha fazlası olmaz';
    if (G.some(p => kimin(S, p) === i && !S.m[p].ip && S.m[p].ev < m.ev)) return 'Önce takımın diğer arsalarına';
    const y = yapi(S);
    if (m.ev === 4 ? !y.otel : !y.ev) return m.ev === 4 ? 'Kasada otel kalmadı' : 'Kasada ev kalmadı';
    if (S.o[i].para < k.ev) return `${tl(k.ev - S.o[i].para)} eksik`;
    return null;
  }
  // Borcu varken yapı alıp satanın eline geçen: batarsa bu para da alacaklıya değil kasaya gider
  const yapiPara = (S, i, t) => { const b = S.is[0]; if (b && b.tip === 'ode' && b.kim === i) b.yapi = Math.max(0, (b.yapi || 0) + t); };
  function koy(S, poz) {
    const e = koyEngel(S, poz); if (e) return e;
    const m = S.m[poz], p = S.o[m.s]; p.para -= KARE[poz].ev; m.ev++; yapiPara(S, m.s, -KARE[poz].ev);
    yaz(S, `${p.ad}, ${KARE[poz].ad} arsasına ${m.ev === 5 ? 'otel' : m.ev + '. evi'} koydu.`); return null;
  }
  function sokEngel(S, poz) {
    const k = KARE[poz], m = S.m[poz];
    if (!m || !m.ev) return 'Satılacak yapı yok'; if (sirasiz(S, m.s)) return sirasiz(S, m.s);
    if (grupKare(k.grup).some(p => kimin(S, p) === m.s && S.m[p].ev > m.ev)) return 'Önce takımda daha çok yapı olan arsadan';
    if (m.ev === 5 && yapi(S).ev < 4) return 'Kasada 4 ev yok, takımı birlikte boşalt';
    return null;
  }
  function sok(S, poz) {
    const e = sokEngel(S, poz); if (e) return e;
    const m = S.m[poz], p = S.o[m.s], t = satis(S, poz); const otel = m.ev === 5; m.ev--; p.para += t; yapiPara(S, m.s, t);
    yaz(S, `${p.ad}, ${KARE[poz].ad} arsasından ${otel ? 'oteli' : 'bir evi'} ${tl(t)} karşılığı geri verdi.`); return null;
  }
  function bosalt(S, grup, i) {
    if (sirasiz(S, i)) return sirasiz(S, i);
    const G = grupKare(grup).filter(p => kimin(S, p) === i && S.m[p].ev); if (!G.length) return 'Satılacak yapı yok';
    let t = 0; for (const p of G) { t += S.m[p].ev * satis(S, p); S.m[p].ev = 0; }
    S.o[i].para += t; yapiPara(S, i, t); yaz(S, `${S.o[i].ad}, ${GRUP[grup].ad} takımındaki yapıları ${tl(t)} karşılığı kasaya verdi.`); return null;
  }
  // Tapunun ipotek ve takasını engelleyen yapı: takım kuralında bütün takıma, setsiz kuralda yalnız o arsaya bakılır
  const yapiVar = (S, poz) => kr(S).setsiz ? !!S.m[poz].ev : grupKare(KARE[poz].grup).some(p => S.m[p] && S.m[p].ev);
  function ipotekEngel(S, poz) {
    const m = S.m[poz]; if (!m) return 'Tapunun sahibi yok'; if (sirasiz(S, m.s)) return sirasiz(S, m.s);
    if (m.ip) { const b = kaldirBedel(S, poz), v = S.o[m.s].para; return v < b ? `${tl(b - v)} eksik` : null; }
    return yapiVar(S, poz) ? 'Önce takımdaki yapıları sat' : null;
  }
  function ipotek(S, poz) {
    const e = ipotekEngel(S, poz); if (e) return e;
    const m = S.m[poz], p = S.o[m.s];
    if (m.ip) { const b = kaldirBedel(S, poz); p.para -= b; m.ip = false; delete m.fz; yaz(S, `${p.ad}, ${KARE[poz].ad} ipoteğini ${tl(b)} ile kaldırdı.`); }
    else { p.para += ipotekDeger(poz); m.ip = true; yaz(S, `${p.ad}, ${KARE[poz].ad} tapusunu ${tl(ipotekDeger(poz))} karşılığı ipotek etti.`); }
    return null;
  }

  // ── Takas. t = {a, b, am:[kareler], bm:[kareler], ap, bp, ak, bk}
  const takasUygun = (S, poz) => !!S.m[poz] && !yapiVar(S, poz);
  function takasEngel(S, t) {
    const A = S.o[t.a], B = S.o[t.b]; if (S.asama !== 'zar' && S.asama !== 'hamle') return 'Şimdi takas olmaz';
    if (!A || !B || t.a === t.b || A.iflas || B.iflas) return 'Takas yapılacak kişiyi seç';
    if (t.a !== aktif(S)) return 'Takası sırası gelen yapar';
    if (!(t.am.length || t.bm.length || t.ap || t.bp || t.ak || t.bk)) return 'Takasa bir şey ekle';
    if (![t.ap, t.bp, t.ak, t.bk].every(x => Number.isInteger(x) && x >= 0)) return 'Tutarı düzelt';
    if (t.am.some(p => kimin(S, p) !== t.a || !takasUygun(S, p)) || t.bm.some(p => kimin(S, p) !== t.b || !takasUygun(S, p))) return 'Yapılı takımdan arsa verilemez';
    if (t.ak > A.kart.length || t.bk > B.kart.length) return 'Kart yok';
    if (A.para < t.ap) return `${nin(A.ad)} parası ${tl(A.para)}`;
    if (B.para < t.bp) return `${nin(B.ad)} parası ${tl(B.para)}`;
    const f = d => d.reduce((s, p) => s + (S.m[p].ip ? ipotekFaiz(p) : 0), 0);
    if (A.para - t.ap + t.bp < f(t.bm)) return `${A.ad} ipotek faizini karşılayamıyor`;
    if (B.para - t.bp + t.ap < f(t.am)) return `${B.ad} ipotek faizini karşılayamıyor`;
    return null;
  }
  function takas(S, t) {
    const e = takasEngel(S, t); if (e) return e;
    const A = S.o[t.a], B = S.o[t.b];
    A.para += t.bp - t.ap; B.para += t.ap - t.bp;
    for (const p of t.am) { S.m[p].s = t.b; if (S.m[p].ip) { B.para -= ipotekFaiz(p); S.m[p].fz = S.hamle; } }
    for (const p of t.bm) { S.m[p].s = t.a; if (S.m[p].ip) { A.para -= ipotekFaiz(p); S.m[p].fz = S.hamle; } }
    const ka = A.kart.splice(0, t.ak), kb = B.kart.splice(0, t.bk); B.kart.push(...ka); A.kart.push(...kb);
    const say = (m, p, k) => [...m.map(x => KARE[x].ad), p ? tl(p) : '', k ? 'kodesten çıkış kartı' : ''].filter(Boolean).join(', ') || 'hiçbir şey';
    yaz(S, `Takas. ${A.ad} verdi: ${say(t.am, t.ap, t.ak)}. ${B.ad} verdi: ${say(t.bm, t.bp, t.bk)}.`);
    return null;
  }

  // ── Sıra ve bitiş
  function siradaki(S) { let i = S.sira; do { i = (i + 1) % S.o.length; } while (S.o[i].iflas); return i; }
  function sonraki(S) {
    if (S.asama !== 'hamle' || S.is.length) return 'Önce bu hamleyi bitir';
    if (S.don) { S.don = false; S.asama = 'zar'; S.olay = []; return null; }
    let yeniTur = false;
    if (S.tekrar) S.tekrar = false;
    else { const y = siradaki(S); let i = S.sira; do { i = (i + 1) % S.o.length; if (i === S.ilkKisi) yeniTur = true; } while (i !== y); S.sira = y; S.cift = 0; if (yeniTur) S.tur = (S.tur || 1) + 1; }
    S.asama = 'zar'; S.olay = []; S.kodesZar = false;
    // Çarkıfelek: üç tur bitince, turu açan kişi zar atmadan önce
    if (yeniTur && kr(S).cark && (S.tur - 1) % 3 === 0) { S.asama = 'cark'; S.cark = { aday: kalan(S), n1: null, n2: null }; }
    return null;
  }
  // İlk çevirme kişiyi, ikincisi tutarı belirler; para kasa Tamam deyince verilir
  function carkCevir(S) {
    const C = S.cark; if (S.asama !== 'cark' || !C) return 'Şimdi çark yok';
    if (C.n1 === null) C.n1 = agirlikli(S, carkPay(S, C.aday)); else if (C.n2 === null) C.n2 = agirlikli(S, CARK.map(t => CARKP[t])); else return 'Önce kasa ödemeyi tamamlasın';
    return null;
  }
  function carkTamam(S) {
    const C = S.cark; if (S.asama !== 'cark' || !C || C.n2 === null) return 'Çark daha bitmedi';
    const p = S.o[C.aday[C.n1]], t = CARK[C.n2]; p.para += t; S.log.push(`Çarkıfelek: ${p.ad} ${t ? tl(t) + ' kazandı' : 'boş çıktı'}.`);
    S.cark = null; S.asama = 'zar'; return null;
  }
  // Oyunu bitirme: kalanlar sırayla zar atar, en yüksek atan kazanır
  function finalAc(S) {
    if (S.asama === 'final' || S.asama === 'bitti') return 'Oyun zaten bitiyor';
    S.final = { aday: kalan(S), i: 0, sonuc: {}, tur: {}, esit: false, kazanan: null };
    S.asama = 'final'; S.cark = null; S.is = []; S.zar = null; S.tekrar = S.don = S.kodesZar = false; S.log.push('Oyun bitiriliyor, kazananı zar belirleyecek.'); return null;
  }
  function bitir(S) {
    const F = S.asama === 'final' ? S.final : null, K = kalan(S);
    if (F ? F.kazanan === null : K.length > 1) return 'Önce kazananı belirleyen zarlar atılacak';
    const w = F ? F.kazanan : K[0], z = i => F ? F.tur[i] : 0;
    const s = K.map(i => ({ i, servet: servet(S, i), zar: z(i) })).sort((x, y) => (y.i === w) - (x.i === w) || y.zar - x.zar || y.servet - x.servet);
    S.asama = 'bitti'; S.bitis = Date.now();
    S.sonuc = s.concat(S.cikan.slice().reverse().map(i => ({ i, servet: 0 })));
    return null;
  }

  g.MOTOR = { KURAL0, kr, CARK, havuz, satis, carkPay, CARKP, carkCevir, carkTamam, tl, ye, nin, den, kasaTamam, yeni, zarAt, baslat, kartUygula, guncelle, kamuZar, al, almadi, artirma, ode, iflas, enCok, cikisPlan, ayril, ayrilEngel, finalAc, kefalet, cikisKarti, kodesZar, koyEngel, koy, sokEngel, sok, bosalt,
    ipotekEngel, ipotek, ipotekDeger, ipotekBedel, kaldirBedel, ipotekFaiz, takasUygun, takasEngel, takas, sonraki, siradaki, bitir,
    kimin, grupKare, tamSet, mulkler, yapi, kalan, aktif, borc, kira, servet };
})(typeof globalThis !== 'undefined' ? globalThis : window);
