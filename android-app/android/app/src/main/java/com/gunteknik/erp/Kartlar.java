package com.gunteknik.erp;

import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.provider.ContactsContract;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Müşteri kartlarının telefondaki kopyası (rehber_kartlari). Arama geldiğinde internet beklemeden gösterilir.
 * Yalnız arama denetimi açık telefonda (ERP sahibi) tutulur; kapatılınca silinir.
 */
final class Kartlar {

    private static final long ARA = 3 * 60_000L;
    private static JSONObject bellek;

    private Kartlar() {}

    private static File dosya(Context c) { return new File(c.getFilesDir(), "musteri_kartlari.json"); }

    static synchronized void sil(Context c) {
        bellek = null;
        try { dosya(c).delete(); } catch (Exception ignored) {}
    }

    /** Hepsini sunucudan tazele (zorla değilse en çok 3 dakikada bir). */
    static boolean yenile(Context ctx, boolean zorla) {
        Context c = ctx.getApplicationContext();
        String t = Ayar.cihaz(c);
        if (t == null) return false;
        if (!Ayar.aramaAcik(c)) { if (Ayar.aramaKapali(c)) sil(c); return false; }
        File f = dosya(c);
        if (!zorla && f.exists() && System.currentTimeMillis() - f.lastModified() < ARA) return false;
        try {
            String r = Sunucu.rpc("rehber_kartlari", new JSONObject().put("p_token", t));
            JSONObject o = new JSONObject(r);
            if (o.optJSONArray("kisiler") == null) return false;
            yaz(c, o);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Tek kişiyi tazele; değişen kart döner (ulaşılamazsa null). */
    static JSONObject tek(Context c, int id) {
        String t = Ayar.cihaz(c);
        if (t == null || id <= 0) return null;
        try {
            JSONObject o = new JSONObject(Sunucu.rpc("rehber_kartlari", new JSONObject().put("p_token", t).put("p_kisi", id)));
            JSONArray k = o.optJSONArray("kisiler");
            JSONObject x = k == null || k.length() == 0 ? null : k.optJSONObject(0);
            if (x != null) yerineKoy(c, x);
            return x;
        } catch (Exception e) {
            return null;
        }
    }

    private static synchronized void yerineKoy(Context c, JSONObject x) {
        JSONObject o = oku(c);
        try {
            if (o == null) {   // liste henüz inmemiş: yalnız bu kişiyle başla, tamamı ilk fırsatta iner
                yaz(c, new JSONObject().put("kisiler", new JSONArray().put(x)));
                dosya(c).setLastModified(1);
                return;
            }
            JSONArray k = o.optJSONArray("kisiler");
            if (k == null) return;
            for (int i = 0; i < k.length(); i++) if (k.optJSONObject(i).optInt("id") == x.optInt("id")) { k.put(i, x); yaz(c, o); return; }
            k.put(x);
            yaz(c, o);
        } catch (Exception ignored) {}
    }

    private static synchronized void yaz(Context c, JSONObject o) {
        bellek = o;
        File g = new File(c.getFilesDir(), "musteri_kartlari.tmp");
        try (FileOutputStream f = new FileOutputStream(g)) {
            f.write(o.toString().getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return;
        }
        if (!g.renameTo(dosya(c))) g.delete();
    }

    private static synchronized JSONObject oku(Context c) {
        if (bellek != null) return bellek;
        File f = dosya(c);
        if (!f.exists()) return null;
        try (FileInputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            bellek = new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
        } catch (Exception e) {
            return null;
        }
        return bellek;
    }

    static synchronized JSONObject idIle(Context c, int id) {
        JSONObject o = oku(c);
        JSONArray k = o == null ? null : o.optJSONArray("kisiler");
        for (int i = 0; k != null && i < k.length(); i++) if (k.optJSONObject(i).optInt("id") == id) return k.optJSONObject(i);
        return null;
    }

    /** GT kişisinin ERP kaydı: önce numara, sonra GT kaydındaki ERP kodu (R-0236), en son ad. */
    static JSONObject bul(Context c, String numara, String rehberAd) {
        String n = AramaAlici.son10(numara);
        synchronized (Kartlar.class) {
            JSONObject o = oku(c);
            JSONArray k = o == null ? null : o.optJSONArray("kisiler");
            if (k == null) return null;
            JSONObject firma = null;
            for (int i = 0; n != null && i < k.length(); i++) {
                JSONObject x = k.optJSONObject(i);
                if (!n.equals(x.optString("tel"))) continue;
                if ("Müşteri".equals(x.optString("tip"))) return x;
                if (firma == null) firma = x;
            }
            if (firma != null) return firma;
        }
        int id = erpKodu(c, numara);
        if (id > 0) { JSONObject x = idIle(c, id); if (x != null) return x; }
        String ad = kucuk(AramaPenceresi.gtsiz(rehberAd));
        if (ad.isEmpty()) return null;
        synchronized (Kartlar.class) {
            JSONArray k = oku(c).optJSONArray("kisiler");
            for (int i = 0; k != null && i < k.length(); i++) if (ad.equals(kucuk(k.optJSONObject(i).optString("ad")))) return k.optJSONObject(i);
        }
        return null;
    }

    private static String kucuk(String s) { return s == null ? "" : s.trim().replaceAll("\\s+", " ").toLowerCase(new Locale("tr")); }

    /** Daha önce kaydedilmiş arama (arama takibi): {z,k,s,o,n,say} */
    static synchronized JSONObject arama(Context c, String numara) {
        String n = AramaAlici.son10(numara);
        JSONObject o = oku(c);
        JSONArray k = o == null || n == null ? null : o.optJSONArray("aramalar");
        for (int i = 0; k != null && i < k.length(); i++) if (n.equals(k.optJSONObject(i).optString("tel"))) return k.optJSONObject(i);
        return null;
    }

    /** ERP, GT kişisinin takma adına kodunu yazar: "R-0236" → 137 */
    private static int erpKodu(Context c, String numara) {
        try {
            long kisi = -1;
            Uri u = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(numara));
            try (Cursor cur = c.getContentResolver().query(u, new String[]{ContactsContract.PhoneLookup._ID, ContactsContract.PhoneLookup.DISPLAY_NAME}, null, null, null)) {
                while (cur != null && cur.moveToNext()) if (cur.getString(1) != null && AramaAlici.gtMi(cur.getString(1))) { kisi = cur.getLong(0); break; }
            }
            if (kisi < 0) return 0;
            try (Cursor cur = c.getContentResolver().query(ContactsContract.Data.CONTENT_URI, new String[]{ContactsContract.CommonDataKinds.Nickname.NAME},
                    ContactsContract.Data.CONTACT_ID + "=? AND " + ContactsContract.Data.MIMETYPE + "=?",
                    new String[]{String.valueOf(kisi), ContactsContract.CommonDataKinds.Nickname.CONTENT_ITEM_TYPE}, null)) {
                while (cur != null && cur.moveToNext()) {
                    String s = cur.getString(0);
                    if (s != null && s.trim().matches("R-\\d{3,7}")) return Integer.parseInt(s.trim().substring(2)) - 99;
                }
            }
        } catch (Exception ignored) {}
        return 0;
    }

    static String kod(int id) { return "R-" + String.format(Locale.US, "%04d", id + 99); }
}
