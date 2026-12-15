// Yemek sayfası → Claude zamanlanmış görevi (claude.ai aboneliğinden çalışır, API anahtarı gerekmez).
// · durum   : bağlantı kurulu mu
// · anahtar : claude.ai'den alınan Fire URL ve token'ı saklar (saglik_gizli; tarayıcıya geri dönmez)
// · gonder  : yemek_istek satırını Claude'a iletir. Sonucu Claude veritabanına yazar, ERP oradan okur.
// Yalnız sağlık sahibinin oturumu kullanabilir.
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const URL_KURAL = /^https:\/\/api\.anthropic\.com\/v1\/claude_code\/[a-z_]+\/trig_[A-Za-z0-9]+\/fire$/;
const yanit = (veri: unknown, kod = 200) =>
  new Response(JSON.stringify(veri), { status: kod, headers: { ...CORS, "Content-Type": "application/json" } });

function db(yol: string, opts: RequestInit = {}) {
  return fetch(`${SB}/rest/v1/${yol}`, {
    ...opts,
    headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json", ...(opts.headers || {}) },
  });
}
async function dbJ(yol: string) { const r = await db(yol); return r.ok ? await r.json() : []; }

async function sahipMi(req: Request): Promise<string | null> {
  const a = req.headers.get("authorization") || "";
  if (!a.startsWith("Bearer ")) return null;
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SR, Authorization: a } });
  if (!r.ok) return null;
  const u = await r.json();
  const s = await dbJ("erp_ayarlar?anahtar=eq.saglik&select=deger");
  const sahip = Array.isArray(s) && s[0]?.deger?.sahip;
  return u?.id && sahip && String(u.id) === String(sahip) ? u.id : null;
}
async function gizli() {
  const L = await dbJ("saglik_gizli?anahtar=in.(yemek_gorev_url,yemek_gorev_token)&select=anahtar,deger");
  const m: Record<string, string> = {};
  (Array.isArray(L) ? L : []).forEach((x: { anahtar: string; deger: string }) => (m[x.anahtar] = x.deger));
  return { url: m.yemek_gorev_url || "", token: m.yemek_gorev_token || "" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return yanit({ hata: "yontem" }, 405);
  try {
    const uid = await sahipMi(req);
    if (!uid) return yanit({ hata: "yetki", mesaj: "Bu işlem yalnız sahibinin hesabında yapılır." }, 403);
    const b = await req.json().catch(() => ({}));

    if (b.islem === "durum") { const g = await gizli(); return yanit({ bagli: !!(g.url && g.token) }); }

    if (b.islem === "anahtar") {
      const url = String(b.url || "").trim(), token = String(b.token || "").trim();
      if (!URL_KURAL.test(url)) return yanit({ hata: "url", mesaj: "Adres api.anthropic.com ile başlayıp /fire ile bitmeli." }, 400);
      if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(token)) return yanit({ hata: "token", mesaj: "Anahtar sk-ant- ile başlamalı." }, 400);
      const z = new Date().toISOString();
      const r = await db("saglik_gizli?on_conflict=anahtar", {
        method: "POST", headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify([{ anahtar: "yemek_gorev_url", deger: url, guncellendi: z }, { anahtar: "yemek_gorev_token", deger: token, guncellendi: z }]),
      });
      return r.ok ? yanit({ bagli: true }) : yanit({ hata: "kayit", mesaj: "Kaydedilemedi." }, 500);
    }

    if (b.islem === "gonder") {
      const id = Number(b.istek_id);
      if (!Number.isInteger(id) || id <= 0) return yanit({ hata: "istek" }, 400);
      const L = await dbJ(`yemek_istek?id=eq.${id}&kullanici_id=eq.${uid}&select=id,tur,durum`);
      const q = Array.isArray(L) && L[0];
      if (!q) return yanit({ hata: "istek", mesaj: "İstek bulunamadı." }, 404);
      if (q.durum !== "bekliyor") return yanit({ hata: "durum", mesaj: "Bu istek zaten gönderilmiş." }, 409);
      const g = await gizli();
      if (!g.url || !g.token) return yanit({ hata: "bagli_degil", mesaj: "Claude bağlantısı kurulmamış." }, 409);
      // çift dokunuşta iki oturum açılmasın: yalnız "bekliyor" iken sahiplen
      const k = await db(`yemek_istek?id=eq.${id}&durum=eq.bekliyor`, {
        method: "PATCH", headers: { Prefer: "return=representation" },
        body: JSON.stringify({ durum: "gonderildi", gonderildi: new Date().toISOString() }),
      });
      const kj = k.ok ? await k.json() : [];
      if (!kj.length) return yanit({ hata: "durum", mesaj: "Bu istek zaten gönderilmiş." }, 409);
      const geri = () => db(`yemek_istek?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ durum: "bekliyor", gonderildi: null }) });
      let r: Response;
      try {
        r = await fetch(g.url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${g.token}`, "Content-Type": "application/json",
            "anthropic-version": "2023-06-01", "anthropic-beta": "experimental-cc-routine-2026-04-01",
          },
          body: JSON.stringify({ text: `istek_id=${id}` }),
        });
      } catch (_) { await geri(); return yanit({ hata: "ag", mesaj: "Claude'a ulaşılamadı." }, 502); }
      if (!r.ok) {
        await geri(); await r.body?.cancel();
        const m = r.status === 401 ? "Anahtar geçersiz. claude.ai'den yenisini alıp ayarlara yapıştır."
          : r.status === 429 ? "Claude kullanım sınırı dolu. Biraz sonra tekrar dene." : `Claude isteği kabul etmedi (HTTP ${r.status}).`;
        return yanit({ hata: "claude", mesaj: m }, 502);
      }
      const j = await r.json().catch(() => ({}));
      return yanit({ tamam: true, oturum: j.claude_code_session_url || null });
    }
    return yanit({ hata: "islem" }, 400);
  } catch (e) {
    console.error("yemek-gonder", e);
    return yanit({ hata: "sunucu", mesaj: "Beklenmeyen hata." }, 500);
  }
});
