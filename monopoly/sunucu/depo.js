// Masanın Supabase deposu: tablolar PostgREST ile, yayın Realtime'ın sunucu ucuyla. Anahtar yalnız uç fonksiyonda bulunur.
(function (g) {
  'use strict';
  g.DEPO = (adres, anahtar, al = fetch) => {
    const bas = { apikey: anahtar, 'Content-Type': 'application/json' }; if (anahtar.startsWith('eyJ')) bas.Authorization = 'Bearer ' + anahtar;
    async function r(yol, o = {}) { const c = await al(`${adres}/rest/v1/${yol}`, { method: o.m || 'GET', headers: { ...bas, ...(o.p ? { Prefer: o.p } : {}) }, body: o.b === undefined ? undefined : JSON.stringify(o.b) }); if (!c.ok) { const t = await c.text(); if (o.cak && c.status === 409) return null; throw new Error(`depo ${c.status} ${t.slice(0, 200)}`); } const t = await c.text(); return t ? JSON.parse(t) : null; }
    const e = encodeURIComponent, uid = i => /^[0-9a-f-]{36}$/.test(i);
    const tam = L => { const x = L && L[0]; if (!x) return null; x.gor = Object.fromEntries((x.oyun_gor || []).map(y => [y.sira, y.son])); delete x.oyun_gor; return x; }, SEC = 'select=id,kod,izle,konu,v,durum,kisi,veri,oyun_gor(sira,son)';
    const depo = {
      ayarOku: async () => (await r('oyun_sifre?id=eq.1&select=sifre,tuz,kurulum,cihaz'))[0] || null,
      ayarYaz: x => r('oyun_sifre?id=eq.1', { m: 'PATCH', b: x, p: 'return=minimal' }),
      ekle: async x => { const { gor, ...y } = x; return await r('oyun_masa', { m: 'POST', b: y, p: 'return=representation', cak: 1 }) !== null; },
      kodla: async k => tam(await r(`oyun_masa?kod=eq.${e(k)}&${SEC}`)), idyle: async i => uid(i) ? tam(await r(`oyun_masa?id=eq.${i}&${SEC}`)) : null, izle: async i => tam(await r(`oyun_masa?izle=eq.${e(i)}&${SEC}`)),
      donusle: async k => tam(await r(`oyun_masa?veri->donus->>kod=eq.${e(k)}&${SEC}`)), kisa: async i => uid(i) ? tam(await r(`oyun_masa?id=eq.${i}&select=id,v,konu,durum,kisi,oyun_gor(sira,son)`)) : null,
      yaz: async (i, v, y) => { const L = await r(`oyun_masa?id=eq.${i}&v=eq.${v}&select=id`, { m: 'PATCH', b: { ...y, guncel: new Date().toISOString() }, p: 'return=representation' }); return !!(L && L.length); },
      sil: i => r(`oyun_masa?id=eq.${i}`, { m: 'DELETE', p: 'return=minimal' }),
      temizle: async an => { await r(`oyun_masa?guncel=lt.${new Date(an).toISOString()}`, { m: 'DELETE', p: 'return=minimal' }); await r(`oyun_deneme?an=lt.${Date.now() - 86400000}`, { m: 'DELETE', p: 'return=minimal' }); },
      liste: async () => (await r('oyun_masa?select=id,durum,kisi,guncel,harita:veri->ayar->>harita,tur:veri->S->tur,oyun:veri->>oyun&order=guncel.desc&limit=30')).map(x => ({ ...x, guncel: Date.parse(x.guncel) })),
      gor: (i, s, t) => r('oyun_gor?on_conflict=masa,sira', { m: 'POST', b: { masa: i, sira: s, son: t }, p: 'resolution=merge-duplicates,return=minimal' }),
      gorKur: async (i, y) => { await r(`oyun_gor?masa=eq.${i}`, { m: 'DELETE', p: 'return=minimal' }); const L = Object.entries(y).map(([s, t]) => ({ masa: i, sira: +s, son: t })); if (L.length) await r('oyun_gor', { m: 'POST', b: L, p: 'return=minimal' }); },
      sohEkle: (i, x) => r('oyun_sohbet', { m: 'POST', b: { masa: i, veri: x }, p: 'return=minimal' }), sohOku: async i => (await r(`oyun_sohbet?masa=eq.${i}&select=veri&order=id.desc&limit=60`)).map(x => x.veri).reverse(),
      deneme: async (k, s) => (await r(`oyun_deneme?anahtar=eq.${e(k)}&an=gt.${s}&select=id&limit=300`)).length, denemeYaz: (L, t) => r('oyun_deneme', { m: 'POST', b: L.map(k => ({ anahtar: k, an: t })), p: 'return=minimal' })
    };
    // Yayın gitmezse oyun durmaz: telefonlar kalp atışında kaçırdıkları sürümü öğrenir
    const yay = async (konu, olay, veri) => { try { const c = await al(`${adres}/realtime/v1/api/broadcast`, { method: 'POST', headers: bas, body: JSON.stringify({ messages: [{ topic: 'masa-' + konu, event: olay, payload: veri, private: false }] }) }); if (!c.ok) console.warn('yayin', c.status); } catch (x) { console.warn('yayin', x); } };
    return { depo, yay };
  };
})(globalThis);
