// Supabase uç fonksiyonu "masa": Online oyunun tek yetkilisi. Oyun kodu depodan, belirli bir sürüme sabitlenmiş olarak alınır.
// Dağıtırken SURUM yerine yayınlanan commit yazılır. Tablolara yalnız bu fonksiyon erişir (service_role).
import 'https://cdn.jsdelivr.net/gh/GokAyseGun/GunTeknik@SURUM/monopoly/veri.js';
import 'https://cdn.jsdelivr.net/gh/GokAyseGun/GunTeknik@SURUM/monopoly/motor.js';
import 'https://cdn.jsdelivr.net/gh/GokAyseGun/GunTeknik@SURUM/monopoly/mugla.js';
import 'https://cdn.jsdelivr.net/gh/GokAyseGun/GunTeknik@SURUM/monopoly/sunucu/tombala.js';
import 'https://cdn.jsdelivr.net/gh/GokAyseGun/GunTeknik@SURUM/monopoly/sunucu/masa.js';
import 'https://cdn.jsdelivr.net/gh/GokAyseGun/GunTeknik@SURUM/monopoly/sunucu/depo.js';

const g = globalThis as any;
const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANAHTAR = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0] as string;
const { depo, yay } = g.DEPO(URL_, ANAHTAR);
const isle = g.MASA.kur(depo, yay);
const BAS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '86400', 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
Deno.serve(async (q: Request) => {
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: BAS });
  if (q.method !== 'POST') return new Response('{"ok":0}', { status: 405, headers: BAS });
  let b; try { const t = await q.text(); if (t.length > 20000) throw 0; b = JSON.parse(t); } catch { return new Response('{"ok":0,"hata":"Bozuk istek"}', { status: 400, headers: BAS }); }
  const ip = q.headers.get('cf-connecting-ip') || (q.headers.get('x-forwarded-for') || '').split(',')[0].trim() || '?';
  return new Response(JSON.stringify(await isle(b, ip)), { headers: BAS });
});
