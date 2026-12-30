package com.gunteknik.erp;

import android.Manifest;
import android.app.Activity;
import android.app.DatePickerDialog;
import android.app.TimePickerDialog;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.CallLog;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.util.Date;
import java.util.Locale;

/**
 * Müşterinin tam kartı (bildirime dokununca). Kilit ekranının üstünde açılır: görüşürken kilit açmadan
 * bakılır, not yazılır, randevu verilir. Rehberde olmayan numarada "Rehbere kaydet" formu olur.
 */
public class KartEkrani extends Activity {

    private static final int ZEMIN = 0xFF141414, KUTU = 0xFF1E1E1E, CIZGI = 0xFF333333;
    private static final int METIN = 0xFFF0F0F0, METIN2 = 0xFFB8B8B8, METIN3 = 0xFF8A8A8A;
    private static final int MG = 0xFFE8197A, YESIL = 0xFF35C77F, SARI = 0xFFF5B041;
    private static final int IZIN = 91;
    private static final String[] GUN = {"Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"};

    private int kisi;
    private String numara, bolum;
    private JSONObject k;
    private boolean gonderiliyor;
    // randevu formu
    private String rTarih, rSaat;
    // rehbere kaydet formu
    private String kKaynak, bekleyenAd;
    private int bekleyenId;
    private String taslakNot = "", taslakBaslik = "", taslakAd = "";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) setShowWhenLocked(true);
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
        hazirla(getIntent());
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        hazirla(i);
    }

    private void hazirla(Intent i) {
        int yeni = i.getIntExtra("kisi", 0);
        String no = i.getStringExtra("numara");
        if (yeni != kisi || (no != null && !no.equals(numara))) { taslakNot = taslakBaslik = taslakAd = ""; rTarih = rSaat = kKaynak = null; }
        kisi = yeni;
        numara = no == null ? "" : no;
        bolum = i.getStringExtra("bolum") == null ? "" : i.getStringExtra("bolum");
        gonderiliyor = false;
        k = kisi > 0 ? Kartlar.idIle(this, kisi) : null;
        if (rTarih == null) rTarih = LocalDate.now().plusDays(1).toString();
        ciz();
        if (kisi > 0) {
            final int id = kisi;
            new Thread(() -> {
                JSONObject y = Kartlar.tek(getApplicationContext(), id);
                if (y == null) return;
                runOnUiThread(() -> {
                    if (isFinishing() || id != kisi || (k != null && y.toString().equals(k.toString()))) return;
                    k = y;
                    if (bolum.isEmpty()) ciz();   // form açıksa yazılan bozulmasın
                });
            }).start();
        }
    }

    // ---------------------------------------------------------------- çizim
    private void ciz() {
        LinearLayout kok = dikey();
        kok.setBackgroundColor(ZEMIN);
        ViewCompat.setOnApplyWindowInsetsListener(kok, (v, g) -> {
            Insets s = g.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime() | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(s.left, s.top, s.right, s.bottom);
            return g;
        });

        LinearLayout ust = yatay();
        ust.setPadding(dp(18), dp(14), dp(10), dp(8));
        LinearLayout ad = dikey();
        String isim = k != null ? k.optString("ad") : numara;
        ad.addView(metin(isim, 21, METIN, true));
        String alt = k == null ? (kisi > 0 ? "Bilgi yüklenemedi" : "Rehberde kayıtlı değil")
            : (numara.isEmpty() ? k.optString("telham") : numara) + ("Müşteri".equals(k.optString("tip")) ? "" : " · " + k.optString("tip"));
        TextView at = metin(alt, 14, METIN2, false);
        at.setPadding(0, dp(2), 0, 0);
        ad.addView(at);
        ust.addView(ad, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        TextView x = metin("✕", 20, METIN2, false);
        x.setGravity(Gravity.CENTER);
        x.setContentDescription("Kapat");
        x.setOnClickListener(v -> finish());
        ust.addView(x, new LinearLayout.LayoutParams(dp(48), dp(48)));
        kok.addView(ust);

        ScrollView sv = new ScrollView(this);
        LinearLayout g = dikey();
        g.setPadding(dp(18), dp(4), dp(18), dp(20));
        sv.addView(g);
        kok.addView(sv, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        if ("not".equals(bolum) && kisi > 0) notFormu(g);
        if ("randevu".equals(bolum) && kisi > 0) randevuFormu(g);
        if (kisi == 0) { kayitsiz(g); }
        else if (k != null) bilgiler(g);

        if (kisi > 0) kok.addView(dugmeler());
        setContentView(kok);
        ViewCompat.requestApplyInsets(kok);
    }

    private void bilgiler(LinearLayout g) {
        LocalDate bugun = LocalDate.now();
        if (!k.optString("adres").isEmpty()) {
            LinearLayout b = kutu(g, "📍 Adres");
            b.addView(metin(k.optString("adres"), 16, METIN, false));
            if (!k.optString("tarif").isEmpty()) b.addView(alt(k.optString("tarif")));
            b.setOnClickListener(v -> ac(MusteriKarti.yolTarifi(k)));
        }
        if (k.optDouble("alacak", 0) > 0.5) kutu(g, "💰 Açık alacak").addView(metin(KartMetni.para(k.optDouble("alacak")), 18, SARI, true));
        int gr = KartMetni.garanti(k, bugun);
        if (gr >= 0) kutu(g, "🛡 İşçilik garantisi").addView(metin(gr == 0 ? "Bugün son gün" : gr + " gün kaldı", 16, YESIL, true));
        JSONArray rd = k.optJSONArray("rd");
        if (rd != null && rd.length() > 0) {
            LinearLayout b = kutu(g, "📅 Yaklaşan randevu");
            for (int i = 0; i < rd.length(); i++) {
                JSONObject r = rd.optJSONObject(i);
                b.addView(satir(KartMetni.gunKisa(r.optString("t"), bugun) + (r.optString("s").isEmpty() ? "" : " " + r.optString("s")) + " · " + r.optString("b")));
            }
        }
        JSONArray tk = k.optJSONArray("teklif");
        if (tk != null && tk.length() > 0) {
            LinearLayout b = kutu(g, "📄 Bekleyen teklif");
            for (int i = 0; i < tk.length(); i++) b.addView(satir(KartMetni.tarih(tk.optJSONObject(i).optString("t")) + " · " + KartMetni.para(tk.optJSONObject(i).optDouble("u", 0))));
        }
        JSONArray pr = k.optJSONArray("proje");
        if (pr != null && pr.length() > 0) {
            LinearLayout b = kutu(g, "🏗 Devam eden iş");
            for (int i = 0; i < pr.length(); i++) b.addView(satir(pr.optString(i)));
        }
        if (!k.optString("not").trim().isEmpty()) {
            TextView n = metin(k.optString("not").trim(), 15, METIN, false);
            n.setLineSpacing(dp(3), 1f);
            kutu(g, "📝 Kişi notu").addView(n);
        }
        JSONArray is = k.optJSONArray("is");
        int say = k.optInt("iss", 0);
        LinearLayout b = kutu(g, "🔧 Yapılan işler" + (say > 0 ? " · " + say + " iş, " + KartMetni.para(k.optDouble("ist", 0)) : ""));
        if (is == null || is.length() == 0) b.addView(metin("Yapılan işlem bulunamadı", 15, METIN2, false));
        else islerYaz(b, is);
        JSONArray al = k.optJSONArray("al");
        if (al != null && al.length() > 0) islerYaz(kutu(g, "🧾 Son alımlar"), al);
        gorusmeler(g);
    }

    private void islerYaz(LinearLayout b, JSONArray L) {
        for (int i = 0; i < L.length(); i++) {
            JSONObject x = L.optJSONObject(i);
            LinearLayout s = dikey();
            s.setPadding(0, dp(i == 0 ? 2 : 10), 0, dp(6));
            LinearLayout u = yatay();
            u.addView(metin(KartMetni.tarih(x.optString("t")), 13, METIN2, false), new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
            u.addView(metin(KartMetni.para(x.optDouble("u", 0)) + (x.optBoolean("b") ? " · ödenmedi" : ""), 14, x.optBoolean("b") ? SARI : METIN, true));
            s.addView(u);
            s.addView(metin(x.optString("a").isEmpty() ? "İş" : x.optString("a"), 15, METIN, false));
            if (!x.optString("n").isEmpty()) s.addView(alt(x.optString("n")));
            b.addView(s);
        }
    }

    private void gorusmeler(LinearLayout g) {
        String no = !numara.isEmpty() ? numara : k == null ? "" : k.optString("telham");
        String n = AramaAlici.son10(no);
        if (n == null || ContextCompat.checkSelfPermission(this, Manifest.permission.READ_CALL_LOG) != PackageManager.PERMISSION_GRANTED) return;
        LinearLayout b = null;
        int say = 0;
        try (Cursor cur = getContentResolver().query(CallLog.Calls.CONTENT_URI,
                new String[]{CallLog.Calls.NUMBER, CallLog.Calls.TYPE, CallLog.Calls.DATE, CallLog.Calls.DURATION},
                CallLog.Calls.NUMBER + " LIKE ?", new String[]{"%" + n.substring(Math.max(0, n.length() - 7))}, CallLog.Calls.DATE + " DESC")) {
            while (cur != null && cur.moveToNext() && say < 5) {
                if (!n.equals(AramaAlici.son10(cur.getString(0)))) continue;
                if (b == null) b = kutu(g, "🕓 Son görüşmeler");
                int t = cur.getInt(1);
                long sn = cur.getLong(3);
                b.addView(satir(new SimpleDateFormat("dd.MM.yy HH:mm", Locale.US).format(new Date(cur.getLong(2))) + " · "
                    + (t == CallLog.Calls.OUTGOING_TYPE ? "sen aradın" : sn > 0 ? "aradı" : "cevapsız") + (sn > 0 ? " · " + MusteriKarti.sure(sn) : "")));
                say++;
            }
        } catch (Exception ignored) {}
    }

    // ---------------------------------------------------------------- not
    private void notFormu(LinearLayout g) {
        LinearLayout b = kutu(g, "✍️ Görüşme notu");
        EditText e = giris("Ne konuştunuz?", taslakNot, 3);
        b.addView(e);
        b.addView(ana("Kaydet", v -> {
            String m = e.getText().toString().trim();
            if (m.isEmpty()) { tost("Not boş"); return; }
            gonder(v, () -> {
                String r = Sunucu.rpc("gorusme_not_ekle", new JSONObject().put("p_token", Ayar.cihaz(this)).put("p_kisi", kisi).put("p_metin", m));
                Kartlar.tek(getApplicationContext(), kisi);
                return new JSONObject(r).optBoolean("ok");
            }, () -> { tost("✓ Not kişiye eklendi"); taslakNot = ""; bolum = ""; k = Kartlar.idIle(this, kisi); ciz(); });
        }));
        odakla(e, s -> taslakNot = s);
    }

    // ---------------------------------------------------------------- randevu
    private void randevuFormu(LinearLayout g) {
        LinearLayout b = kutu(g, "📅 Randevu ver");
        LocalDate bugun = LocalDate.now();
        LinearLayout s = null;
        boolean listede = false;
        for (int i = 0; i < 8; i++) {
            if (i % 4 == 0) { s = yatay(); b.addView(s); }
            if (i == 7) {
                boolean on = !listede;
                s.addView(cip(on ? KartMetni.gunKisa(rTarih, bugun) + " ✓" : "Takvim…", on, v -> {
                    LocalDate t = LocalDate.parse(rTarih);
                    DatePickerDialog d = new DatePickerDialog(this, (p, y, a, gn) -> { rTarih = LocalDate.of(y, a + 1, gn).toString(); ciz(); }, t.getYear(), t.getMonthValue() - 1, t.getDayOfMonth());
                    d.getDatePicker().setMinDate(System.currentTimeMillis() - 1000);
                    d.show();
                }), esit());
                break;
            }
            LocalDate t = bugun.plusDays(i);
            boolean on = t.toString().equals(rTarih);
            if (on) listede = true;
            s.addView(cip(i == 0 ? "Bugün" : i == 1 ? "Yarın" : GUN[t.getDayOfWeek().getValue() - 1] + " " + t.getDayOfMonth(), on, v -> { rTarih = t.toString(); ciz(); }), esit());
        }
        String[] st = {"09:00", "10:00", "11:00", "13:00", "14:00", "16:00", "18:00", ""};
        boolean stListede = rSaat == null;
        for (int i = 0; i < st.length; i++) {
            if (i % 4 == 0) { s = yatay(); b.addView(s); if (i == 0) s.setPadding(0, dp(8), 0, 0); }
            final String z = st[i];
            if (z.isEmpty()) {
                boolean on = !stListede;
                s.addView(cip(on ? rSaat + " ✓" : "Saat…", on, v -> new TimePickerDialog(this, (p, sa, dk) -> { rSaat = String.format(Locale.US, "%02d:%02d", sa, dk); ciz(); }, 10, 0, true).show()), esit());
            } else {
                boolean on = z.equals(rSaat);
                if (on) stListede = true;
                s.addView(cip(z, on, v -> { rSaat = z.equals(rSaat) ? null : z; ciz(); }), esit());
            }
        }
        EditText e = giris("Ne için? (ör. klima temizliği)", taslakBaslik, 1);
        LinearLayout.LayoutParams ep = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        ep.topMargin = dp(10);
        b.addView(e, ep);
        e.addTextChangedListener(new Yazi(t -> taslakBaslik = t));
        b.addView(ana("Ajandaya ekle", v -> {
            String m = e.getText().toString().trim();
            gonder(v, () -> {
                JSONObject p = new JSONObject().put("kisi_id", kisi).put("tarih", rTarih).put("saat", rSaat == null ? "" : rSaat).put("baslik", m.isEmpty() ? "Randevu" : m);
                String r = Sunucu.rpc("randevu_ekle", new JSONObject().put("p_token", Ayar.cihaz(this)).put("p", p));
                Kartlar.tek(getApplicationContext(), kisi);
                return new JSONObject(r).optBoolean("ok");
            }, () -> { tost("✓ Ajandaya eklendi"); taslakBaslik = ""; rTarih = LocalDate.now().plusDays(1).toString(); rSaat = null; bolum = ""; k = Kartlar.idIle(this, kisi); ciz(); });
        }));
    }

    // ---------------------------------------------------------------- rehberde olmayan numara
    private void kayitsiz(LinearLayout g) {
        JSONObject a = Kartlar.arama(this, numara);
        if (a != null) {
            LinearLayout b = kutu(g, "📋 Önceki arama kaydı");
            String z = a.optString("z");
            StringBuilder t = new StringBuilder(KartMetni.tarih(z));
            if (!a.optString("k").isEmpty()) t.append(" · ").append(a.optString("k"));
            if (!a.optString("s").isEmpty()) t.append(" · ").append(a.optString("s"));
            if (!a.optString("o").isEmpty()) t.append(" · ").append(KartMetni.sonucAd(a.optString("o")));
            b.addView(satir(t.toString()));
            if (!a.optString("n").isEmpty()) b.addView(alt(a.optString("n")));
        }
        LinearLayout b = kutu(g, "💾 Rehbere kaydet");
        EditText e = giris("Ad Soyad", taslakAd, 1);
        e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        b.addView(e);
        e.addTextChangedListener(new Yazi(t -> taslakAd = t));
        if (kKaynak == null) kKaynak = a != null && !"Bilinmiyor".equals(a.optString("k")) ? a.optString("k") : "";
        b.addView(alt("Nereden geldi?"));
        LinearLayout s = null;
        for (int i = 0; i < AramaPenceresi.KAYNAK.length - 1; i++) {
            if (i % 3 == 0) { s = yatay(); b.addView(s); }
            final String ky = AramaPenceresi.KAYNAK[i];
            s.addView(cip(ky, ky.equals(kKaynak), v -> { kKaynak = ky; ciz(); }), esit());
        }
        b.addView(ana("ERP'ye ve telefona GT olarak kaydet", v -> {
            String ad = e.getText().toString().trim();
            if (ad.isEmpty()) { tost("Ad yaz"); return; }
            final int[] id = {0};
            final String[] erpAd = {ad};
            gonder(v, () -> {
                JSONObject r = new JSONObject(Sunucu.rpc("rehber_kisi_ekle", new JSONObject().put("p_token", Ayar.cihaz(this)).put("p", new JSONObject().put("isim", ad).put("tel", numara).put("kaynak", kKaynak))));
                id[0] = r.optInt("id");
                if (!r.optString("isim").isEmpty()) erpAd[0] = r.optString("isim");
                Kartlar.tek(getApplicationContext(), id[0]);
                return id[0] > 0;
            }, () -> telefonaYaz(erpAd[0], id[0]));
        }));
        gorusmeler(g);
        if ("kaydet".equals(bolum)) odakla(e, t -> taslakAd = t);
    }

    private void telefonaYaz(String ad, int id) {
        bekleyenAd = ad;
        bekleyenId = id;
        if (!RehberYazici.izinVar(this)) { requestPermissions(new String[]{Manifest.permission.WRITE_CONTACTS}, IZIN); return; }
        yazBitir();
    }

    @Override
    public void onRequestPermissionsResult(int istek, String[] p, int[] s) {
        super.onRequestPermissionsResult(istek, p, s);
        if (istek == IZIN && bekleyenAd != null) yazBitir();
    }

    private void yazBitir() {
        boolean ok = RehberYazici.ekle(this, bekleyenAd, numara, bekleyenId);
        tost(ok ? "✓ GT " + bekleyenAd + " kaydedildi" : "ERP'ye kaydedildi; telefona elle kaydet");
        if (!ok) ac(RehberYazici.elle(bekleyenAd, numara));
        kisi = bekleyenId;
        bekleyenAd = null;
        bolum = "";
        taslakAd = "";
        MusteriKarti.kaldir(this, numara);
        k = Kartlar.idIle(this, kisi);
        ciz();
    }

    // ---------------------------------------------------------------- alt düğmeler
    private View dugmeler() {
        LinearLayout kap = dikey();
        kap.setPadding(dp(14), dp(8), dp(14), dp(12));
        kap.setBackgroundColor(0xFF1A1A1A);
        LinearLayout s = yatay();
        kap.addView(s);
        s.addView(cip("✍️ Not", "not".equals(bolum), v -> { bolum = "not".equals(bolum) ? "" : "not"; ciz(); }), esit());
        s.addView(cip("📅 Randevu", "randevu".equals(bolum), v -> { bolum = "randevu".equals(bolum) ? "" : "randevu"; ciz(); }), esit());
        s.addView(cip("🧭 Yol tarifi", false, v -> { Intent y = MusteriKarti.yolTarifi(k); if (y == null) tost("Adres kayıtlı değil"); else ac(y); }), esit());
        s = yatay();
        kap.addView(s);
        s.addView(cip("🚗 Yoldayım", false, v -> yoldayim()), esit());
        s.addView(cip("📞 Ara", false, v -> ac(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(tel()))))), esit());
        s.addView(cip("🔗 ERP'de aç", false, v -> ac(new Intent(this, MainActivity.class).setAction("gt.ac.kisi" + kisi).putExtra("url", "./?kisi=" + kisi).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP))), esit());
        return kap;
    }

    private String tel() { return !numara.isEmpty() ? numara : k == null ? "" : k.optString("telham"); }

    /** Hazır mesajla WhatsApp'ı açar; göndermeye kullanıcı basar. */
    private void yoldayim() {
        String d = tel().replaceAll("[^0-9]", "");
        if (d.startsWith("00")) d = d.substring(2);
        else if (d.startsWith("0")) d = "90" + d.substring(1);
        else if (d.length() == 10 && d.startsWith("5")) d = "90" + d;
        if (d.length() < 10) { tost("Telefon numarası eksik"); return; }
        Uri u = Uri.parse("https://wa.me/" + d + "?text=" + Uri.encode("Merhaba, Gün Teknik'ten Gökay. Yola çıktım, kısa süre içinde adresinizde olacağım."));
        for (String p : new String[]{"com.whatsapp", "com.whatsapp.w4b", null}) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, u);
                if (p != null) i.setPackage(p);
                startActivity(i);
                return;
            } catch (Exception ignored) {}
        }
        tost("WhatsApp açılamadı");
    }

    private void ac(Intent i) {
        if (i == null) return;
        try { startActivity(i); } catch (Exception e) { tost("Açılamadı"); }
    }

    // ---------------------------------------------------------------- ağ
    private interface Is { boolean yap() throws Exception; }

    private void gonder(View dugme, Is is, Runnable tamam) {
        if (gonderiliyor) return;
        if (Ayar.cihaz(this) == null) { tost("Önce uygulamayı açıp ERP'ye giriş yap"); return; }
        gonderiliyor = true;
        final TextView d = (TextView) dugme;
        final CharSequence eski = d.getText();
        d.setText("Kaydediliyor…");
        new Thread(() -> {
            String hata = null;
            try { if (!is.yap()) hata = "Kaydedilemedi"; }
            catch (Exception e) { hata = "Kaydedilemedi: " + (e.getMessage() != null && !(e instanceof java.io.IOException) ? e.getMessage() : "internet bağlantısı yok"); }
            final String h = hata;
            runOnUiThread(() -> {
                gonderiliyor = false;
                if (isFinishing()) return;
                if (h != null) { d.setText(eski); tost(h); return; }
                InputMethodManager m = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                if (m != null) m.hideSoftInputFromWindow(getWindow().getDecorView().getWindowToken(), 0);
                tamam.run();
            });
        }).start();
    }

    // ---------------------------------------------------------------- küçük yardımcılar
    private static final class Yazi implements android.text.TextWatcher {
        private final java.util.function.Consumer<String> f;
        Yazi(java.util.function.Consumer<String> f) { this.f = f; }
        @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
        @Override public void onTextChanged(CharSequence s, int a, int b, int c) {}
        @Override public void afterTextChanged(android.text.Editable e) { f.accept(e.toString()); }
    }

    private void odakla(EditText e, java.util.function.Consumer<String> degisti) {
        e.addTextChangedListener(new Yazi(degisti));
        e.requestFocus();
        e.postDelayed(() -> {
            InputMethodManager m = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
            if (m != null) m.showSoftInput(e, InputMethodManager.SHOW_IMPLICIT);
        }, 250);
    }

    private EditText giris(String ipucu, String deger, int satir) {
        EditText e = new EditText(this);
        e.setHint(ipucu);
        e.setText(deger);
        e.setSelection(e.getText().length());
        e.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        e.setTextColor(METIN);
        e.setHintTextColor(METIN3);
        e.setBackground(yuvarlak(0xFF262626, CIZGI, 12));
        e.setPadding(dp(12), dp(12), dp(12), dp(12));
        e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | (satir > 1 ? InputType.TYPE_TEXT_FLAG_MULTI_LINE : 0));
        if (satir > 1) { e.setMinLines(satir); e.setGravity(Gravity.TOP); }
        return e;
    }

    private LinearLayout kutu(LinearLayout g, String baslik) {
        LinearLayout b = dikey();
        b.setPadding(dp(14), dp(10), dp(14), dp(12));
        b.setBackground(yuvarlak(KUTU, CIZGI, 14));
        TextView t = metin(baslik, 12, METIN3, true);
        t.setPadding(0, 0, 0, dp(4));
        b.addView(t);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        g.addView(b, lp);
        return b;
    }

    private TextView satir(String s) {
        TextView t = metin(s, 15, METIN, false);
        t.setPadding(0, dp(3), 0, dp(3));
        return t;
    }

    private TextView alt(String s) {
        TextView t = metin(s, 14, METIN2, false);
        t.setPadding(0, dp(3), 0, dp(3));
        return t;
    }

    private TextView cip(String s, boolean on, View.OnClickListener f) {
        TextView t = metin(s, 14, on ? 0xFFFFFFFF : METIN, on);
        t.setGravity(Gravity.CENTER);
        t.setMinHeight(dp(46));
        t.setPadding(dp(4), dp(8), dp(4), dp(8));
        t.setBackground(on ? yuvarlak(0x44E8197A, MG, 12) : yuvarlak(0xFF262626, CIZGI, 12));
        t.setOnClickListener(f);
        return t;
    }

    private TextView ana(String s, View.OnClickListener f) {
        TextView t = metin(s, 16, 0xFFFFFFFF, true);
        t.setGravity(Gravity.CENTER);
        t.setBackground(yuvarlak(MG, MG, 14));
        t.setOnClickListener(f);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(50));
        lp.topMargin = dp(12);
        t.setLayoutParams(lp);
        return t;
    }

    private LinearLayout.LayoutParams esit() {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f);
        lp.setMargins(dp(3), dp(3), dp(3), dp(3));
        return lp;
    }

    private LinearLayout dikey() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l; }

    private LinearLayout yatay() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.HORIZONTAL); return l; }

    private TextView metin(String s, float sp, int renk, boolean kalin) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(renk);
        if (kalin) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private GradientDrawable yuvarlak(int zemin, int cizgi, int r) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(zemin);
        g.setStroke(dp(1), cizgi);
        g.setCornerRadius(dp(r));
        return g;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private void tost(String m) { Toast.makeText(this, m, Toast.LENGTH_SHORT).show(); }
}
