// Yavaş oyunun onay penceresi: kim, kime, ne kadar, neden. Aynı bilgi telefonda ve TV'de gösterilir.
(function (g) {
  'use strict';
  // o: sunucudan gelen onay (D.on). Dönen: b başlık, a açıklama, kimden, kime, tutar, para [önce, sonra], bek bekleme yazısı, dg düğme yazısı
  function bilgi(D, GS, V, M) {
    const o = D.on, tl = M.tl, ad = i => D.kisi[i].ad.replace('Bilgisayar ', ''), bek = D.k ? D.k.kim : o.kim, x = bek[0] !== undefined ? bek[0] : o.kim[0], yer = p => V.KARE[p].ad, r = { n: o.n, dg: () => 'Devam', bek: `${ad(x)} devam edince sürecek`, kisa: 'devam edecek' };
    if (o.n === 'ode') {
      const p = o.kim[0], t = o.tutar, tek = o.kalem.length === 1 ? o.kalem[0].kime : 'herkes', k = o.poz !== undefined ? V.KARE[o.poz] : null, m = k && GS.m[o.poz]; let a = o.neden === 'Kira' ? '' : k ? `${ad(p)}, ${k.ad} karesine geldi.` : '';
      if (o.neden === 'Kira' && m) { const n = k.tip === 'arsa' ? m.ev === 5 ? 'Otel var' : m.ev ? `${m.ev} ev var` : M.tamSet(GS, m.s, k.grup) ? 'Takım tamam' : 'Boş arsa' : k.tip === 'ist' ? `${M.nin(ad(m.s))} ${M.grupKare('ist').filter(q => GS.m[q] && GS.m[q].s === m.s).length} yeri var` : o.zar ? `Zar ${o.zar[0]} ve ${o.zar[1]}, toplamın ${o.kat} katı` : '', h = M.haberKat(GS, o.poz); a = `${ad(p)}, ${k.ad} karesine geldi. ${n}, kira ${tl(t)}.${h === 2 ? ' Haber yüzünden iki kat.' : h < 1 ? ' Haber yüzünden yarı yarıya.' : ''}`; }
      if (tek === 'herkes') a = `${ad(p)} her oyuncuya ${tl(o.kalem[0].tutar)} veriyor.`;
      return { ...r, b: o.neden, a, kimden: p, kime: tek === 'banka' ? 'kasa' : tek, tutar: t, para: [GS.o[p].para, GS.o[p].para - t], dg: () => `${tl(t)} öde`, bek: `${M.nin(ad(p))} ödemesi bekleniyor`, kisa: 'ödeme yapacak' };
    }
    if (o.n === 'kasa') { const p = o.kim[0]; return { ...r, b: o.tur === 'maas' ? 'Başlangıç maaşı' : o.tur === 'otopark' ? 'Otoparkta biriken para' : 'Çift 1 ikramiyesi', a: o.tur === 'maas' ? `${ad(p)} Başlangıç’tan geçti.${o.yar ? ' Sosyal yardımla iki katını alıyor.' : o.zam ? ' Maaşlar zamlı.' : ''}` : o.tur === 'otopark' ? `${ad(p)} Ücretsiz Otopark’a geldi.` : `${ad(p)} iki tane 1 attı.`, kimden: 'kasa', kime: p, tutar: o.tutar, para: [GS.o[p].para, GS.o[p].para + o.tutar], dg: () => `${tl(o.tutar)} al`, bek: `${ad(p)} parasını alınca sürecek`, kisa: 'parasını alacak' }; }
    if (o.n === 'kart') return { ...r, b: o.deste === 'sans' ? 'Şans' : 'Kamu Fonu', a: V.KART[o.deste][o.no].y, deste: o.deste, tutar: o.ode, dg: () => o.ode ? `${tl(o.ode)} öde` : o.al ? `${tl(o.al)} al` : 'Tamam', bek: o.ode ? `${M.nin(ad(x))} ödemesi bekleniyor` : `${ad(x)} onaylayınca sürecek`, kisa: o.ode ? 'ödeme yapacak' : 'kartını okuyor' };
    if (o.n === 'pay') { const L = o.kim.map(i => ({ i, t: o.pay[i], ok: o.ok.includes(i) })), dogum = o.ne === 'dogum', b = { dogum: 'Doğum günü', emlak: 'Emlak vergisi', bayram: 'Bayram harçlığı' }[o.ne]; return { ...r, b, a: dogum ? `Herkes ${M.ye(ad(o.alan))} ${tl(o.pay[o.kim[0]])} veriyor.` : o.ne === 'emlak' ? 'Herkes elindeki her tapu için ₺10 ödüyor.' : `${ad(o.kim[0])} herkese ₺50 veriyor.`, liste: L, dg: i => `${tl(o.pay[i])} öde`, bek: bek.length === 1 ? `${M.nin(ad(x))} ödemesi bekleniyor` : `${bek.length} ödeme bekleniyor`, kisa: 'ödeme yapacak' }; }
    if (o.n === 'haber') { const H = GS.haber, bt = H.biten && H.biten.length, L = bt ? H.biten : H.ak, h = L[L.length - 1], d = V.HABER[h.k], yz = t => t.replace('{yer}', h.grup ? M.grupKare(h.grup).map(yer).join(', ') : h.poz !== undefined ? yer(h.poz) : '').replace('{kim}', h.kim !== undefined ? ad(h.kim) : ''); return { ...r, b: yz(bt ? d.bb : d.b), a: yz(bt ? d.bm : d.m), haber: [h, bt ? 1 : 0], kisa: 'haberi okuyor' }; }
    if (o.n === 'cark') return { ...r, b: o.tutar ? `${ad(o.alan)} çarktan ${tl(o.tutar)} kazandı` : `${ad(o.alan)} için çark boş çıktı`, a: '', kimden: o.tutar ? 'kasa' : undefined, kime: o.tutar ? o.alan : undefined, tutar: o.tutar, para: o.tutar ? [GS.o[o.alan].para, GS.o[o.alan].para + o.tutar] : null };
    if (o.n === 'ez') return { ...r, b: 'Dinozor geliyor', a: `${yer(o.poz)} arsasındaki bir ev yıkılacak.` };
    if (o.n === 'zarf') return { ...r, b: o.son.kim === null ? `${yer(o.poz)} satılmadı` : `${yer(o.poz)}, ${M.nin(ad(o.son.kim))} oldu`, a: o.son.kim === null ? 'Kimse istemedi, tapu kasada kaldı.' : '', kimden: o.son.kim === null ? undefined : o.son.kim, kime: o.son.kim === null ? undefined : 'kasa', tutar: o.son.kim === null ? 0 : o.son.tutar };
    const l = o.bil || {};
    if (l.t === 'artSon') return { ...r, b: l.kim === null ? `${yer(l.poz)} satılmadı` : `${yer(l.poz)}, ${M.nin(ad(l.kim))} oldu`, a: l.kim === null ? 'Kimse teklif vermedi.' : `Artırmayı ${tl(l.tutar)} ile kazandı.`, tek: l.kim };
    if (l.t === 'takas') { const t = l.tk, y = (m, p, k) => m.map(yer).concat(p ? [tl(p)] : [], k ? [`${k} çıkış kartı`] : []).join(', ') || 'hiçbir şey'; return { ...r, b: 'Takas oldu', a: `${ad(t.a)} verdi: ${y(t.am, t.ap, t.ak)}.\n${ad(t.b)} verdi: ${y(t.bm, t.bp, t.bk)}.` }; }
    if (l.t === 'iflas') return { ...r, b: `${ad(l.kim)} ${l.ayrildi ? 'oyundan ayrıldı' : 'iflas etti'}`, a: (GS.olay || []).slice(-2).join(' '), tek: l.kim };
    if (l.t === 'kodes') return { ...r, b: `${ad(l.kim)} kodese girdi`, a: M.oz(GS, l.kim).af ? 'Kedi olduğu için sırası gelince bedava çıkar.' : M.haberVar(GS, 'af') ? 'Af sürüyor, sırası gelince bedava çıkar.' : 'Sıra gelince çift atarak, kart kullanarak ya da ₺50 ödeyerek çıkar.', tek: l.kim, dg: () => 'Tamam' };
    return { ...r, b: 'Devam', a: '' };
  }
  g.ONAY = { bilgi };
})(typeof globalThis !== 'undefined' ? globalThis : window);
