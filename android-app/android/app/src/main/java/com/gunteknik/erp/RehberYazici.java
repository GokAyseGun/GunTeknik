package com.gunteknik.erp;

import android.Manifest;
import android.content.ContentProviderOperation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.provider.ContactsContract;
import android.provider.ContactsContract.CommonDataKinds.Nickname;
import android.provider.ContactsContract.CommonDataKinds.Organization;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import android.provider.ContactsContract.CommonDataKinds.StructuredName;

import androidx.core.content.ContextCompat;

import java.util.ArrayList;

/**
 * Yeni müşteriyi telefon rehberine "GT Ad" olarak yazar. Diğer GT kişilerinin durduğu Google hesabına eklenir,
 * oradan Google Rehber'e kendiliğinden eşitlenir. ERP kodu (R-0236) takma ada yazılır: ERP aynı kaydı bulup günceller.
 */
final class RehberYazici {

    private RehberYazici() {}

    static boolean izinVar(Context c) {
        return ContextCompat.checkSelfPermission(c, Manifest.permission.WRITE_CONTACTS) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean ekle(Context c, String ad, String tel, int erpId) {
        if (!izinVar(c)) return false;
        String varOlan = AramaAlici.rehberAd(c, tel);
        if (varOlan != null && AramaAlici.gtMi(varOlan)) return true;
        String[] h = hesap(c);
        ArrayList<ContentProviderOperation> L = new ArrayList<>();
        L.add(ContentProviderOperation.newInsert(ContactsContract.RawContacts.CONTENT_URI)
            .withValue(ContactsContract.RawContacts.ACCOUNT_TYPE, h == null ? null : h[0])
            .withValue(ContactsContract.RawContacts.ACCOUNT_NAME, h == null ? null : h[1]).build());
        String t = ad.trim();
        int b = t.lastIndexOf(' ');
        L.add(veri(StructuredName.CONTENT_ITEM_TYPE)
            .withValue(StructuredName.GIVEN_NAME, "GT " + (b > 0 ? t.substring(0, b) : t))
            .withValue(StructuredName.FAMILY_NAME, b > 0 ? t.substring(b + 1) : "")
            .withValue(StructuredName.DISPLAY_NAME, "GT " + t).build());
        L.add(veri(Phone.CONTENT_ITEM_TYPE).withValue(Phone.NUMBER, tel).withValue(Phone.TYPE, Phone.TYPE_MOBILE).build());
        L.add(veri(Nickname.CONTENT_ITEM_TYPE).withValue(Nickname.NAME, Kartlar.kod(erpId)).build());
        L.add(veri(Organization.CONTENT_ITEM_TYPE).withValue(Organization.TITLE, "Müşteri").build());
        try {
            c.getContentResolver().applyBatch(ContactsContract.AUTHORITY, L);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private static ContentProviderOperation.Builder veri(String tur) {
        return ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
            .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
            .withValue(ContactsContract.Data.MIMETYPE, tur);
    }

    /** GT kişilerinin durduğu hesap; yoksa ilk Google hesabı; o da yoksa null (telefon) */
    private static String[] hesap(Context c) {
        String[] google = null;
        try (Cursor cur = c.getContentResolver().query(ContactsContract.RawContacts.CONTENT_URI,
                new String[]{ContactsContract.RawContacts.ACCOUNT_TYPE, ContactsContract.RawContacts.ACCOUNT_NAME, ContactsContract.RawContacts.DISPLAY_NAME_PRIMARY},
                ContactsContract.RawContacts.DELETED + "=0", null, ContactsContract.RawContacts._ID + " DESC")) {
            while (cur != null && cur.moveToNext()) {
                String tur = cur.getString(0), ad = cur.getString(1), kisi = cur.getString(2);
                if (tur == null || ad == null || !tur.equals("com.google")) continue;
                if (kisi != null && AramaAlici.gtMi(kisi)) return new String[]{tur, ad};
                if (google == null) google = new String[]{tur, ad};
            }
        } catch (Exception ignored) {}
        return google;
    }

    /** İzin yoksa: telefonun kendi "kişi ekle" ekranı, bilgiler dolu */
    static Intent elle(String ad, String tel) {
        return new Intent(ContactsContract.Intents.Insert.ACTION).setType(ContactsContract.RawContacts.CONTENT_TYPE)
            .putExtra(ContactsContract.Intents.Insert.NAME, "GT " + ad.trim())
            .putExtra(ContactsContract.Intents.Insert.PHONE, tel)
            .putExtra(ContactsContract.Intents.Insert.PHONE_TYPE, Phone.TYPE_MOBILE);
    }
}
