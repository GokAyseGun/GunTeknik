// Biten oyunların kaydı. Önce telefona yazılır; ERP girişi varsa Supabase'e gider, yoksa sırada bekler.
(function (g) {
  'use strict';
  const URL_ = 'https://zfflnrerdevnflchscqe.supabase.co';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpmZmxucmVyZGV2bmZsY2hzY3FlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA4MzQ3MjUsImV4cCI6MjA5NjQxMDcyNX0.uby8MidaKpnsceel5E_zTJm3LTYwoMrbKUryr5ZszcI';
  const oku = (k, y) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : y; } catch (e) { return y; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const bitis = t => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000; } catch (e) { return 0; } };

  async function auth(tur, govde) {
    const r = await fetch(`${URL_}/auth/v1/token?grant_type=${tur}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
    const d = await r.json().catch(() => ({}));
    if (d.access_token) { yaz('mono_oturum', { a: d.access_token, r: d.refresh_token }); return d.access_token; }
    if (r.status >= 500) throw new Error('sunucu');
    return null;
  }
  // ERP bu tarayıcıda açıksa onun geçerli jetonunu kullanır ama yenilemez: ERP'nin oturumunu bozmasın.
  async function jeton() {
    let t = null; try { t = localStorage.getItem('sb_token'); } catch (e) {}
    if (t && bitis(t) > Date.now() + 60000) return t;
    const o = oku('mono_oturum', null); if (!o) return null;
    if (bitis(o.a) > Date.now() + 60000) return o.a;
    const y = await auth('refresh_token', { refresh_token: o.r });
    if (!y) try { localStorage.removeItem('mono_oturum'); } catch (e) {}
    return y;
  }
  const bas = (t, ek) => ({ headers: { apikey: KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(ek || {}) } });

  function ekle(k) { const L = oku('mono_gecmis', []); if (!L.some(x => x.id === k.id)) { L.unshift(k); yaz('mono_gecmis', L.slice(0, 200)); } }
  let suren = null;
  function gonder() { return suren || (suren = gonder_().finally(() => { suren = null; })); }
  async function gonder_() {
    const bekleyen = oku('mono_gecmis', []).filter(k => !k.gitti);
    if (!bekleyen.length) return 'tamam';
    try {
      const t = await jeton(); if (!t) return 'giris';
      const r = await fetch(`${URL_}/rest/v1/monopoly_oyunlar?on_conflict=id`, { method: 'POST', ...bas(t, { Prefer: 'resolution=ignore-duplicates,return=minimal' }), body: JSON.stringify(bekleyen.map(({ gitti, ...k }) => k)) });
      if (r.ok) { const id = new Set(bekleyen.map(k => k.id)); yaz('mono_gecmis', oku('mono_gecmis', []).map(k => id.has(k.id) ? { ...k, gitti: true } : k)); return 'tamam'; }
      return r.status === 401 ? 'giris' : r.status === 403 ? 'yetki' : 'hata';
    } catch (e) { return 'ag'; }
  }
  async function liste() {
    const yerel = oku('mono_gecmis', []); let durum = await gonder(), uzak = [];
    try {
      const t = await jeton(); if (!t) durum = 'giris';
      else {
        const r = await fetch(`${URL_}/rest/v1/monopoly_oyunlar?select=id,basladi,bitti,hamle,kazanan,oyuncular&order=bitti.desc&limit=200`, bas(t));
        if (r.ok) uzak = await r.json(); else durum = r.status === 401 ? 'giris' : 'hata';
      }
    } catch (e) { durum = 'ag'; }
    const m = new Map(); yerel.concat(uzak).forEach(k => m.has(k.id) || m.set(k.id, k));
    return { durum, L: [...m.values()].sort((x, y) => new Date(y.bitti) - new Date(x.bitti)) };
  }
  g.KAYIT = { oku, yaz, ekle, gonder, liste, giris: (email, password) => auth('password', { email, password }) };
})(typeof globalThis !== 'undefined' ? globalThis : window);
