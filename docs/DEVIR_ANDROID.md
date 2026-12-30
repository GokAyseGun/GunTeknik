# Gün Teknik ERP — Devir notu (Android uygulamasına başlarken)

Bu dosya yeni bir sohbete başlarken bağlamı aktarmak için yazıldı. Yeni sohbette: **"docs/DEVIR_ANDROID.md dosyasını oku, Android uygulamasının ilk adımıyla başla."**

## 1. Çalışma kuralları (Gökay)
- Her zaman **depodaki en son dosyaları** temel al; istenmeyen hiçbir şeye dokunma.
- "Önce konuşalım / konuşalım" denince **sadece konuş, kod yazma**.
- Büyük işleri **tek seferde** teslim et (parça parça değil).
- ERP değişikliklerini **doğrudan GitHub'a yükle**; dosyaları ancak istenince gönder. Yükledikten sonra yayını **izleme**, bırak.
- "Standart Dışı" metriğine dokunma. Adres Tarifi yalnızca ERP'de kalır, Google'a gönderilmez. Google Maps API anahtarı bana verilmez.
- Kullanıcı Android telefon kullanıyor. Dil: Türkçe.

## 2. Mevcut sistem
- Depo: `GokAyseGun/GunTeknik` (eski adı gokaysegun/gunteknik). Yayın: https://gokaysegun.github.io/GunTeknik/ (GitHub Pages, `.github/workflows/deploy.yml`).
- Tek dosya ERP: `index.html` (~1,6 MB, HTML+CSS+JS). Ayrıca `sw.js` (service worker, önbellek `gunteknik-v14`), `manifest.json` (kısayol: `./?arama=bugun`), `onay.html`, `villa.html`, `elkitabi/` (index, hesap, semalar, teori, ortak.css, ortak.js).
- Supabase projesi: `zfflnrerdevnflchscqe` (REST + Auth; anon anahtar index.html içinde `SB_KEY`). Giriş: Supabase Auth e-posta/şifre; oturum `SB_TOKEN`, rol `USER_ROL` (`goruntule` = salt okunur).
- Temalar: Koyu, Açık, Sistem, Zarif, Chill (`data-tema`, localStorage `gt_tema`).

## 3. Google Ads senkronu
- Google Ads hesabındaki **Google Ads Script** saatlik çalışır, `ads_yaz` / `ads_log` RPC'leriyle `google_ads_*` tablolarına ve `ads_senkron_log`'a yazar. (1 Kasım 2026: sıklık "Saatlik" yapılmamıştı, düzeltildi.)
- ERP Reklam sayfası: `rkYukle`, `rkCiz`, `rkGrafikCiz`, `RK_METRIK` (yeni metrik `elle` = elle arama, hardal `#D9A441`).

## 4. Elle reklam araması (sektör zorunlu)
- Tablo `reklam_manuel`: `tarih, tip, deger, sektor, kanal, aciklama`.
  - `tip='ads_arama'`, `deger=1`, `sektor` = `ISLETME_HİZ` anahtarlarından biri ya da `Diğer`, `kanal` = `tel` | `wa`.
  - `tip='ads_arama_yok'`, `deger=0` → o gün arama gelmedi (gün sayıldı). Hiç kaydı olmayan gün = girilmemiş (grafikte boşluk).
- Sektörler: Elektrik, Klima, TV Uydu Çanak, İnternet, Sıhhi Tesisat, Metal, Ahşap, Diğer.
- ERP fonksiyonları: `rkAramaGirAc(tarih)`, `rkAgEkle(sektor)`, `rkAgEksi`, `rkAgYok`, `rkGunDurum`, `rkEksikGunler`.

## 5. Telefon bildirimleri (Web Push) — 1 Kasım 2026'da kuruldu
- Tablolar:
  - `push_abonelik(endpoint, p256dh, auth, token, cihaz, …)`
  - `push_kuyruk(anahtar PK, zaman, baslik, govde, url, eylem jsonb, kaynak, oncelik, gonderildi)`
  - `push_gizli` (VAPID anahtarı; yalnızca service role okur)
- RPC'ler:
  - `push_abone_ol`, `push_abone_sil`, `push_vapid`
  - `push_planla(p)`: ERP'nin 14 günlük planı, kaynak `erp-plan`. Çözülenler silinir.
  - `push_ekle(p)`: anlık olaylar.
  - `push_test`, `push_durum`
  - `push_arama_yok(token, tarih)`: bildirim düğmesinden çağrılır.
  - `push_sunucu_kontrol()`: 21:00 arama hatırlatması, 08:30 dün eksikse hatırlatma, 08:30 dünün reklam özeti, Ads senkronu 3 saat sessizse uyarı, `sistem_bildirimleri`.
  - `push_teslim_al()`: sessiz saat 23–07 uygulanır; öncelik 0 bu kuralı atlar.
  - `push_tetikle()`
- `pg_cron` işi `push-bildirim` 5 dakikada bir şunları çalıştırır: `push_sunucu_kontrol()` + `push_tetikle()`. Gerekirse `push-gonder` Edge Function'ı çağrılır (pg_net).
- Edge Function `push-gonder`:
  - WebCrypto ile RFC 8291/8292 uygular; harici kütüphane yok.
  - Aynı anda düşen öğeleri tek bildirimde birleştirir.
  - Yük biçimi: `{baslik, govde, url, eylem:{tip:'arama',tarih}, etiket, token}`.
- `sw.js`:
  - `push` olayında bildirimi gösterir. Arama hatırlatmasında iki düğme var: "📞 Sektörle gir" ve "Arama gelmedi".
  - `notificationclick` olayında açık pencereye `postMessage({tip:'bildirim-ac', url})` gönderir.
- ERP:
  - URL parametreleri `bildirimUrlIsle` ile işlenir: `?arama=YYYY-MM-DD|bugun`, `?sayfa=evrak|reklam|takvim|islemler`, `?islem=ID`.
  - `pushPlanListe()` şunları planlar: evrak ve kredi son günleri (3 gün önce ve son gün, gecikince ertesi gün ve sonra haftalık), vadeli işlemler, ajanda (08:30 ve önceki akşam 21:00).
  - Bütçe, kasa riski ve reklam uyarıları `pushEkle` ile gönderilir.

## 6. Android uygulaması — hedef
Gökay'ın isteği: **çeşitli widget'ları olan, tüm bildirim ve ek pencere sistemlerini çalıştıran, profesyonel bir uygulama**. Android Studio'da her seferinde yeniden uygulama kurmak yerine kod **GitHub'dan en pratik ve otomatik şekilde** gelmeli.

### Konuşulan yaklaşım: Capacitor
- WebView, ERP'yi doğrudan `https://gokaysegun.github.io/GunTeknik/` adresinden yükler (`server.url`). Web tarafındaki her güncelleme uygulamaya kendiliğinden yansır. Yeni APK yalnızca yerel parçalar değişince gerekir.
- Yerel parçalar (Kotlin):
  - **Ana ekran widget'ları:**
    - sektör düğmeleriyle tek dokunuş arama +1
    - bugünün özeti (arama sayısı, ajanda, ödeme günleri)
    - gerekirse hızlı işlem ve kasa widget'ları
  - **Arama bittiğinde soran küçük pencere:** "Reklamdan mıydı? Hangi sektör?". Yalnızca sorar; otomatik kayıt yok, çünkü işler WhatsApp'tan da geliyor.
  - **Yerel bildirimler** (eylem düğmeli).
- Dikkat: **Capacitor WebView'da Web Push çalışmaz.** Uygulama içi bildirim için iki seçenek var:
  - (a) FCM: Firebase projesi gerekir, `push-gonder` FCM HTTP v1 ile de gönderecek şekilde genişletilir.
  - (b) `push_kuyruk`'u periyodik okuyan WorkManager ile yerel bildirim.
  - Bu kararı yeni sohbette ver. Tarayıcıdaki PWA bildirimleri olduğu gibi kalmalı.
- Widget'ların Supabase'e yazabilmesi için ERP oturum jetonu bir Capacitor eklentisiyle yerel tarafa (SharedPreferences) aktarılmalı; yenileme jetonu da gerekli.
- **Otomasyon önerisi:** Android projesi depoda `android-app/` klasöründe dursun.
  - GitHub Actions APK'yı derleyip **Releases**'a koysun; Android Studio şart olmasın.
  - Uygulama yeni sürümü kendisi fark edip güncelleme önersin.
  - İmzalama anahtarı GitHub Secrets'ta tutulmalı.

### Durum — Adım 1 tamam (1 Kasım 2026)
- `android-app/`: Capacitor 8.6 projesi. `appId` = `com.gunteknik.erp`, ad "Gün Teknik". `server.url` = GitHub Pages; çevrimdışıyken `www/hata.html` (15 sn'de bir yeniden dener).
- Yerel kod Java (`android-app/android/app/src/main/java/com/gunteknik/erp/`):
  - `MainActivity` — `GTYerelPlugin`'i kaydeder, her sayfa yüklenişinde `assets/gt-kopru.js`'i ekler, açılışta güncelleme denetler.
  - `GTYerelPlugin` (`Capacitor.nativePromise('GTYerel', …)`): `bilgi`, `guncellemeDenetle`, `dosyaKaydet` (blob/data indirmelerini İndirilenler/GunTeknik'e kaydeder ve açar).
  - `GuncellemeDenetci` — 6 saatte bir `releases/latest`'e bakar; `android-vN` etiketi > sürüm kodu ise "İndir" önerir.
- `gt-kopru.js`: `window.GT_ANDROID={surumKodu}`, `<html data-android="1">`, `gt-android-hazir` olayı; `a[download]` blob/data tıklamalarını yerele yönlendirir.
- İzinler: internet, konum, kamera. İkon/splash ERP logosundan (zemin `#060606`).
- `.github/workflows/android.yml`: `android-app/**` değişince derler, `GT_KEYSTORE_BASE64`, `GT_KEYSTORE_PASSWORD`, `GT_KEY_ALIAS`, `GT_KEY_PASSWORD` secret'larıyla imzalar, `android-vN` (N = run_number = versionCode) olarak Releases'a koyar. Secret yoksa derlemeyi atlar.

### Durum — Adım 2 tamam (1 Kasım 2026): FCM, widget'lar, arama penceresi, Arama Takibi
- **Karar: FCM.** Firebase projesi `gun-teknik`; `android-app/android/app/google-services.json` depoda. Hizmet hesabı Supabase secret'ı `FCM_SERVICE_ACCOUNT` (JSON).
- **Supabase:**
  - `cihazlar(token PK, kullanici, ad, fcm, surum, …)` — RLS açık, politika yok; yalnızca RPC'ler erişir.
  - RPC'ler: `cihaz_kaydet(p_fcm,p_ad,p_token,p_surum)` (ERP oturumu gerekir, cihaz anahtarı döner), `cihaz_fcm(p_token,p_fcm)`.
  - `arama_takip(zaman, tarih, numara, rehber_ad, yon, sure_sn, kanal, kaynak, sektor, sonuc, sebep, aciklama, reklam_id, takip_soruldu, …)`. Kaynak: `reklam|tavsiye|eski|bilinmiyor`. Sonuç: `potansiyel|is_alindi|yanlis|olusmadi`. Sebep: `fiyat|uzak|vazgecti|baska_usta|diger`.
  - RPC'ler `arama_kaydet(p_token,p)`, `arama_guncelle(p_token,p_id,p)`, `arama_sil(p_token,p_id)`: ERP oturumu ya da cihaz anahtarı kabul eder. `kaynak='reklam'` olan kayıt `_arama_reklam_esle` ile `reklam_manuel`'e +1 (`aciklama='Arama takibi #id'`) yazılır, o günün `ads_arama_yok` kaydı ve arama hatırlatması silinir.
  - `widget_durum(id=1, veri, veri_zaman, son_sinyal)`: ERP `widget_yaz(p)` ile anlık görüntüyü yazar (kasa, ay, aj[], od[]). `widget_veri(p_token)` bunu canlı arama sayılarıyla birlikte döndürür.
  - `widget_sinyal()`: en fazla 10 sn'de bir `push-gonder?yenile=1` çağırır. `reklam_manuel` ve `arama_takip` tetikleyicileri ile `widget_yaz` kullanır.
  - Eklemeler: `push_arama_yok` cihaz anahtarını da kabul eder; `push_tetikle` FCM cihazı varsa da çalışır; `push_durum` içinde `android` sayısı var; `push_sunucu_kontrol` potansiyel müşteriyi 3 gün sonra 09–20 arası sorar (`takip:ID`, eylem `{tip:'takip',id}`).
- **push-gonder** (sürüm 3): Web Push'a ek olarak `fcm.js` ile FCM HTTP v1 data mesajı gönderir (`tip=bildirim|yenile`). Geçersiz FCM anahtarı `cihazlar.fcm=null` yapılır.
- **Android** (`com.gunteknik.erp`):
  - `GTMesajServisi`: FCM mesajlarını alır.
  - `Bildirimci`: kanallar `hatirlatma`, `arama_kaydi`. Arama hatırlatmasında "Sektörle gir" / "Arama gelmedi" düğmeleri, takipte "İş alındı" / "Oluşmadı" düğmeleri var.
  - `EylemAlici`: bildirim ve widget düğmelerini işler.
  - `AramaAlici` (PHONE_STATE) + `AramaPenceresi`: gelen ve cevaplanmış aramadan sonra açılır. Numara rehberde yoksa ya da ad "GT" ile başlıyorsa çıkar; diğer rehber kayıtlarında çıkmaz. Üstte gösterme izni yoksa bildirimle açılır.
  - Widget'lar: `WAramaWidget`, `WOzetWidget`, `WAjandaWidget`, `WEvrakWidget`, `WKasaWidget` (varsayılan gizli, 👁), `WPanoWidget`. Çizimler `WidgetCizici`'de. Veri önbelleği `Ayar.veri`; tazeleme FCM `yenile` sinyaliyle, uygulama açılınca ve 30 dakikada bir.
  - `GTYerelPlugin` yöntemleri: `fcmToken`, `cihazKaydet`, `widgetYenile`, `izinDurum`, `izinIste`, `bilgi`, `guncellemeDenetle`, `dosyaKaydet`.
- **ERP (index.html):**
  - `andAktif` / `andKaydol` / `andKartCiz`: Ayarlar'daki bildirim kartı uygulamada Android kartına dönüşür.
  - `widgetVeri` / `widgetYaz`: açılışta, her yazma işleminden 5 sn sonra, arka plana alınınca ve 30 dakikada bir çalışır.
  - Reklam sayfasında **Arama takibi** kartı (`#at-kart`, `atHtml`): kaynak ve sektöre göre dönüşüm, oluşmama sebepleri, takip listesi, "+ Kayıt" (WhatsApp için).
- Sıradaki fikirler: arama penceresine "iş alındı" seçilince ERP'de işlem açma; ERP'den widget teması.

## 6d. Kaynak kişide + müşteri ölçüleri + kendi kendine güncelleme (1 Kasım 2026)
- **Kişi kaynağı:**
  - Kolonlar: `kisiler.kaynak` (Google Ads | Armut | Dışarıdan | Eski Müşteri | Tavsiye), `tavsiye_eden_id` (rehberden) ya da `tavsiye_eden_ad` (rehberde yoksa).
  - Kaynak yalnızca **Müşteri** kategorisinde tutulur ve orada zorunludur (`mkKaynakOku`). Diğer kategorilerde sorulmaz.
  - Mevcut müşteriler dolduruldu: ilk işleminde Armut/Dışarıdan yazanlar öyle kaldı, kalanı Google Ads oldu (49 Google Ads, 5 Armut, 1 Dışarıdan).
- **İşlem / proje / teklif kaynağı:** Artık seçilmiyor; loadDB'de `kaynakTuret` ile kişiden türetiliyor. `Evrak` işareti korunuyor; ham değer `islemKaynagiHam`'da. Böylece rkErpIsler, rkAdsIsler, grafik ve özet raporları kendiliğinden kişi kaynağını kullanıyor. İşlem formunda yalnızca salt-okunur etiket var (`miKaynakEtiket`).
- **Kişi kartı:** `kisiKaynakRozet` kaynağı, tavsiye edeni ve "Tavsiye ettikleri: N kişi · ₺" bilgisini gösteriyor.
- **Reklam sayfası:** `#rk-musteri` / `rkMusteriHtml` eklendi:
  - Google Ads ve Armut için yeni müşteri, yeni müşteri başı maliyet, müşteri değeri ve geri dönüş (ilk iş + tekrar iş)
  - Kaynağa göre müşteri tablosu ve tavsiye edenler listesi
  - `RK_KAYNAKLAR`'a Tavsiye eklendi.
- **Arama takibi:**
  - Kaynak listesi rehberle aynı (+ Bilinmiyor); eski kayıtlar dönüştürüldü. `_arama_reklam_esle` artık `kaynak='Google Ads'` ile çalışıyor.
  - Numara rehberdeyse ad ve kaynak kendiliğinden dolar: ERP'de `atNumaraDegisti`, Android'de `arama_kisi_bul`.
  - "İş alındı" + rehberde yok → "Rehbere ekle" önerisi (`atRehbereEkle`).
- **Eski hızlı sayaç penceresi silindi:** rkAgCiz, rkAgEkle, rkAgEksi, rkAgKanal, rkAramaGirAcEski, rkAramaSil. `rkAgYok` kaldı (Arama gir formundaki "📵 arama gelmedi" düğmesi kullanıyor).
- **Widget:** "+ Arama kaydet" düğmesi kaldırıldı (kutular ve başlık zaten kaydı açıyor); ↶ kaldı. Eski tek dokunuş +1 kodu (EylemAlici.SEKTOR, iyimserArti) silindi.
- **Kendi kendine güncelleme (`GuncellemeDenetci`):**
  - Son sürümü `github.com/.../releases/latest` yönlendirmesinden okur, APK'yı `filesDir/guncelleme`'ye indirir ve PackageInstaller ile kurar.
  - Android 12+'da `USER_ACTION_NOT_REQUIRED`, 14+'da update ownership kullanılır.
  - Alıcılar: `KurulumAlici` (onay gerekirse ekran ya da bildirim), `GuncellendiAlici` (MY_PACKAGE_REPLACED → temizlik + bildirim).
- **Güncelleme yalnızca elle (Gökay'ın isteği):** ERP → Ayarlar → Android → ⬆️ Güncelleme (`andGuncelle` → `guncellemeDenetle`). Sürüm güncelse "güncel" der, yeniyse indirip hemen kurar. Kurulum izni yoksa ayar ekranını açar. Açılışta, widget'ta ya da sunucudan otomatik denetim **yok**: `android-surum` cron'u kaldırıldı; `push-gonder?surum=1` kodu duruyor ama çağrılmıyor.
- **Görüşme sonrası pencere:** Arama kaydına telefon rehberindeki "GT Ahmet" yerine ERP'deki ad yazılır (`erpAd`, yoksa `gtsiz`).

## 6e. Arama verisi tek kaynakta (1 Kasım 2026)
- **Eski kayıtların aktarımı:** Hızlı sayaçla girilmiş 61 `reklam_manuel` ads_arama satırı (toplam 68 arama) `arama_takip`'e tek tek aktarıldı: kaynak Google Ads, sonuç boş, not "Eski hızlı girişten aktarıldı". Geçersiz sektörler (ör. "Montaj İşleri") nota taşındı.
  - Yedek: `reklam_manuel_yedek_20261101`.
  - Artık `reklam_manuel` ads_arama = `arama_takip` (kaynak Google Ads) ile 1:1.
- **Google arama kayıtları:** `google_ads_aramalar` Ads betiğinden gelir (callView): reklamdaki "Ara" düğmesiyle Google yönlendirme numarasından geçen aramalar; telefon kaydı değil. Süre ve durum (RECEIVED/MISSED) Google'dan gelir.
  - `rkAramaGrupla`: 2 dk içindeki art arda denemeler tek arama sayılır (31.10'daki 9 kayıt = 2 arama). `rkTopla.arama` / `cevapsiz` gruplanmış sayıyı kullanır.
- **KPI:** "Kaydedilen reklam araması" (eski adı "Elle girilen arama") dokununca Google Ads süzgeçli kayıt listesini açar.

## 6s2. Sağlık sayfası (26 Kasım 2026)
- **Kime görünür:** yalnız sağlık sahibine. `erp_ayarlar.saglik.sahip` (yoksa `checkin.sahip`) = oturumdaki kullanıcı ise alt bardaki "Sağlık" (`#nav-saglik`) görünür ve `saglik.js` yüklenir (`sglBaslat` → `sglYukle` → `perfScriptYukle('saglik.js?v=N')`; dosya değişince `v` artırılmalı). Diğer hesaplarda dosya hiç inmez.
- **Veri:** Supabase `saglik_*` tabloları (şema `supabase/saglik_sema.sql`). Hepsinde RLS `sadece_sahibi` (`kullanici_id = auth.uid()`), anon kapalı. **Depo herkese açık: depoya hiçbir kişisel sağlık verisi yazılmaz**; ilk veriler ve kişisel kayıtlar yalnız veritabanında.
  - `saglik_ayar` (panel sırası/görünürlük, hedefler, sigara bırakma, takviye listesi), `saglik_olcum` (kilo, bel, tansiyon b/k/nabız, bağlam sabah/akşam/atak), `saglik_gunluk` (gün toplamları: adım, uyku evreleri, dinlenik nabız, kalori ve makrolar; Health Connect buraya yazacak), `saglik_aktivite` (Strava/elle/ev antrenmanı; `rota`, `akis`, `hareketler`, `ikiz_id` = çift kayıt), `saglik_atak`, `saglik_ilac` + `saglik_ilac_alim` (dilim sabah/ogle/aksam/kriz; takviye `secim`), `saglik_tahlil`, `saglik_randevu` (randevu/tetkik/soru), `saglik_giris` (su/kafein aç-tok/öğün), `saglik_sabah`, `saglik_claude` (Claude'un yorumları ve "Claude'a sor" soruları).
- **Sayfa** (`saglik.js`, `window.SGL`): üstte kayan sekmeler Özet · Aktivite · Vücut ve uyku · Kalp ve tansiyon · Ruh hali · İlaçlar · Tahliller ve doktor · Beslenme · Claude; sağ üstte ＋ hızlı kayıt. Özet = 18 panel, "Ana sayfayı düzenle" ile aç/kapat ve sırala. Grafikler saf SVG (hafta/ay/3 ay/yıl; 90 günü aşınca haftalık ortalama).
- **Sabah formu** (tek seferde): uyku kalitesi/süresi, uyanış 1–5, gece atak, sabah ilaçları + takviye seçimi, kahvaltı, aç/tok kahve, aç karnına kilo, sabah tansiyon. Açık uygulamada 09:00–14:59 arası kendiliğinden açılır ("Sonra" ~1 saat susturur); `./?sabah=1` bildirimi formu açar. Sunucu: `push_sunucu_kontrol` 09–14 saat başı `sabah:<tarih>:<saat>` (hedef = sağlık sahibi; metinde ilaç adı yok), doldurulunca bekleyenleri siler, ertesi gün 00:20'den sonra `kacirildi`.
- **Akşam check-in:** "Dün gece nasıl uyudun?" sorusu sabah formuna taşındı. Check-in'e akşam ilaçları onayı eklendi (`SGL.aksamIlacHtml/aksamEksik/aksamKaydet`). ERP'nin check-in analizleri için sabah uyku puanı aynı günün `checkinler.uyku` alanına bellekte işlenir (`SGL.ckUykuBirlestir`).
- **Claude:** analizleri `saglik_claude`'a yazar (tarih, tür, konu, başlık, özet, tam metin); sorular `tur='soru', durum='bekliyor'`, cevap `tur='cevap', soru_id`.
- Sıradaki aşamalar: Health Connect okuyucusu (Android, yeni APK), Strava bağlantısı ve harita, ilaç hatırlatma bildirimleri ("Alındı" düğmeli), yemek sonrası yürüyüş hatırlatması, haftalık Claude raporu, doktor için PDF özeti.

## 6u. Mac uygulaması (4 Kasım 2026)
- `mac-app/` Tauri 2 (Rust). Derleme: `.github/workflows/mac.yml` (macos-14, universal), sürüm `mac-vN` (make_latest: false → Android'in releases/latest denetimi bozulmaz); varlıklar `GunTeknik-Mac.dmg`, `GunTeknik-Mac.app.tar.gz`.
- Ana pencere ERP'yi (gokaysegun.github.io/GunTeknik) açar; `init_betik`: `window.GT_MAC`, dış bağlantılar/`window.open` varsayılan tarayıcıda, blob belgeler geçici HTML dosyası olarak tarayıcıda (yazdırma orada), `window.print` → webview.print. Kapat = gizle, ⌘Q çıkış; Dock tıklaması pencereyi açar.
- ERP: `macAktif/macKaydol/macBaslat/macKartCiz/macGuncelle`; `cihaz_kaydet` ile cihaz anahtarı alınır, `cihaz_ayarla` komutuyla uygulamaya verilir (ayar.json). Web Push Mac'te kapalı.
- Bildirimler: `mac_bildirim_al(p_token,p_son)` 20 sn'de bir; `push_kuyruk.gonderildi > p_son` ve hedef null ya da cihazın kullanıcısı. Cihaz `platform='mac'` olur; `push_tetikle` ve `push_durum` Mac cihazlarını da sayar. Bildirime tıklanıp uygulamaya gelinirse son bildirimin adresine gider (10 dk).
- Menü çubuğu: sol tık `ui/pano.html` (widget'ın aynısı + GTCOIN; `widget_veri` artık `gt{fiyat,once}` da döndürür), sağ tık menü (aç, pano, arama/randevu ekle, güncelleme, Mac açılınca başlat, çıkış). Menü çubuğu yazısı = bugünkü arama sayısı, Dock rozeti = bugün/gecikmiş evrak.
- Kısayollar ⌥⌘A / ⌥⌘R / ⌥⌘G. Güncelleme: `guncelle.rs` GitHub API'den en yüksek `mac-vN`, sha256 (asset digest) doğrulama, .app değişimi betikle + yeniden açılış. İmza: ad-hoc (`signingIdentity "-"`), Apple geliştirici hesabı yok.

## 6t. GTCOIN iğneleri kaldırıldı (3 Kasım 2026)
- 1 dk grafikteki ince uzun mumlar iki kaynaktan: (1) `tik` kaydı 4 saatlik pencerenin en yüksek/düşüğünü taşıyor, dakikalık mumda fitil oluyordu → ERP `gtMumlar` 1 dk'da tik kaydının yüksek/düşüğünü yok sayar; (2) `_gt_dk_isle` sıçramaları (dakikada %0,6 olasılıkla ±%0,5–1,5) + yüksek oynaklık dönemi.
- `_gt_dk_isle`: sıçrama kaldırıldı, dakikalık değişim en fazla ±%0,5, oynaklık kümelenmesi lv ∈ [−0,8; 0,8], fitil en fazla %0,3. Simülasyon: 4 saatlik salınım medyanı %3,75, p90 %5,2.
- Son 3 günün tek dakikalık iğneleri komşularının ortalamasına çekildi, fitiller kırpıldı, tik kayıtlarının pencere yüksek/düşüğü yeniden hesaplandı.

## 6s. Arama sırası (tarama) + arama nöbetçisi servisi (2 Kasım 2026)
- Tanı: 14:02'deki cevaplanmış gelen aramada telefondan hiç PHONE_STATE yayını gelmedi (cihazlar.tani boş) → MIUI uygulama kapalıyken yayını kesiyor.
- `AramaTarama`: arama kaydını `tarandi` zamanından (ilk sefer son 24 saat) itibaren tarar; kurala uyanları (cevaplanmış gelen · kaçırılan/reddedilene 24 saatte geri dönüş; rehber/850/444/8xx-9xx/sabit hat hariç) `gt_arama.kuyruk`a ekler; sıradakini açar (üst katman hilesi + doğrulama + yedek bildirim). Çalıştığı yerler: görüşme bitişi (AramaAlici yayını ve AramaNobetci), MainActivity.onResume, her FCM mesajı. Kaçan arama, uygulama ilk uyandığında sorulur.
- `AramaPenceresi`: `kapat()` aramayı sıradan çıkarır ve aynı pencerede sıradakine geçer; "⏳ Sırada N arama daha"; geri tuşu = atla, kalan varsa bildirim. `acik` bayrağı ikinci pencereyi engeller.
- `AramaNobetci`: ön plan servisi (specialUse), TelephonyCallback/PhoneStateListener ile görüşme bitişi; sessiz "Aramalar izleniyor" bildirimi (kanal arama_nobetci, MIN). Başlatma: uygulama açılışı, BOOT_COMPLETED (`AcilisAlici`), güncelleme sonrası, her PHONE_STATE yayını, FCM. Aynı görüşme iki yerden gelirse `sonBitis` 8 sn kilidi.

## 6r. Geri dönüş araması, anında bildirim, dakikalık pozisyon takibi (2 Kasım 2026)
- Tanı (cihazlar.tani) gösterdi: "yeni arama" aslında RINGING→IDLE (kaçırılan/reddedilen) ve ardından giden arama (geri dönüş) idi; kural yalnız cevaplanan gelen aramada pencere açıyordu.
- `AramaAlici`: giden arama süresi > 0 ve aynı numaradan son 24 saatte gelen/kaçırılan/reddedilen arama varsa (`oncekiGelen`, `son10`) pencere "Geri döndüğün arama" olarak açılır; kayıt zamanı müşterinin ilk aradığı an. Aynı numara için 24 saatte bir (`gt_arama.pencere:<son10>`). Rehber/850/444/sabit hat kuralları aynen geçerli.
- `push-gonder` v6: eylem düğmesi olmayan Android bildirimleri `notification` bloğuyla da gider (kanal hatirlatma) → uygulama kapalı / MIUI uyuttuysa da sistem anında gösterir. Eylemliler yalnız data.
- `push_kuyruk_hemen` (statement trigger): öncelik ≤ 4 ve zamanı gelmiş kayıt eklenince `push_tetikle()` hemen (pg_net) — 5 dk cron beklenmez. Sessiz saat kuralı (23–07, öncelik 0 hariç) aynen.
- `gt-dk` cron her dakika `bet_gt_dk_cron()`: açık pozisyon, bekleyen emir ya da izleyen varsa `_gt_dk_isle()`; likidasyon/TP/SL/limit dakikasında çalışır. (Önceki SL, sayfa açılınca dakikalar tamamlanırken tetiklenmişti.)
- `GTYerel.otomatikBaslat()`: MIUI/Huawei/Oppo/Vivo otomatik başlatma ekranı; ERP Ayarlar → Android'de 🚀 düğmesi.

## 6q. GTCOIN v5: dakikalık canlı fiyat, ×10 ölçek (2 Kasım 2026)
- Bütün fiyatlar ×10 (≈970 ₺/GTC): `bet_gt_fiyat`, `bet_gt_durum.k/temel/hedef/endeks`, işlem fiyatı ×10 ve miktar ÷10, `bet_oyuncular.gt` ÷10, pozisyon giriş/tp/sl ×10, emir limiti ×10, çizimler ×10.
- `_gt_dk_isle()`: 4 saatlik pencerede çapa `capa0 → capa1` (log-doğrusal); endeks = çapa·e^x. x: OU (θ=0,015/dk, yarı ömür ~45 dk), σ=0,18%·e^lv, lv AR(1) (oynaklık kümelenmesi), dakikada %0,6 olasılıkla ±%0,5–1,5 sıçrama, |x| ≤ %8. Prim dakikada 0,8^(1/240) söner. Kayıt `kaynak='dk'`, en fazla 240 dk geriye tamamlar; sonra pozisyon ve limit emir kontrolü. Simülasyon: 4 saatlik salınım medyanı %4,6, p90 %7,2.
- `bet_gt_tik()`: önce dakikaları tamamlar, sonra veriden yeni hedef (`capa1`), `capa0` = o anki çapa, pencere = şimdi..+4 sa; tik kaydı penceredeki en yüksek/düşük ile 4 saatlik mumu kapatır; 14 günden eski dakikalıkları siler.
- `bet_gt_canli()`: izleyen kaydı (`bet_gt_izleyen`) + eksik dakikalar; ERP Bet sayfası açıkken dakika başı +2,5 sn çağırır, artımlı veri çeker, sadece fiyat/istatistik/cüzdan/pozisyon/akış ve grafiğin son mumlarını günceller (girişler bozulmaz). İşlem fonksiyonları başta `_gt_dk_isle()` çağırır.
- Grafik: 1 dk (son 24 saat), 4 sa, 1 gün; varsayılan 1 dk.

## 6p. GTCOIN v4: kayma, karekök etki, piyasa görüşü; gösterge ayarları (2 Kasım 2026)
- Açık kapandı: alım baskı eklenmeden önceki fiyattan, satış itilmiş fiyattan gerçekleştiği için büyük al-sat döngüsü kâr ediyordu (5.000 ₺ ≈ +510 ₺). Artık işlem itilen yolun ortalamasından (`fiyat` = ortalama) gerçekleşir.
- `_gt_etki(uid,tutar,yon,prim)`: 0,015·√(tutar/1000)/√(1+7g hacim/20000); kişi başı son 24 saatte net etki (`bet_gt_islem.etki`) ±%5; toplam baskı (prim) ±%5, tikte ×0,8 söner. Test: 1.000 ₺ al-sat −20 ₺, 5.000+2.000 al + hepsini sat −93 ₺.
- Piyasa görüşü `bet_gt_durum.gorus`: `_gt_gorus_hedef()` = 7 günlük kişi başı net akış (yaşla doğrusal azalır), kişi başı ±%4, toplam ±%10; tikte hedefe %25 yaklaşır. Fiyat = temel·(1+prim)·(1+görüş)·(1+dalga); endeks = temel·(1+görüş)·(1+dalga). `_gt_adim` 6 parametreli.
- `_bet_varlik` ve ERP `betVarlik`: GTC ve satış emirleri endeks fiyatından.
- Gösterge ayarları (`GOS_PAR`, `gosAyarHtml`, `gosDegistir`, `gosOpt`): her göstergenin kendi periyot/ortalama alanları; GTCOIN'de `gt_gosterge.par`, ana grafikte `GF.ay.par`. Yerleşik RSI yerine `gosKaydet()` ile kayıtlı RSI: Wilder periyot, yumuşatma, sinyal ortalaması (SMA/EMA), aşırı alım/satım seviye çizgileri; varsayılan 14 · 3 · 9 · EMA · 70 · 30.

## 6o. GTCOIN v3: aramalar, yaklaşan ödemeler, limit emir, ₺ (2 Kasım 2026)
- Grup içi ağırlıklı geometrik ortalama. F: kasa .22, net .20, iş .18, tempo .12, ödeme .12, tahmin .10, alacak .06. T: arama(7g) .30, arama3(3g) .15, dönüşüm .15, tıklama .10, ROAS .10, ajanda .12, teklif .08. Aramalar `arama_takip`, `sonuc <> 'yanlis'`.
- `odeme`: widget `od` listesindeki giden ödemeler 21 gün içinde ağırlık `1 − gün/21` (gecikmiş 1); gelenler ×0,5 düşer. r = (K − yük + 0,5·gelecek)/K, K = kasa+60000. Ödeme yapılınca kasa düşer, yük kalkar → fiyat sıçramaz. `alacak` artık sadece alacak − borç.
- Geçmiş yeni modelle yeniden üretildi (k ölçeği ile şimdiki fiyat korundu).
- Limit emir: `bet_gt_emir` (al: `tutar` ₺ ayrılır; sat: `miktar` GTC + `maliyet` ayrılır). `bet_gt_emir_ver(p_tur,p_limit,p_tutar,p_miktar)`, `bet_gt_emir_iptal(p_id)`, `_gt_emir_isle()` tikte; gerçekleşince sahibine push. En fazla 5 bekleyen. Al/sat iç fonksiyonları `_gt_al_ic`, `_gt_sat_ic`.
- Para birimi ₺ (alan adları `coin` olarak kaldı). Sunucu metinleri ve eski hareket açıklamaları güncellendi. Fiyat "1 GTC = x ₺".
- ERP: "Fiyatı ne belirliyor" kaldırıldı; Spot (Piyasa/Limit, kaydırıcı, fiyat etkisi, yeni ort. maliyet) + Kaldıraç paneli ve Cüzdan paneli (bakiye, GTC, ort. maliyet, K/Z, pozisyon, emirler, toplam varlık, bekleyen/geçmiş emirler). Grafikte bekleyen limit emir çizgileri.

## 6n. Arama penceresi Android 15+ düzeltmesi (2 Kasım 2026)
- Hedef SDK 36: Android 15+ "üstte gösterme" izni olan uygulamanın arka plandan pencere açabilmesi için o an kendi üst katman penceresi ekranda olmalı; yoksa `startActivity` hata vermeden sessizce engelleniyordu (tanı "Pencere açıldı" yazıyordu ama pencere yoktu).
- `AramaAlici.ustundenBaslat`: ana iş parçacığında 1 px görünmez `TYPE_APPLICATION_OVERLAY` katman ekler, 300 ms sonra pencereyi açar, katmanı 3 sn sonra kaldırır.
- Doğrulama: `AramaPenceresi` açılınca `gt_arama.pencereAcildi` yazar; alıcı 4,2 sn bekler, açılmadıysa yedek bildirim (4242) gönderir. Pencere açılınca 4242 iptal edilir. Kilit ekranında da görünür (`setShowWhenLocked`).
- Uzaktan tanı: her `iz()` adımı `cihaz_tani(p_token,p_metin,p_bilgi)` ile `cihazlar.tani`ya da yazılır (son 40; sdk, model, üst katman izni). Sorgu: `select tani from cihazlar`.

## 6m. GTCOIN v2: 19 ölçülü fiyat, 4 saatlik tik, kaldıraç (2 Kasım 2026)
- Fiyat modeli `_gt_hesap(gün, widget anlık görüntüsü, taze)`: 4 grup, her grup kendi ölçülerinin geometrik ortalaması; `ham = 100·F^0,45·T^0,25·P^0,15·D^0,15`.
  - F Finans: kasa, 30g net kâr, 30g iş, 7g gelir temposu, alacak−borç−14g ödeme (widget), 30g sonrası kasa tahmini (widget `gt.tahmin30`).
  - T Talep: 7g arama / önceki ort., aramadan işe dönüşüm, 7g reklam tıklaması, ROAS, 7g ajanda, açık teklifler.
  - P Psikoloji: sahibin 7g check-in ruh/stres/umut ortalaması, haftalık iş memnuniyeti, haftalık gelir beklentisi.
  - D Dış: hava (widget `gt.hava` = takvimdeki Open-Meteo günlük en yüksek sıcaklık; 7 günde ≥33° ya da ≤10° gün başına +%3), mevsim katsayısı.
- `bet_gt_tik()` cron `gt-tik` = `0 1,5,9,13,17,21 * * *` (TSİ 00/04/08/12/16/20). `_gt_adim`: temel hedefe %35 yaklaşır, dalga = 0,85·dalga + 0,0045·N (±%6 sınır), prim ×0,8 söner, en az %0,15 hareket; yüksek/düşük fitil. `bet_gt_durum.k` ölçek katsayısı (geçmiş yeniden üretilirken fiyat sürekliliği için).
- Geçmiş 15.07'den itibaren 4 saatlik olarak yeniden üretildi (kaynak `gecmis`); grafikte yalnız 4 sa ve 1 gün var; 04:00 tiki 00–04 mumunu kapatır.
- `endeks` = prim hariç fiyat. Kaldıraç `bet_gt_pozisyon`: long/short, 1–10x, teminat 10–500, en fazla 3 açık. Açılış/kapanış ücreti büyüklüğün ‰1'i, günlük ücret teminatın %1'i (`_gt_poz_kontrol`, tikte). Likidasyon değer ≤ 0; TP/SL tikte kontrol, tetiklenince sadece sahibine push (`hedef`).
- RPC: `bet_gt_poz_ac(p_yon,p_kaldirac,p_teminat,p_tp,p_sl)`, `bet_gt_poz_kapat(p_id)`, `bet_gt_poz_tpsl(p_id,p_tp,p_sl)`. Varlık/şampiyon: `_bet_varlik` = coin + GTCOIN ×0,99 + açık pozisyon değeri.
- ERP: Spot/Kaldıraç sekmesi, "Fiyatı ne belirliyor" 4 grup açılır listesi (`bet_gt_durum.bilesen` {ham, grup, r, deger}), açık pozisyonlar + kapananlar, grafikte giriş/likidasyon/TP/SL çizgileri. `widgetVeri().gt` yeni.
- Özet sayfası gider tahmini kutusu: eksi işareti yok, tutar `#7FB8DC`.

## 6l. Check-in yeniden kuruldu + GTCOIN analiz araçları (2 Kasım 2026)
- **Günlük check-in** (her gün 20:00–24:00, yalnız sahibi = erp_ayarlar.checkin.sahip): ruh, stres, kaygı, keyif (`eglence` sütunu), enerji, uyku (dün gece), yarına umut + "ruh halini en çok ne etkiledi" (`etkenler` text[]) + not. Aynı `checkinler` tablosu; yeni sütunlar ruh/enerji/uyku/umut/etkenler/kacirildi. 02.11 öncesi sabah formatındaki kayıtlar arşiv (ckRuh eski ortalamayı kullanır).
- **Haftalık check-in** (pazar 20:00–24:00, günlükle tek form): `checkin_haftalik` (is_memnun, is_zorluk, gelir_memnun, gider_baski, bekleyen_tutar, bek_is, bek_gelir, bek_gider, en_iyi, en_kotu). "Değdi mi?" harcama soruları buraya taşındı. Formda bu haftanın gerçekleşeni ve geçen pazarki beklenti gösterilir.
- Kayıt: upsert (`on_conflict=kullanici_id,tarih`); form açıldığı günün tarihine yazar, gece 00:15'ten sonra kaydetmez.
- Sunucu (`push_sunucu_kontrol`): 20:00–23:59 her saat başı `ck:<tarih>:<saat>` bildirimi, öncelik 0 (sessiz saatten muaf), `hedef = sahip`. 00:20'den sonra doldurulmayan gün → `kacirildi=true` (günlük ve pazar ise haftalık).
- **Hedefli bildirim**: `push_kuyruk.hedef` (uuid). Edge function `push-gonder` v5: her abonelik/cihaz için yalnız hedefsiz + kendisine hedeflenenleri birleştirip gönderir (cihazlar.kullanici, push_abonelik.kullanici).
- ERP: `ckModalAc` (yalnız pencere açıkken), `./?checkin=1` bildirimi formu açar, açık sayfada 5 dakikada bir kontrol; "Sonra" ~1 saat susturur.
- Analiz (`ckOzetHtml`): son 21 gün şeridi (kaçırılanlar kırmızı), haftanın günlerine göre ruh hali, etkenlere göre ruh hali, günlük ilişkiler (`ckGunlukIliskiler`, ≥14 gün: uyku↔ruh/stres, iş↔enerji/stres/ruh, stres/ruh↔ertesi gün şahsi harcama, umut↔ertesi gün iş/ruh), haftalık tablo, beklenti↔gerçek (`ckBeklentiler`, `ckSapma`), haftalık ilişkiler (`ckIliskiler`, ≥6 hafta). Grafik göstergesi GF_CHECKIN: ruh, stres, kaygı, yarına umut. Yapay zekâ özeti (`ozBolumCheckin`) günlük + haftalık + beklenti–gerçek.
- **GTCOIN grafiği**: 📊 Gösterge (ana: MA/EMA/SMA/BOLL/SAR/BBI/AVP; alt: VOL, MACD, RSI, KDJ, OBV, ROC, TRIX, CCI, WR, BIAS, DMI, MTM, PSY, AO, DMA, BRAR, CR, VR, PVT, EMV — en fazla 4; eksen normal/yüzde/log; tür mum/boş mum/çubuk/alan; localStorage `gt_gosterge`). ✏️ Çiz: ana grafikteki tüm çizim araçları; kişiye özel kayıt `grafik_cizimler.metrik = 'gt:<kullanıcı>'`.

## 6k. Spam, bahis düzeni, GTCOIN (2 Kasım 2026)
- **Arama penceresi** (görüşme sonrası) önce "Bu arama neydi?": 🔒 Özel (hiçbir şey) · 💼 İş (kaynak → sektör → sonuç; rehberde kaynak varsa doğrudan sektöre) · 📛 Spam (`arama_spam` RPC → `reklam_manuel` tip=`spam`, deger 1; yalnızca sayı). Widget'tan açılan elle giriş doğrudan kaynakla başlar.
- ERP: Arama gir penceresinde "📛 Spam aramaydı" düğmesi (`atSpam`); reklam KPI'larında "Spam arama" kutusu; arama takibi kartında yanlış arama kutusunda spam sayısı.
- Bet: A6 "Yarın kaç telefon gelir?" (arama_takip, kanal tel, spam hariç) eklendi; A1, A2, A5, R1, R3, Y3 kaldırıldı → 25 tür (günlük I1 A6 A4, ilk iş F1–F4, haftalık 14, aylık 4).
- **GTCOIN** (Bet sayfasının en üstü): `bet_gt_fiyat` (tikler), `bet_gt_islem`, `bet_gt_durum` (baz/prim/dalga), `bet_oyuncular.gt/gt_maliyet`.
  - Fiyat = temel × (1 + prim) × (1 + dalga). Temel `_gt_temel(_gt_bilesen(bugün), baz)`: 15.07.2026 = 100; geometrik ağırlık kasa(+60.000 kaydırma) %30, 30 gün net kâr (+baz gelir) %25, 30 gün iş (+2) %25, Google Ads getirisi (+1) %20; her oran 0,2–5 arası.
  - Prim: alım +coin/40.000, satış −tutar/40.000, tik başına ×0,985 söner. Dalga: ortalamaya dönen küçük rastgele (σ %0,25, ×0,92). pg_cron `gt-tik` 15 dakikada bir `bet_gt_tik()`.
  - `bet_gt_al(p_coin ≥2)`, `bet_gt_sat(p_miktar)`: %1 komisyon (en az 1 coin), coin defterine `gt_al`/`gt_sat`.
  - Ay şampiyonu ve sıralama: coin + GTCOIN satış değeri (×0,99). Yardım: coin 0 ve GTCOIN değeri < 10.
  - ERP: klinecharts mum/çizgi grafik (15 dk / 1 sa / 4 sa / 1 gün), 24s/7g/30g değişim, cüzdan K/Z, al/sat, "fiyatı ne belirliyor", son işlemler.

## 6j. Widget sadeleşti + Bet oyunu (2 Kasım 2026)
**Widget'lar** (Android): yalnızca iki widget kaldı.
- **Pano** (`w_pano.xml`): 📞 Arama ekle (AramaPenceresi, kaynak → sektör → sonuç) · bugünkü arama sayısı (arama_takip, reklam sayfasına gider) · ↶ son kaydı geri al · Ajanda bugün / 7 gün (takvim) · Evrak bugün (+gecikmiş, kırmızı) / 7 gün (evrak) · 💰 Kasa (özet sayfası) + 👁 gizle/göster. Sektör düğmeleri, telefon/WhatsApp düğmesi ve potansiyel satırı kaldırıldı.
- **Arama ekle** (`w_arama.xml`, 4×1): Arama ekle + sayı + ↶.
- Ajanda, Bugünün Özeti, Kasa, Evrak widget'ları silindi (sınıflar, info xml, manifest, w_kart/w_buyuk/w_satir).

**Bet** (ERP alt menüde en solda, `#page-bet`, `betCiz`): ERP verisine bahis oyunu; hiçbir ERP kaydını değiştirmez.
- Tablolar: `bet_oyuncular` (coin), `bet_hareketler` (coin defteri, `anahtar` tekil), `bet_pazarlar` (bahis), `bet_kuponlar`, `bet_secimler` (kişi başı bahis başına bir seçim), `bet_sezonlar` (ay şampiyonu). RLS: erp_uye() okur; yazma yalnızca RPC.
- Tarayıcıdan çağrılan: `bet_katil()`, `bet_oyna({tutar 1–100, secimler:[{pazar_id, secenek|tahmin}]})` (1–8 seçim, kombine oran çarpılır, en fazla 1000).
- Sunucu (pg_cron `bet-saatlik` her saat :04 → `bet_saatlik()`): `bet_uret()` (yarın: I1 A1 A4 + ilk iş F1–F4; gelecek hafta pzt–paz: K2 K3 I2 I4 X1 G1 G2 G3 X2 A2 A3 A5 R1 R2 R3 Y1 Y2 Y3 Y4; gelecek ay: K1 K4 I3 G4 = 30 tür), `bet_sonuclandir()`, `bet_donem_isle()` (ay başında şampiyon + herkese 1000; coin'i 0 olana haftada bir 100).
- Ölçüm tek yerde: `bet_olc(tur, bas, bit)` → hem geçmiş oran hesabı (`_bet_gecmis`, kasa için `_bet_kasa_degisim`) hem sonuç. Oran = 0,92 / olasılık (Laplace düzeltmeli, 1,05–25). I3 Poisson: tam = 0,46/P(k), ±1 = 0,46/P(k±1).
- Kapanış = dönem başı 00:00; sonuç = dönem sonu + 24 saat (ilk iş türleri: ilk iş gününden 24 saat sonra; 45 gün iş yoksa iade). Kimsenin oynamadığı bahis sonuçlanmaz, silinir. Sonuçlanınca push (`bet:` anahtarı, ./?sayfa=bet).

## 6i. Yapılan iş sayısı (1 Kasım 2026)
- Özet → İşletme Özeti'ne "🧰 Yapılan İş" kartı: dönem (global-month) iş adedi, toplam, bu ay, iş başı ortalama, tahsil bekleyen. Tanım (`isListesi`): her İşletme Geliri işlemi bir iş; İptal hariç, Bekliyor dahil; aynı `projeId`'li işlemler tek iş. Karta dokununca aylık dağılım + iş listesi (`showDashDetay('isAdet')`).

## 6h. Yeni numara kuralı + sayfa düzeni (1 Kasım 2026)
- **AramaAlici**: yalnızca *yeni numara* işlenir. Kaydedilmeyenler: rehberde kayıtlı her numara (GT'li müşteriler dahil), 850 / 444 / 800 / 9xx hatları, şehir alan kodlu sabit hatlar (2xx-3xx-4xx). Cep (5xx) ve yabancı numaralar işlenir. `kurumsalNumara()` sebebi tanı satırına yazar.
- Reklam sayfası sırası: KPI → ana grafik → arama takibi → müşteri kazanımı → gün ve saat → (aylık | kanal) → (sektör | Google aramaları) → (terimler | kelimeler) → (bütçe | konum) → kampanyalar.
- Arama takibi içinde: ısı haritası → aylara göre → görüşme süresi → kıyas → neden olmadı.
- Özet sayfası reklam kutusu: bu ayın harcama / gösterim / tıklama / elle arama; uyarılar tek satır ve küçük; kutu rengi sabit hardal (`r-hardal`). Gider tahmini kutusu sabit cam mavisi (`r-cam`), değerler kırmızı kalır.

## 6g. Arama takibi kartı + analiz (1 Kasım 2026)
- Kart reklam sayfasının döneminden bağımsız: kendi dönem seçici (Bu ay / 30 / 90 / Tümü / Reklam dönemi; `AT.donem`, localStorage `at_donem`, varsayılan Tümü). `atYukle` artık tarih sınırı olmadan tüm kayıtları çeker.
- Analizler: 9 KPI (önceki döneme fark), sonuca göre yığılı trend grafiği (Chart.js, gün/hafta/ay kovası, dönüşüm % çizgisi, Google'ın saydığı reklam araması kesikli çizgi), arama hunisi, kaynak/sektör sonuç çubukları (dokununca liste süzülür), sektör × kaynak matrisi, gün × saat ısı haritası + saat çubukları, neden olmadı, ortalama görüşme süresi, önceki dönemle kıyas tablosu, aylık tablo (Ads arama/iş başı maliyet).
- Saati bilinmeyen kayıt = elle girilmiş ve tam 12:00:00 (`atSaatYok`) → saat analizine katılmaz, listede "saat yok".
- "Takipteki potansiyel müşteriler" listesi ve 3 gün sonra soran `takip:` bildirimi kaldırıldı (push_sunucu_kontrol'dan çıkarıldı). Potansiyel sonucu kaydedilmeye devam eder.
- Son 20 arama (tüm tarihler) + "📋 Tüm liste" düğmesi.
- Arama gir: tarih + saat (bugün → şu an, geçmiş gün → 12:00), düzenlemede tarih/saat değişebilir (`arama_guncelle` `zaman` alır, gün değişirse reklam eşlemesi yenilenir). "4 · Arama adedi" (1–30): `arama_kaydet` `adet` kadar ayrı kayıt açar, `idler` döner.
- Eski hata: geçmiş gün kayıtları `T12:00:00` UTC olarak yazılıp 15:00 görünüyordu; düzeltildi ve mevcut 8 kayıt 12:00 TSİ'ye çekildi.

## 6f. Arama algılama tanısı + Google "bağlanmadı" uyarısı (1 Kasım 2026)
- **AramaAlici** her adımı `gt_arama` prefs'e yazar (`sonOlay`, `sonSonuc`): "Telefon durumu alındı", "Arama kaydı izni yok", "Cihaz kaydı yok", "Giden arama", "Cevapsız/reddedilen", "0 sn", "Rehberde özel kayıt", "Pencere açıldı", "Üstte gösterme izni yok — bildirim gönderildi"… Arama kaydı geç yazılan telefonlar için 4 deneme (~6.5 sn).
- `izinDurum` artık `aramaSonZaman`, `aramaSonuc`, `pil` (pil kısıtlamasından muaf mı), `uretici` döndürür; yeni yöntemler `pilIzni` (REQUEST_IGNORE_BATTERY_OPTIMIZATIONS) ve `uygulamaAyarlari` (Xiaomi vb. otomatik başlat için).
- ERP → Ayarlar → Android kartı: "Son arama algılama" satırı + 🔋 Pil izni / ⚙️ Uygulama ayarları düğmeleri (yalnız yeni sürümde görünür).
- **push_sunucu_kontrol**: son 24 saatte Google'ın MISSED kaydettiği, aynı kampanyada 3 dk içinde RECEIVED olmayan arama grubu (2 dk içindeki tekrarlar tek arama) → `gkacan:<arama_id>` bildirimi (öncelik 2). Google verisi saatlik geldiği için uyarı en geç ~1 saat gecikir.
- Reklam KPI'si "Kaydedilen reklam araması (dönem)" adını aldı; dokununca liste aynı dönem + Google Ads süzgeciyle açılır (`atListeAc({donem:'ozel',bas,bit,…})`). Arama takibindeki düğme "tüm zamanlar, N kayıt" der. `atListeAc()` her açılışta süzgeci sıfırlar.

## 6c. Tek arama kaydı (1 Kasım 2026)
- Eski hızlı sayaç ("Arama gir" → yalnızca `reklam_manuel` +1) kaldırıldı.
- **ERP:** `rkAramaGirAc(tarih)` artık `atEkleAc(null,null,{tarih})` açıyor. Buna reklam sayfası, özet şeridi, bildirimdeki `?arama=` ve kısayol dahil. Eski pencere `rkAramaGirAcEski` adıyla duruyor ama kullanılmıyor.
- **ERP formu:**
  - Tarih seçimi (Bugün / Dün / girilmemiş günler) ve kanal
  - Kaynak, sektör, sonuç (+ sebep), isteğe bağlı kişi ve not
  - O günün kayıtları
  - "📵 reklamdan hiç arama gelmedi" (`rkAgYok`)
  - "Kaydet + yeni" düğmesi
- **Reklam sayıları:** Hâlâ `reklam_manuel`'den hesaplanıyor; `kaynak=reklam` kayıtları buraya otomatik yazılıyor.
- **Android widget'ları:** Sektör kutuları bugünkü tüm aramaları gösteriyor (`widget_veri.arama.tum_sektor`). Kutulara, başlığa ya da "+ Arama kaydet"e dokununca `AramaPenceresi` adım adım açılıyor: kaynak → sektör → sonuç (→ sebep), son seçimde otomatik kayıt. Numara ve kişi sorulmuyor.
- **Görüşme sonrası pencere:** Aynı adım adım akışı kullanıyor, numara görüşmeden otomatik alınıyor.

## 6a. Google girişi uygulamada (1 Kasım 2026)
- WebView'da Google'ın açılır pencereli girişi (GIS token client) çalışmıyor: hesap seçilince beyaz sayfada kalıyor.
- Uygulamada `gtToken` (Takvim) ve `googleTokenAl` (Rehber), `andGoogleToken` → yerel `googleYetki` üzerinden telefonun Google hesabıyla yetki alıyor (play-services-auth, AuthorizationClient).
- Bunun için Google Cloud'da (web istemcisi 341229493021 ile aynı proje) **Android OAuth istemcisi** gerekli: paket `com.gunteknik.erp`, SHA-1 `68:AF:5C:8A:73:79:E5:E9:C5:A0:B5:8B:09:5A:FB:B8:3B:38:D6:EA` (sürüm imza anahtarı).

## 6b. Güvenlik (1 Kasım 2026)
- **Tablolar:** Anonim (anon) erişim kapatıldı. Tablolar yalnızca `erp_uyeler` listesindeki giriş yapmış kullanıcılara açık (`erp_uye()`, politika `erp_uye_hepsi` / `erp_uye_okur`). Listede şu an 3 hesap var (auth.users'tan). **Yeni kullanıcı eklenince `erp_uyeler`'e de eklenmeli.**
- **Açık bırakılanlar:** yok. `villa_*` tabloları ve `sistem_ayarlar` 20 Kasım 2026'da kapatıldı (bkz. 6z). Boş `villa-files` deposu duruyor (kullanılmıyor).
- **Teklif onayı:** Müşteri artık `teklif_onay_getir(p_token)` / `teklif_onayla(p_token,p_isim)` RPC'leriyle onaylıyor (onay.html ve ERP'deki eski satır içi sayfa güncellendi).
- **RPC'ler:** `auth.uid() is null` denetimleri `erp_uye()` oldu. `push_teslim_al`, `push_tetikle` ve `push_sunucu_kontrol` dışarıdan çağrılamaz.
- **Görünüm:** `google_ads_grup_gunluk` artık `security_invoker`.

## 6z. Villa & Otel (20 Kasım 2026)
- **Yer:** ERP içinde sayfa `page-villa` (`goPage('villa')`, menüde "Villa"). `villa.html` artık yalnız iki iş yapar: `?rapor=TOKEN` → müşteri raporu (RPC `villa_rapor_getir`, `sandbox` iframe, betik çalışmaz); diğer her açılış → `index.html?sayfa=villa`.
- **Tablolar** (hepsi `erp_uye_hepsi`, anon kapalı, `erp_degisim_t` tetikleyicili): `villa_oteller` (+ `anlasma_tipi` sabit_tl/sabit_doviz/degisken, `aktif`, `baslangic`, `ziyaret_baslangic`, `ziyaret_saat`, `adres_id`; kişi silinince SET NULL), `villa_hareketler` (tur tahsilat/ekstra/harcama · `donem` YYYY-MM · tahsilatta `aylik/ekstra/malzeme` kırılımı · `para_birimi/kur` · `yansit` · `islem_id` → islemler SET NULL · `aktarim` yeni/bagla/kayit), `villa_ziyaretler` (tip plan/ekstra/acil, durum yapildi/atlandi; planlı gün başına tek satır), `villa_gorevler` (+ `son_yapilma`), `villa_notlar`, `villa_raporlar` (+ `dil`, `donem`; villa silinince CASCADE). `sirket_evraklar.villa_id/villa_mod` (odeme/hatirlatma), `projeler.villa_id`, `teklifler.villa_id`. Eski boş tablolar (villa_hizmetler, villa_odemeler, villa_harcamalar, villa_evraklar, villa_evrak_odemeler, villa_acil_cagri, villa_ekler) silindi.
- **Dönem motoru** (`vlDurum`): ödeme aralığı `odeme_periyot_bas/bit` (ayı aşabilir, ör. 28–5). Aylık ücret dönem başına (değişken: son 3 aylık ödemenin ortalaması; sabit döviz: tutar × güncel kur). Ekstra iş ve yansıtılan harcamalar (+ "ödeme" modundaki villa evrak ödemeleri) ödenene kadar sonraki döneme devreder, fazla ödeme devretmez. Bir tarihin dönemi `vlTarihDonem` (son günü o tarihten sonraki ilk dönem). Son günden sonra ödenmemiş tutar → Hesaplar'da sanal "bize borçlu" satırı (`vlHesapSatirlari`, işlem oluşturmaz) ve `calcFinans().alacakTop`.
- **ERP aktarımı:** her ödeme/harcamada zorunlu seçim: yeni işlem (tahsilat → İşletme Geliri + `islem_kalemleri` aylık/ekstra/malzeme, malzeme `malzeme_tutar`'a; harcama → İşletme Gideri) · mevcut işleme bağla (`vlAdaylar`, aynı tutar ±5 gün mükerrer uyarısı) · sadece villa kaydı. Düzenlemede "işlemi de güncelle", silmede "işlemle birlikte sil" sorulur. İşlemler sayfasında villa sahibine (gelir) ya da villa alışlarında kullanılan firmaya (gider) işlem girilirken `#mi-villa-kutu` hatırlatması; bağlı işlem silinirken villa kaydı sorulur.
- **Diğer bağlantılar:** proje/teklif müşteri seçicisinde "🏡 Villa / Otel" (`vlAcListe`, değer `v<id>`); kasa tahmini iş hattına villa ödemeleri (`vlIsHatti`), villaya bağlı gelirler `proj` akışında; takvimde planlı ziyaretler (🏡 Villa düğmesi, `vlTkOlay`); telefon bildirimleri (ödeme dönemi başı/son gün/gecikme, ziyaret sabahı), açılış uyarısı, bildirim merkezi (`🏡` önekli).
- **Rapor:** aylık, Türkçe/İngilizce (`VL_DIL`), görsel (html2canvas, 540 px) · link (`villa_raporlar`, 36 hane token) · yazdır. İç notlar (villa, ziyaret, hareket notları) rapora ve mesaja hiç girmez.
- **Geçmiş:** İlk villanın Ağustos–Ekim işlemleri tahsilat olarak bağlandı (kırılım `islem_kalemleri`nden), kalemlerdeki işçilikler ekstra iş olarak, villa notlu giderler harcama olarak (benzin "yansıtılmaz"). Dönemler 30 Aralık'ta düzeltildi: ödeme, alındığı ayın ödemesidir (bkz. 6af).

## 6y. Fiş sayfası (11 Kasım 2026)
- **Liste** (`fisListe`): işletme gelirleri (şahsi gelir ve borç/kredi/hak ediş hareketleri hariç; taksit grupları tek fiş) + tamamlanmış ama ödemesi kayda geçmemiş projeler (`projeFisToplam` − bağlı gelirler). Arama, filtre (Tümü/Ödendi/Bekleniyor/Proje), işlem ve proje detayında "🧾 Fiş".
- **Model** (`fisModel`): kalemler `islem_kalemleri`nden; yoksa (tutar proje toplamına denkse) `proje_iscilikler`/`proje_malzemeler`/teklif; yoksa işçilik + malzeme tutarı. Kalem toplamı tutmazsa "Ek işçilik"/"İndirim" fark satırı. Adres: proje → rehber ana adresi.
- **Şablonlar:** `fisYaziciHtml` (Brother QL-600, 62 mm, siyah-beyaz; yazdırırken `body.fis-yazdir`, yalnız `#irs-print-area` basılır — telefonda gizli), `fisMusteriHtml` (540 px, html2canvas ×2 → PNG; pembe/turkuaz, az hardal/buz mavisi). Logo `FIS_LOGO` çokgenleri canvas'a çizilir; yorum QR'ı qrcodejs. Mesaj `fisMesaj` (ödendi: garanti + yorum linki; bekliyor: kalan + IBAN). Firma bilgilerine IBAN alıcı adı, slogan, garanti, yorum linki, teşekkür notu eklendi.
- **Gönderim:** Android `GTYerel.whatsappGonder` (cache/fis + FileProvider, ACTION_SEND, `jid` ile müşterinin sohbeti; iki WhatsApp varsa seçim `gt_wa_paket`), `whatsappDurum`. Mac `gorsel_panoya` / `gorsel_kaydet` (Swift `macos/Pano.swift`, NSPasteboard PNG+TIFF) + `whatsapp://send`. Tarayıcı: panoya kopyala + wa.me.

## 6x. Kasım 11 düzeltmeleri (2)
- **Pencere katmanı:** `openModal` pencereyi önce `document.body`'ye taşır (#app içindeki pencereler kendi yığın bağlamında kalıp silme onayını altta bırakıyordu).
- **Proje:** silme hatası `proje_iscilikler` FK'sinin NO ACTION olmasıydı → `ON DELETE CASCADE` (migration `proje_iscilikler_fk_cascade`). Yeni/düzenle penceresinde "Kim için?" (Müşteri/Firma/Kurum/Şahıs → `proje-kisi-kat`, `acGetKisiler` filtresi). Adres isteğe bağlı: boşsa rehberdeki ana adres gösterilir (`projeAdresMetin`), "Adresi değiştir" ile `projeler.adres`e projeye özel adres yazılır.
- **Hesaplar:** aktif `banka_kredileri` satırları cariye girer (`cariFinansmanSatirlari`): borç verme = bize borçlu, borç alma = biz borçluyuz (listede), banka kredisi yalnız toplamda. Kredi paneli alacak/borç ayrı.
- **Üst çubuk ↻** (`ustYenile`): sessiz `loadDB` + arama takip + reklam + `renderAll`.
- **Reklam:** "Bu Ay" (1'inden bugüne, geçen ayın aynı günleriyle kıyas, ay sonu tahmini) ve "Geçen Ay"; seçim `rk_donem_v1`. Sıcaklık katmanında her noktada hava ikonu (`rkHavaEklenti`, veri `GF_HAVA.det` = takvimdeki hava). Yeni kart "Hava ve reklam" (`rkHavaKartHtml`: gök durumu / sıcaklık bandına göre tık-arama-iş, önümüzdeki 7 gün), gün ayrıntısında ve yapay zekâ özetinde hava.

## 6w. Kasım 11 paketi
- **Anlık eşitleme:** `erp_degisim` tablosu (tablo başına tek satır; statement tetikleyicileri, kaynak = JWT session_id) + `supabase_realtime` yayını. ERP `esKur()` kendi WebSocket istemcisiyle (Phoenix vsn 1.0.0) dinler, başka oturumdan gelen değişiklikte `loadDB({sessiz:true})`. Yedek: odak/görünürlükte `erp_degisim_son()`.
- **Giriş:** açılış ekranı (`#acilis-ekrani`), jeton süresi cihazda (`jetonBilgi`), rol önbelleği `gt_rol`. 30 dk kullanılmayınca kilit (`kilitIzle`); Android `GTYerel.parmakDurum/parmakDogrula` (androidx.biometric), Mac `parmak_durum/parmak_dogrula` (Swift `macos/ParmakIzi.swift`, LocalAuthentication).
- **Google kalıcı izin:** edge function `google-yetki` (baslat/kod/token/durum/kes), `google_baglanti` tablosu (yalnız service role), dönüş sayfası `google-donus.html`, gizlilik `gizlilik.html`. Gizli: `GOOGLE_CLIENT_SECRET`. Takvim eşitleme izi `takvim.google_hash`.
- **Sayfalar:** teklif (no, KDV/indirim, şablon, red nedeni, işleme dönüştürme bağı `islemler.teklif_id`), proje (aşamalar/ilerleme, randevular, zaman çizelgesi, iş öncesi/sonrası `ekler.etiket`), hesaplar (tüm zaman bakiye, yaşlandırma, ekstre), stok (hareketler, ±, değer), fiyatlar (bölge katsayısı, toplu zam, geçmiş işler, müşteri listesi), vergi (faturalar artık yükleniyor, tevkifat/istisna/iade, son günler, verildi/ödendi), personel (iş türüne göre oran, döküm, izinler, ödeme yöntemi). Firma bilgileri `erp_ayarlar.firma`.

## 6v. Randevu alarmları (9 Kasım 2026)
- ERP `widgetAlarmlar()` → widget anlık görüntüsüne `al[]` (14 gün, planlanmış tüm randevular): `{i:"id|gün|tur", z(ms), tur: once|an|gun, h(dk), b, k, tel, ad, yol, g, s, d}`.
  Saatli: hatırlatma kadar önce (`once`) + randevu anında (`an`); saatsiz: 09:00 (`gun`) + hatırlatma kadar önce.
- Google Takvim'e de iki "popup" hatırlatma gider (önce + 0 dk). Google API'de alarm türü yok.
- Android: `Veri.yenile` → `Alarmci.esitle` (setAlarmClock; kaldırılan randevunun alarmı iptal) · `AlarmAlici` → `AlarmCalar` (ön plan servisi, USAGE_ALARM sesi + titreşim, 3 dk sonra susar → "kaçırılan alarm") · `AlarmEkrani` (kilit ekranında tam ekran: Kapat / 5 dk ertele / Ara / Yol tarifi / Ajanda).
  Açılışta ve güncellemede `Alarmci.yeniden`. İzinler: USE_EXACT_ALARM, USE_FULL_SCREEN_INTENT. ERP ayar kartında "⏰ Alarm dene" / "⏰ Alarm ayarı".
- Mac: `alarm_bak` 15 sn'de bir aynı listeye bakar → sesli bildirim (Glass) + Dock simgesi zıplar.

## 6u. Mac masaüstü araçları (4 Kasım 2026)
- `mac-app/widget` (WidgetKit, Swift) CI'da xcodegen + xcodebuild (Xcode 16) ile derlenir, `GunTeknik.app/Contents/PlugIns` içine konup ad-hoc imzalanır.
- Paket adı ASCII olmalı (`GunTeknik.app`): "ü"lü klasör adında macOS aracı bulamıyordu ("not found in LS database"). Görünen ad Info.plist'te "Gün Teknik".
- Uygulama widget.json'u `~/Library/Application Support/com.gunteknik.mac/` altına yazar; araç sandbox istisnasıyla okur, eskiyse kendisi de tazeler.

## 7. Bekleyen küçük işler (kullanıcı tarafı)
- Supabase → Authentication → Sign In / Providers → "Allow new users to sign up" kapatılmalı (yabancı kayıt olsa da erp_uyeler'de olmadığı için veri göremez; yine de kapalı olması iyi).
- Google Maps anahtarına `https://gokaysegun.github.io/*` yönlendiren kısıtlaması eklenmeli (ERP'deki anahtar, RefererNotAllowedMapError).
- Depodan eski dosyalar silinebilir: `deprem.html`, `evrak.html`, eski Google Ads workflow'ları.
- İsteğe bağlı: `google.maps.Marker` → `AdvancedMarkerElement` (Map ID gerekir).

## 6aa. Sahibe özel bildirimler ve telefon denetimi (1 Aralık 2026)
- Kural (Gökay): **evrak** bildirimleri/bilgileri, **arama denetimi**, **sağlık** ve **günlük check-in** yalnız ERP sahibine; telefon/arama denetimi yalnız onun telefonunda (aramaları yalnız o alıyor).
- Sahip: `erp_sahip()` = `erp_ayarlar.checkin.sahip` (yoksa `saglik.sahip`). Yardımcılar: `_sahip_mi(p_token)` (cihaz yoksa oturum), `_arama_cihaz_izin(p_token)` (ERP oturumu ya da sahibin cihazı), `_push_hedef('sahip'|'ben')`.
- Sunucu: `push_sunucu_kontrol` → `arama:`, `arama2:`, `gkacan:` ve evrak sistem bildirimleri (`konu='evrak'` ya da 📄) `hedef = sahip`. `push_planla` → `evrak:%` anahtarları her zaman sahibe; `push_ekle`/`push_planla` `hedef:'sahip'|'ben'` kabul eder. `push_test` yalnız deneyene.
- Telefondan arama RPC'leri (`arama_kaydet/guncelle/sil/spam/kisi_bul`, `push_arama_yok`) yalnız sahibin cihaz anahtarıyla; ERP içinden elle giriş herkese açık.
- `widget_veri`: sahip olmayan cihazda `snap.od` içinden `tur='evrak'` çıkarılır.
- ERP: `erpSahipMi()` (null = bilinmiyor) / `erpSahipKontrol()`; zil listesi (`bildirimEvrakMi`) ve açılış "Yaklaşan Vadeler" penceresinde şirket evrakı yalnız sahibine (villa ödemeleri herkese); reklam "cevapsız arama" uyarısı yalnız sahibine; özet şeridindeki "arama girilmedi" düğmesi sahip dışında gizli; Android kartında arama satırları sahip dışında gizli.
- Android (yeni APK): `Ayar.aramaDurum` (`acik`/`kapali`/null). ERP `andKaydol`'da `aramaDenetim({acik})` çağırır. Kapalıysa `AramaAlici`, `AramaTarama`, `AramaNobetci` çalışmaz, kuyruk temizlenir; telefon/arama kaydı/rehber izinleri ve "üstte göster" yalnız açıkken istenir (null iken yalnız bildirim izni).

## 6ab. Site trafiği: bot ayıklama, tekrar gelen, derinlik, arama eşleştirme, şüpheli reklam (28 Aralık 2026)
- **Sınıf** `web_olaylar.sinif`: `insan` | `bekliyor` | `bot` | `google`. Raporlar (`web_trafik`, `web_trafik_canli`, `web_trafik_rapor`) yalnız `web_olaylar_i` görünümünü (sinif='insan') okur.
- Giriş: reklamdan (gclid/gbraid/wbraid) → hemen `insan`; diğerleri `bekliyor`, sitede ilk insan hareketi (dokunma, kaydırma, tıklama, fare >60 px, tuş) gelince `web_olay({tur:'hareket'})` ile `insan` olur ve "👀 Ziyaret"/"🧮 Hesap" bildirimi o an gider. 30 dk'dan eski `bekliyor` = bot sayılır (ayrıca işlenmez).
- Arama / WhatsApp / Fiyat / form tıklamaları her zaman `insan` (bot kimliği değilse) ve oturumdaki bekleyen girişleri de `insan` yapar; tıklama bildirimleri eskisi gibi anında.
- Sunucu istek başlıklarını okur (`request.headers`: user-agent, cf-connecting-ip, cf-ipcountry). Google: tarayıcı kimliği ya da IP `web_google_ip` (tur `tarayici` = Google crawler/fetcher listeleri → her zaman google; `google` = goog.json → yalnız hareketsizse). Liste haftalık: `web_google_ip_iste()` (pazartesi 03:17) + `web_google_ip_isle()` (03:27), pg_net ile.
- Ek sütunlar: `ziyaretci` (cihazda localStorage `gt-z`), `ziyaret_no` (kaçıncı ziyaret; `_web_giris_insan`), `hareket`, `derinlik` (%), `bolumler` (ust, hizmetler, fiyat, bolge, marka, neden, yorumlar, sss, teklif, iletisim, diger, urun, detay), `ip` (yalnız reklam girişlerinde), `ua`, `ulke`, `arama_id`. IP ve ua 30 gün sonra silinir (`web-ip-temizlik`).
- Şüpheli reklam: aynı IP'den 24 saatte 3+ reklam girişi (yoksa aynı cihazdan) → `wt-supheli-*` bildirimi yalnız sahibine (`erp_sahip()`).
- Arama eşleştirme: `arama_takip` AFTER INSERT → `arama_web_esle(id)`: gelen aramadan 15 dk önce–2 dk sonra arasındaki en yakın sitedeki 📞 tıklaması → `arama_takip.web_olay_id/web_bilgi`, `web_olaylar.arama_id`. ERP arama satırında "🌐 …".
- ERP: `web_trafik_ek(p)` → bot/google toplamı, bekleyen, tekrar, derinlik dağılımı, bölümler, sayfa başı derinlik, eşleşen arama, şüpheli IP listesi. Panelde 🔁 Tekrar gelen, ☎️ Gerçek arama, 📏 Ort. derinlik, 🤖 Bot / 🔍 Google tarama satırı, Sayfa derinliği + Görülen bölümler, ⚠️ Şüpheli reklam (📋 Kopyala).
- Site: ölçüm kodu `gunelektriklima/_build/build.py` → `OLC_JS` (64 landing sayfasına gömülü). Değiştirirken sayfalara da uygula.
- Geriye dönük: 1–28 Aralık arası süresi ölçülmemiş, tıklamasız, reklam dışı 100 giriş `bot` yapıldı; 21 gelen arama sitedeki tıklamayla eşleşti.

## 6ac. Kasa hesapları, transfer, sayım (29 Aralık 2026)
- Ödeme yöntemleri: `Nakit` | `POS` (yalnız gelir) | `Banka` (+`hesap_id`) | `K.Kartı` (yalnız gider: gider sayılır, kasadan düşmez, `kutu.kk` borcunda birikir). Ayrı kredi kartı sistemi (borç ödeme, ekstre) henüz yok; kart alınınca kurulacak. "İBAN", "Kart", "Banka / Havale" artık yok.
- Seçim kodu tek metin: `'Banka:12'` = 12 no'lu banka, `'Banka:0'` = dağıtılmamış. `odeme_yontemi` alanına böyle gönderilir; `kasa_yontem_tg` (islemler, odemeler, yardimci_islemleri, sablonlar, sirket_evrak_odemeler, kredi_odemeleri, villa_hareketler) yöntem + `hesap_id`'ye ayırır, eski adları çevirir, banka seçilmemişse yeni kayda varsayılan bankayı yazar (eski dağıtılmamış kaydın düzenlenmesi varsayılana kaydırmaz).
- Tablolar: `kasa_hesaplar` (bankalar; kaldırılan ve kullanılmış banka `aktif=false`), `kasa_hareketler` (transfer/sayım satırları, işaretli tutar, `grup`). Okuma `erp_uye()`, yazma yalnız RPC ile ve **yalnız ERP sahibi**: `kasa_hesap_kaydet`, `kasa_hesap_sil`, `kasa_transfer` (masraf → gider işlemi), `kasa_sayim`, `kasa_hareket_sil`. `grup` uuid'si tekrar gönderimi zararsız yapar.
- ERP: modül `// KASA:` (`ks*`, `oy*`). `calcFinans().kutu {nakit,pos,banka:{0,id..},kk}`, `topGelir/topGider/topHacim` (Tamamlandı, işletme+şahsi, `KASA_FINANS_ALT` hariç, üstteki döneme uyar). Seçiciler: `oySecHtml` (düğmeli), `oySelectDoldur` / `oySecenek` (liste). Müşteri belgelerinde `oyMusteri()` (banka adı yazılmaz).
- Grafik defteri: transfer/sayım tek olay (`tur:'kasahrk'`, `ic`), gelir/gider ve akışa girmez; sayım kasa çizgisinde sıçrama olarak görünür.
- "Tahsil Et" artık paranın hangi hesaba geldiğini sorar.
- Saatler: `anSaatli(gun, eski)` = seçilen gün + o anın saati (aynı gündeyse eski saat); `yerelDtGiris(t)` = datetime-local değeri. `tarih.slice(0,16)` ve `+'T12:00:00'` KULLANMA (3 saat kayması buradandı). Ay süzgeci `localDateStr(tarih).startsWith(ay)`.
- Dönem seçici: `type="month"` yerine `#ay-btn` + `ayAc()` paneli; değer yine `#global-month`.
- Miktar/adet kutularına `baglatutarInput` uygulanmaz. `parseTutar('12.5')` = 12,5 (önceden 125 okunuyordu).
- Sıra her yerde Banka, Nakit, POS / K.Kartı. İşlem ve cari ödeme formu Banka seçili açılır; giderde son kullanılan banka hazır gelir, gelirde/tahsilatta banka elle seçilmeden kaydedilmez (`oyAlanEksik`; bekleyen işlemde sorulmaz, "Tahsil Et" sorar).

## 6ad. Gider tahmini, "Cebimde kalır", tahmin karnesi (30 Aralık 2026)
- Modül: `// GİDER TAHMİNİ` (`gd*`, `gd30*`). Toplam = **bilinen** (evrak, gecikmiş, kredi/borç taksiti yalnız o ay varsa, maaş, şablon, vadeli, ajanda "Verecek") + **değişken** (geri kalan TÜM giderler). Kategori seçme ekranı kaldırıldı.
- Tek yerden sayma: `gdHaric(i)` → `evrak | finans | sablon | maas | duzeltme | null`. Aktif gider evrakı olan kişiye/kuruma (`sirket_evraklar.kisi_id`) yapılan her ödeme evraktan sayılır, değişkene girmez (Google Ads, Claude, faturalar). `villa_mod='hatirlatma'` evraklar sayılmaz.
- Tempo: `gdHiz(gün, yöntem)` = o güne kadar bilinen kayıtlarla günlük tempo; üstel ağırlık (varsayılan 45 gün), %90'lık dilimin üstü (şu an ~5.500 TL) sınırlanır ve `buyuk` (Olağandışı pay) kutusuna gider. TÜFE ile bugünün parasına çevrilir. 14+ ay veri olunca mevsim katsayısı kendiliğinden girer (`gdMevsimK`).
- Kendini sınama: `gdYontem()` geçmiş haftalarda 30 günü tahmin edip ölçer; en az 12 denemede %15 daha az yanılan yöntem varsa ona geçer. Aralık (low/high) da bu sapmalardan.
- Kutular `GD_KUTU` / `gdKutu(kat,alt)`; bu ay olağan tempoyu %30 aşan kutu `asti`, %70 aşan `cok` (yalnız renk, bildirim yok).
- Grafik: `isC/shC/pers` akışlarının beklentisi aynı `gdHiz`'den (`gfGiderModeli`). Defterde `haric`: `evrak, kredi, finans, duzenli, teksefer` olağan akışa girmez.
- Düzenli gelir: `gfDuzenliGelir()` (alt kategoride kira/maaş geçen, aynı kişiden ≥3 aylık ödeme) → planlı giriş (`tur:'duzenli'`). Bir kerelik büyük şahsi giriş (`gfTekSeferSinir`, en az 15.000 TL) tekrar gelecek sayılmaz.
- `gdAySonu()` = ay sonu / gelecek ay sonu kasa (grafikle aynı motor, 300 senaryo).
- Karne: her ayın ilk 5 gününde `grafik_tahmin_kayitlari` (metrik `gider`, `ozet {ay,toplam,low,high,kutular,kasa}`) kendiliğinden yazılır; önceki aylar `*` ile geriye dönük deneme.
- Yıllık/sezonluk evrak: `evBeklenen(e, hedefGün)` enflasyonla büyütür. Kredi: son taksit kalan borç kadar; taksitten az ödenen ay da ödenmiş sayılır.
- Borç formunda "Bu para kasaya girmedi" (`#mb-kasasiz`): yalnız `banka_kredileri` kaydı açılır, kasa/gelir değişmez. Örnek: kart borcu.
- "Vergi" ölçüsü artık "Harcama" içindeki "harc"ı vergi saymaz. Eski Google Ads / Claude kayıtları Reklam - Pazarlama ve Yazılım / Abonelik'e taşındı.
- Geriye dönük sınama (ay başı, gerçek kayıtlar): Eylül 104b/123b, Ekim 102b/88b, Kasım 86b/76b, Aralık 82b/95b.

## 6ae. Arayan müşteri kartı (30 Aralık 2026)
- Kural (Gökay): yalnız telefonda adı **GT** ile başlayanlar. GT olmayan rehber kişisi (aile vb.) → hiçbir şey. ERP kaydı önce numara, sonra GT kaydının takma adındaki ERP kodu (`fmtKId`, R-0236 = id+99), sonra adla bulunur (`Kartlar.bul`). ERP kişi formunda "Arayınca telefonda müşteri kartı gösterme" (`kisiler.kart_kapali`).
- Rehberde hiç olmayan ama daha önce aramış numara: `arama_takip` bilgisi + "Rehbere kaydet".
- Sunucu: `rehber_kartlari(p_token,p_kisi)`, `gorusme_not_ekle` (kişi notuna `☎ GG.AA.YYYY: …`), `randevu_ekle`, `rehber_kisi_ekle` (numara varsa yeni açmaz). Hepsi `_arama_cihaz_izin` (sahibin cihazı ya da ERP oturumu).
- Android: `MusteriKarti` (PHONE_STATE: AramaAlici manifest yayını + AramaNobetci içinde dinamik alıcı; numaralı ikinci yayın beklenir), `KartMetni` (metin; Android ~10–12 satırda keser, önemli olan üstte), `Kartlar` (telefondaki kopya `files/musteri_kartlari.json`; `Veri.yenile` ile en çok 3 dk'da bir, arama gelince o kişi tazelenir), `KartEkrani` (kilit ekranı üstünde tam kart, not, randevu, yoldayım).
- Kanal `musteri_karti`: sessiz, kilit ekranında tamamı görünür. Görüşme bitince "Ne konuştunuz?" + 10 dk sonra kalkar; cevapsızda "Geri ara" ile kalır. WhatsApp aramaları yakalanamaz.
- ERP → Ayarlar → Android kartı: "Şimdi dene" (`kartDene`), "Kilit ekranı izni" (`kartAyari`). Bildirimden `./?kisi=ID`.
- Google Rehber: `googleKisiGonder` aynı kaydı `kisiler.google_kaynak` → takma ad kodu → ad sırasıyla bulur; ad değişince ikinci kayıt açılmaz. 
- **Rehbere kaydet** (Gökay'ın kararı): telefona hiçbir şey yazılmaz. Düğme ERP'yi `./?yenikisi=1&tel=&kaynak=&ad=` ile açar → `yeniKisiAc` → Yeni Kayıt penceresi dolu gelir → kaydedince `googOnayAc` Google Rehber'e aktarılsın mı diye sorar. Numara ERP'de varsa o kişi açılır. `rehber_kisi_ekle` RPC'si artık kullanılmıyor (yalnız sürüm 33 kullanıyordu).

## 6af. Denetim düzeltmeleri, yedek, dosya güvenliği (30 Aralık 2026)
**Güvenlik**
- `ekler` ve `villa-files` depoları özel. Tabloda kalıcı `/object/public/…` adresi durur; `sbFetch` GET'te `DOSYA_TABLO` satırlarını `dosyaImzala` ile 7 günlük imzalı linke çevirir, yazarken `dosyaKalici` geri çevirir. Uzantı kontrolü `dosyaUzantisi(u)`, depo yolu `dosyaYol(u)`. Ortak dosya (proje → işlem kopyası) `ekDosyaBosaCikti` ile yalnız kimse kullanmıyorsa silinir.
- `teklif_onay_getir` yalnız gösterilecek alanları döner; `durum` `Kapali` / `SuresiDoldu` olabilir. `teklif_onayla` → `tamam | zaten | kapali | suresi_doldu | yok | gecersiz`.
- Anon'un hiçbir tabloda hakkı yok. `erp_degisim` yalnız `erp_uye()`. ERP sahibini başka üye değiştiremez (`_erp_sahip_koru`).
- Bu depo herkese açık: müşteri/personel adı, tutar, e-posta YAZMA.

**Yedek**: `yedekler` tablosu, `_yedek_al(tur)`; cron `erp-yedek` 01:23 UTC; 14 gün + 8 pazartesi + son 10 elle. RPC (yalnız sahip): `yedek_liste`, `yedek_getir(id)`, `yedek_al`. ERP: Ayarlar → Yedekler (`exportData`, `yedekKartCiz`). Geri yükleme düğmesi yok; gerekirse JSON'dan SQL ile.

**Veritabanının kendiliğinden yaptıkları** (ERP'de tekrar yazma)
- `kredi_odemeleri` ekle/değiştir/sil → `banka_kredileri` kalan, ödenen, taksit, durum. Borç ödemesi hep `krediOdemeYaz(k,o,islem)` ile; `banka_kredileri` elle PATCH edilmez.
- `islemler` silinince: hak ediş/ödeme satırları, borç ödemesi, işlemden doğan vergi satırı silinir, stok geri gelir, evrak ödemesi/teklif/ajanda bağı boşalır.
- `islemler.tutar` değişince bağlı evrak ödemesi, personel ödemesi, borç ödemesi aynı tutara gelir.
- `Bekliyor → Tamamlandı`: kişinin bağlanmamış `odemeler` satırları işleme sayılır (`_islem_mahsup`, `odemeler.islem_id`; büyükse bölünür). ERP'de `i.mahsup`; kasaya `tutar − mahsup` girer, bağlı ödeme cari bakiyeye girmez. Önizleme `mahsupOnizle(i)`.

**Para kuralları**
- Borç/kredi hareketi (`finansMi(i)`) gelir ve gidere GİRER (kullanıcı kararı, 30 Aralık akşamı): alınan borç gelir, her ödemesi gider; böylece tüm dönemlerin neti = kasa. `calcFinans().finGiris/finCikis` yalnız "bunun içinde borç" bilgisidir. Günlük akış ortalamalarına (tahmin) girmez, `haric='finans'|'kredi'`. Kasaya girmeden açılan borçta (kart borcu gibi) gelir yazılmaz, ödemeleri gider olur.
- "Toplam Alacak / Verecek" = cari + villa + borçların kalan tamamı (Açık Hesaplar ile aynı).
- Personel bakiyesi yalnız `Hak Edis` − `Avans/Ödeme`. SGK gider işlemidir, alacaktan düşmez. Bordro/maaş detayı `personelAyHesap`.
- Personel payı: yüzde, malzeme hariç tutar üzerinden; varsayılan %25. `hakEdisYaz(islemId, kişiler, tarih, etiket, tarihDeğişti)` satırları eşitler. Kayıtlı tutar yüzdeyle uyuşmuyorsa elle girilmiş sayılır ve korunur. Villa ödeme formunda pay aylık + ekstra üzerinden (`VL.har.pay`, `vlPay*`).
- Proje: `projeAlinan(id)` (ara ödeme + tekliften gelen) düşülür, yalnız kalan yazılır; `teklifIslemeCevir` da öyle.
- Taksit: `ayEkle` (gün taşmaz), `taksitBol` (kuruş son taksitte). Borç hatırlatması `krediDonem(k)`: sıradaki ödenmemiş taksit.
- KDV yalnız işlemden okunur (`vergi_faturalari` elle girilenler için). KDV hatırlatmaları `grafik ayarı vergi.kdv` açıkken; Vergi sayfasındaki kutu.
- Villa ödemesi alındığı ayın ödemesidir (pencere 20–25).

**Diğer**
- Kalem yazımı `kalemleriYaz` (önce yaz, sonra eskiyi sil). Düzenlemede okunamayan bölüm (`_miKalemYuklendi`, `_miPayYuklendi`) kaydedilmez.
- Okunamayan tablo → `okunamadiGoster` şeridi. Ham sunucu hatası `hataYaz` ile çevrilir.
- Evrakta "Bu dönem fatura gelmedi" = 0 tutarlı ödeme satırı, işlem yok.
- Hizmetler: Güvenlik Sistemleri ve Laminat Parke eklendi, İnternet ve Sıhhi Tesisat yeni kayıtta gizli (`islem_kategorileri.aktif=false`), eski kayıtlarda "(arşiv)".
- Altı eski rapor işlevi, eski taksit penceresi, "Bu ay sonu / 3 ay / 6 ay…" kutuları kaldırıldı.
- Mac: WKWebView `<a download>` blob indirmesini iptal eder. ERP'de `GT_MAC` bloğu bu tıklamaları yakalar → `dosya_kaydet(veri,ad)` (İndirilenler, aynı ad varsa `(2)`, Finder'da gösterir). Eski uygulamada "güncelle" uyarısı çıkar. mac-v15 ve sonrası.
