package com.gunteknik.erp;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Müşteri kartının bildirim metni. Android bildirimi ~10-12 satırda kesildiği için en önemli bilgi üstte. */
final class KartMetni {

    static final int CALIYOR = 0, BITTI = 1, CEVAPSIZ = 2;
    static final int GARANTI_GUN = 15;   // işçilik garantisi

    String baslik = "", kisa = "", uzun = "";

    private KartMetni() {}

    static KartMetni kisi(JSONObject k, String rehberAd, boolean gelen, int durum, String sonGorusme, LocalDate bugun) {
        KartMetni m = new KartMetni();
        String ad = k != null && !k.optString("ad").isEmpty() ? k.optString("ad") : rehberAd == null ? "" : rehberAd;
        int isSay = k == null ? 0 : k.optInt("iss", 0);
        m.baslik = durum == BITTI ? "✅ Görüşme bitti · " + ad
            : durum == CEVAPSIZ ? "📵 Cevapsız · " + ad
            : (gelen ? "📞 " : "📲 ") + ad + (isSay > 0 ? " · " + isSay + " iş" : "");
        List<String> L = new ArrayList<>();
        if (k == null) {
            m.kisa = "ERP rehberinde bulunamadı";
            L.add("ERP rehberinde bu kişi bulunamadı. Numarası değişmiş olabilir.");
            if (sonGorusme != null) L.add("🕓 Son görüşme: " + sonGorusme);
            m.uzun = birlestir(L);
            return m;
        }
        if (durum == BITTI) L.add("✍️ Ne konuştunuz? \"Not ekle\"ye dokunup yazabilirsin.");
        if (!k.optString("adres").isEmpty()) L.add("📍 " + kes(k.optString("adres"), 95));
        if (k.optDouble("alacak", 0) > 0.5) L.add("💰 Açık alacak: " + para(k.optDouble("alacak")));
        JSONArray rd = k.optJSONArray("rd");
        if (rd != null && rd.length() > 0) {
            JSONObject r = rd.optJSONObject(0);
            L.add("📅 Randevu: " + gunKisa(r.optString("t"), bugun) + (r.optString("s").isEmpty() ? "" : " " + r.optString("s")) + " · " + kes(r.optString("b"), 45));
        }
        JSONArray tk = k.optJSONArray("teklif");
        if (tk != null && tk.length() > 0) L.add("📄 Bekleyen teklif: " + para(tk.optJSONObject(0).optDouble("u", 0)) + " (" + tarih(tk.optJSONObject(0).optString("t")) + ")");
        JSONArray pr = k.optJSONArray("proje");
        if (pr != null && pr.length() > 0) L.add("🏗 Devam eden iş: " + kes(pr.optString(0), 60));
        int g = garanti(k, bugun);
        if (g >= 0) L.add("🛡 İşçilik garantisi: " + (g == 0 ? "bugün son gün" : g + " gün kaldı"));
        String not = notOzet(k.optString("not"));
        if (!not.isEmpty()) L.add("📝 " + not);
        JSONArray is = k.optJSONArray("is");
        JSONArray al = k.optJSONArray("al");
        if (is != null && is.length() > 0) {
            int n = Math.min(is.length(), 4);
            for (int i = 0; i < n; i++) {
                JSONObject x = is.optJSONObject(i);
                L.add("• " + isSatir(x, 62));
                if (!x.optString("n").isEmpty()) L.add("   ↳ " + kes(tekSatir(x.optString("n")), 100));
            }
            if (isSay > n) L.add("+" + (isSay - n) + " iş daha · toplam " + para(k.optDouble("ist", 0)));
            m.kisa = isSatir(is.optJSONObject(0), 60);
        } else if (al != null && al.length() > 0) {
            L.add("🧾 Son alımlar");
            for (int i = 0; i < Math.min(al.length(), 4); i++) {
                JSONObject x = al.optJSONObject(i);
                L.add("• " + isSatir(x, 50) + (x.optString("n").isEmpty() ? "" : " · " + kes(tekSatir(x.optString("n")), 50)));
            }
            m.kisa = "Son alım: " + isSatir(al.optJSONObject(0), 50);
        } else {
            L.add("Yapılan işlem bulunamadı");
            m.kisa = "Yapılan işlem bulunamadı";
        }
        if (sonGorusme != null) L.add("🕓 Son görüşme: " + sonGorusme);
        if (durum == BITTI) m.kisa = "Ne konuştunuz? Not eklemek için dokun";
        m.uzun = birlestir(L);
        return m;
    }

    /** Rehberde olmayan ama daha önce aramış numara */
    static KartMetni kayitsiz(String numara, JSONObject a, int oncekiSay, String sonGorusme, int durum) {
        KartMetni m = new KartMetni();
        m.baslik = (durum == CEVAPSIZ ? "📵 Cevapsız · " : durum == BITTI ? "✅ Görüşme bitti · " : "📞 ") + numara + " · daha önce aradı";
        List<String> L = new ArrayList<>();
        L.add("Rehberde kayıtlı değil" + (oncekiSay > 0 ? " · daha önce " + oncekiSay + " görüşme" : ""));
        if (sonGorusme != null) L.add("🕓 Son görüşme: " + sonGorusme);
        if (a != null) {
            List<String> B = new ArrayList<>();
            if (!a.optString("k").isEmpty()) B.add(a.optString("k"));
            if (!a.optString("s").isEmpty()) B.add(a.optString("s"));
            if (!a.optString("o").isEmpty()) B.add(sonucAd(a.optString("o")));
            if (!B.isEmpty()) L.add("📋 " + String.join(" · ", B));
            if (!a.optString("n").isEmpty()) L.add("📝 " + kes(tekSatir(a.optString("n")), 220));
        }
        m.kisa = L.size() > 1 ? L.get(1) : L.get(0);
        m.uzun = birlestir(L);
        return m;
    }

    static String sonucAd(String s) {
        switch (s) {
            case "potansiyel": return "potansiyel müşteri";
            case "is_alindi": return "iş alındı";
            case "yanlis": return "yanlış arama";
            case "olusmadi": return "iş oluşmadı";
            default: return s;
        }
    }

    /** Son işin işçilik garantisinden kalan gün; bitmişse ya da iş yoksa -1 */
    static int garanti(JSONObject k, LocalDate bugun) {
        JSONArray is = k.optJSONArray("is");
        if (is == null || is.length() == 0) return -1;
        try {
            long kalan = ChronoUnit.DAYS.between(bugun, LocalDate.parse(is.optJSONObject(0).optString("t").substring(0, 10)).plusDays(GARANTI_GUN));
            return kalan >= 0 && kalan <= GARANTI_GUN ? (int) kalan : -1;
        } catch (Exception e) {
            return -1;
        }
    }

    static String isSatir(JSONObject x, int uzunluk) {
        String a = x.optString("a").isEmpty() ? "İş" : x.optString("a");
        return tarih(x.optString("t")) + " " + kes(a, uzunluk) + " · " + para(x.optDouble("u", 0)) + (x.optBoolean("b") ? " (ödenmedi)" : "");
    }

    /** Not kısa ise tamamı; uzunsa ilk satır + en son görüşme notu */
    static String notOzet(String not) {
        if (not == null) return "";
        String t = not.trim();
        if (t.isEmpty()) return "";
        if (t.length() <= 150) return tekSatir(t);
        String[] s = t.split("\\n+");
        String son = s[s.length - 1].trim();
        if (s.length > 1 && son.startsWith("☎")) {
            String ilk = s[0].trim();
            return (ilk.startsWith("☎") ? "" : kes(ilk, 80) + " / ") + kes(son, 110);
        }
        return kes(tekSatir(t), 180);
    }

    static String tekSatir(String s) { return s == null ? "" : s.replaceAll("\\s*\\n+\\s*", " / ").trim(); }

    static String kes(String s, int n) {
        String t = s == null ? "" : s.trim();
        return t.length() <= n ? t : t.substring(0, n - 1).trim() + "…";
    }

    static String para(double v) {
        DecimalFormatSymbols s = new DecimalFormatSymbols(Locale.ROOT);
        s.setGroupingSeparator('.');
        return new DecimalFormat("#,##0", s).format(v) + " ₺";
    }

    static String tarih(String iso) {
        return iso != null && iso.length() >= 10 ? iso.substring(8, 10) + "." + iso.substring(5, 7) + "." + iso.substring(2, 4) : "";
    }

    static String gunKisa(String iso, LocalDate bugun) {
        try {
            long f = ChronoUnit.DAYS.between(bugun, LocalDate.parse(iso.substring(0, 10)));
            if (f == 0) return "bugün";
            if (f == 1) return "yarın";
        } catch (Exception ignored) {}
        return iso != null && iso.length() >= 10 ? iso.substring(8, 10) + "." + iso.substring(5, 7) : "";
    }

    private static String birlestir(List<String> L) { return String.join("\n", L); }
}
