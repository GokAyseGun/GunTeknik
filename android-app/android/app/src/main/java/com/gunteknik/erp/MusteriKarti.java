package com.gunteknik.erp;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.CallLog;
import android.telephony.TelephonyManager;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Arayan müşterinin kartı: telefon çalarken bildirim panelinde sessizce belirir.
 *  · Telefonda adı GT ile başlayan kişi → ERP'deki adı, adresi, notu, yapılan işler, alacak, randevu, garanti.
 *  · Rehberde hiç olmayan ama daha önce aramış numara → önceki görüşme bilgisi.
 *  · GT olmayan rehber kişileri (aile vb.) ve ERP'de "Arayınca kart gösterme" işaretliler → hiçbir şey.
 * Görüşme bitince aynı bildirim "Ne konuştunuz?"a döner ve 10 dakika sonra kalkar; cevapsızda "Geri ara" ile kalır.
 */
final class MusteriKarti {

    static final String KANAL = "musteri_karti";
    private static final ExecutorService SIRA = Executors.newSingleThreadExecutor();
    private static final ExecutorService AG = Executors.newSingleThreadExecutor();

    private MusteriKarti() {}

    static void kanal(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(KANAL) != null) return;
        NotificationChannel k = new NotificationChannel(KANAL, "Arayan müşteri kartı", NotificationManager.IMPORTANCE_DEFAULT);
        k.setDescription("GT kişileri arayınca adres, not ve yapılan işler (sessiz)");
        k.setSound(null, null);
        k.enableVibration(false);
        k.setShowBadge(false);
        k.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(k);
    }

    private static SharedPreferences p(Context c) { return c.getSharedPreferences("gt_kart", Context.MODE_PRIVATE); }

    /** PHONE_STATE yayını (manifest alıcısı ya da nöbetçi servisi). Aynı yayın iki yerden gelirse bir kez işlenir. */
    static void yayin(Context ctx, Intent i, BroadcastReceiver.PendingResult pr) {
        final Context c = ctx.getApplicationContext();
        final String durum = i.getStringExtra(TelephonyManager.EXTRA_STATE);
        @SuppressWarnings("deprecation") final String no = i.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);
        SIRA.execute(() -> {
            try { isle(c, durum, no); } catch (Exception ignored) {} finally { if (pr != null) pr.finish(); }
        });
    }

    private static void isle(Context c, String durum, String no) {
        if (durum == null || !Ayar.aramaAcik(c)) return;
        SharedPreferences p = p(c);
        long simdi = System.currentTimeMillis();
        String eski = p.getString("no", "");
        boolean acik = !eski.isEmpty() && simdi - p.getLong("zaman", 0) < 3 * 3600_000L;
        String n = no == null ? "" : no.trim();
        boolean ayni = acik && AramaAlici.son10(eski) != null && AramaAlici.son10(eski).equals(AramaAlici.son10(n));

        if (TelephonyManager.EXTRA_STATE_RINGING.equals(durum)) {
            if (n.isEmpty() || ayni) return;        // yayın iki kez gelir: numaralısı beklenir
            baslat(c, p, n, true, false);
        } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(durum)) {
            if (acik && (n.isEmpty() || ayni)) { p.edit().putBoolean("cevap", true).apply(); return; }
            if (n.isEmpty()) return;
            baslat(c, p, n, false, true);           // giden arama
        } else if (TelephonyManager.EXTRA_STATE_IDLE.equals(durum)) {
            if (!acik) return;
            boolean gelen = p.getBoolean("gelen", true), cevap = p.getBoolean("cevap", false), gosterildi = p.getBoolean("gosterildi", false);
            p.edit().remove("no").apply();
            if (gosterildi) goster(c, eski, gelen, gelen && !cevap ? KartMetni.CEVAPSIZ : KartMetni.BITTI, false);
        }
    }

    private static void baslat(Context c, SharedPreferences p, String no, boolean gelen, boolean cevap) {
        p.edit().putString("no", no).putLong("zaman", System.currentTimeMillis()).putBoolean("gelen", gelen).putBoolean("cevap", cevap).putBoolean("gosterildi", false).apply();
        boolean g = goster(c, no, gelen, KartMetni.CALIYOR, true);
        p.edit().putBoolean("gosterildi", g).apply();
    }

    private static int no(String numara) {
        String n = AramaAlici.son10(numara);
        return 52000 + Math.abs((n == null ? "0" : n).hashCode() % 900);
    }

    /** Bildirimi hazırla ve göster. tazele: gösterdikten sonra sunucudan güncel hâlini al. */
    private static boolean goster(Context c, String numara, boolean gelen, int durum, boolean tazele) {
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            if (durum == KartMetni.CALIYOR) AramaAlici.iz(c, "Müşteri kartı: bildirim izni yok");
            return false;
        }
        String ad = AramaAlici.rehberAd(c, numara);
        if (ad != null && !AramaAlici.gtMi(ad)) return false;      // GT olmayan rehber kişisi (aile vb.)
        SonGorusme s = sonGorusme(c, numara);
        if (ad == null) {
            JSONObject a = Kartlar.arama(c, numara);
            if (!gelen || AramaAlici.kurumsalNumara(numara) != null || (a == null && s.say == 0)) return false;
            bildir(c, numara, 0, KartMetni.kayitsiz(numara, a, s.say, s.metin, durum), null, durum);
            if (durum == KartMetni.CALIYOR) AramaAlici.iz(c, "Önceki arama bilgisi gösterildi: " + numara);
            return true;
        }
        JSONObject k = Kartlar.bul(c, numara, ad);
        if (k != null && k.optBoolean("kapali")) return false;
        bildir(c, numara, k == null ? 0 : k.optInt("id"), KartMetni.kisi(k, ad, gelen, durum, s.metin, LocalDate.now()), k, durum);
        if (durum == KartMetni.CALIYOR) AramaAlici.iz(c, "Müşteri kartı gösterildi: " + ad + (k == null ? " (ERP'de bulunamadı)" : ""));
        if (tazele) {
            final JSONObject eski = k;
            final String rehberAd = ad;
            AG.execute(() -> {
                JSONObject y = null;
                if (eski != null) y = Kartlar.tek(c, eski.optInt("id"));
                else if (Kartlar.yenile(c, true)) y = Kartlar.bul(c, numara, rehberAd);
                if (y == null || (eski != null && y.toString().equals(eski.toString()))) return;
                final JSONObject yeni = y;
                SIRA.execute(() -> {   // görüşme hâlâ sürüyorsa güncelle
                    if (!numara.equals(p(c).getString("no", ""))) return;
                    if (yeni.optBoolean("kapali")) { NotificationManagerCompat.from(c).cancel(no(numara)); return; }
                    bildir(c, numara, yeni.optInt("id"), KartMetni.kisi(yeni, rehberAd, gelen, KartMetni.CALIYOR, s.metin, LocalDate.now()), yeni, KartMetni.CALIYOR);
                });
            });
        }
        return true;
    }

    private static void bildir(Context c, String numara, int kisi, KartMetni m, JSONObject k, int durum) {
        kanal(c);
        int id = no(numara);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, KANAL)
            .setSmallIcon(R.drawable.ic_bildirim)
            .setColor(0xFFE8197A)
            .setContentTitle(m.baslik)
            .setContentText(m.kisa)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(m.uzun).setBigContentTitle(m.baslik))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)   // kilit ekranında tamamı görünür
            .setOnlyAlertOnce(true)
            .setOngoing(durum == KartMetni.CALIYOR)
            .setAutoCancel(false)
            .setContentIntent(ekran(c, id, kisi, numara, "", 0));
        if (durum == KartMetni.BITTI) b.setTimeoutAfter(10 * 60_000L);
        if (durum == KartMetni.CALIYOR) b.setTimeoutAfter(3 * 3600_000L);
        if (durum == KartMetni.CEVAPSIZ) b.addAction(0, "📞 Geri ara", dis(c, id * 10 + 4, new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(numara)))));
        if (kisi > 0) {
            b.addAction(0, "✍️ Not ekle", ekran(c, id, kisi, numara, "not", 1));
            b.addAction(0, "📅 Randevu", ekran(c, id, kisi, numara, "randevu", 2));
            Intent y = durum == KartMetni.CEVAPSIZ ? null : yolTarifi(k);
            if (y != null) b.addAction(0, "🧭 Yol tarifi", dis(c, id * 10 + 3, y));
        } else {
            b.addAction(0, "💾 Rehbere kaydet", dis(c, id * 10 + 5, yeniKisi(c, numara, null)));
        }
        try {
            NotificationManagerCompat.from(c).notify(id, b.build());
        } catch (SecurityException ignored) {}
    }

    /** ERP'nin "Yeni Kayıt" penceresini numara (ve biliniyorsa ad, kaynak) dolu açar. Telefona hiçbir şey yazılmaz; Google'a aktarmayı ERP sorar. */
    static Intent yeniKisi(Context c, String numara, String kaynak) {
        String ky = kaynak;
        if (ky == null) { JSONObject a = Kartlar.arama(c, numara); ky = a == null ? "" : a.optString("k"); }
        String ad = AramaPenceresi.gtsiz(AramaAlici.rehberAd(c, numara));
        return new Intent(c, MainActivity.class)
            .setAction("gt.ac.yenikisi." + no(numara))
            .putExtra("url", "./?yenikisi=1&tel=" + Uri.encode(numara) + "&kaynak=" + Uri.encode(ky) + "&ad=" + Uri.encode(ad))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    /** ERP → Ayarlar'daki "Müşteri kartını dene": gerçek bir müşterinin kartı 5 dakika bildirimde durur. */
    static String dene(Context c, int kisi) {
        JSONObject k = Kartlar.idIle(c, kisi);
        if (k == null) { Kartlar.yenile(c, true); k = Kartlar.idIle(c, kisi); }
        if (k == null) return "Müşteri bilgisi telefona indirilemedi";
        String no = k.optString("telham", "0");
        bildir(c, no, kisi, KartMetni.kisi(k, k.optString("ad"), true, KartMetni.CALIYOR, sonGorusme(c, no).metin, LocalDate.now()), k, KartMetni.CALIYOR);
        return "";
    }

    private static PendingIntent ekran(Context c, int id, int kisi, String numara, String bolum, int ek) {
        Intent i = new Intent(c, KartEkrani.class)
            .setAction("gt.kart." + id + "." + bolum)
            .putExtra("kisi", kisi).putExtra("numara", numara).putExtra("bolum", bolum)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, id * 10 + ek, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent dis(Context c, int istek, Intent i) {
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, istek, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Konumu varsa doğrudan yol tarifi, yoksa adres araması */
    static Intent yolTarifi(JSONObject k) {
        if (k == null) return null;
        if (k.has("lat") && k.has("lng")) return new Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=" + k.optDouble("lat") + "," + k.optDouble("lng")));
        String a = k.optString("adres");
        return a.isEmpty() ? null : new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(a)));
    }

    static final class SonGorusme { String metin; int say; }

    /** Bu numarayla önceki görüşmeler (şu anki hariç) */
    static SonGorusme sonGorusme(Context c, String numara) {
        SonGorusme s = new SonGorusme();
        String n = AramaAlici.son10(numara);
        if (n == null || ContextCompat.checkSelfPermission(c, Manifest.permission.READ_CALL_LOG) != PackageManager.PERMISSION_GRANTED) return s;
        long basla = p(c).getLong("zaman", 0), simdi = System.currentTimeMillis();
        long once = simdi - basla < 3 * 3600_000L ? basla - 5000 : simdi;   // şu anki görüşme sayılmasın
        try (Cursor cur = c.getContentResolver().query(CallLog.Calls.CONTENT_URI,
                new String[]{CallLog.Calls.NUMBER, CallLog.Calls.TYPE, CallLog.Calls.DATE, CallLog.Calls.DURATION},
                CallLog.Calls.NUMBER + " LIKE ? AND " + CallLog.Calls.DATE + " < ?", new String[]{"%" + n.substring(Math.max(0, n.length() - 7)), String.valueOf(once)}, CallLog.Calls.DATE + " DESC")) {
            while (cur != null && cur.moveToNext()) {
                if (!n.equals(AramaAlici.son10(cur.getString(0))) || cur.getLong(3) <= 0) continue;
                s.say++;
                if (s.metin == null) {
                    LocalDate g = Instant.ofEpochMilli(cur.getLong(2)).atZone(ZoneId.systemDefault()).toLocalDate();
                    s.metin = KartMetni.tarih(g.toString()) + ", " + sure(cur.getLong(3)) + (cur.getInt(1) == CallLog.Calls.OUTGOING_TYPE ? " (sen aradın)" : "");
                }
            }
        } catch (Exception ignored) {}
        return s;
    }

    static String sure(long sn) { return sn < 60 ? sn + " sn" : Math.round(sn / 60.0) + " dk"; }
}
