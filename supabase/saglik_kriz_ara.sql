-- Kriz ilacı (widget'tan atak kaydı): günlük sınıra ek olarak iki tablet arasında en az 2 saat
CREATE OR REPLACE FUNCTION public.saglik_atak_ekle(p_token text, p jsonb)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  u uuid := _saglik_sahip_cihaz(p_token);
  z timestamptz := coalesce(nullif(p->>'zaman','')::timestamptz, now());
  g date := (coalesce(nullif(p->>'zaman','')::timestamptz, now()) at time zone 'Europe/Istanbul')::date;
  ak bigint; ki record; n int; tb int; tk int; nb int; son timestamptz; kriz boolean := coalesce((p->>'kriz_ilac')::boolean, false);
begin
  if u is null then raise exception 'yetkisiz'; end if;
  tb := nullif(p->>'tansiyon_b','')::int; tk := nullif(p->>'tansiyon_k','')::int; nb := nullif(p->>'nabiz','')::int;
  select a.id into ak from saglik_aktivite a
   where a.kullanici_id = u and a.ikiz_id is null
     and z >= a.baslangic - interval '15 minutes'
     and z <= coalesce(a.bitis, a.baslangic + make_interval(secs => coalesce(a.sure_sn, 1800))) + interval '60 minutes'
   order by a.baslangic desc limit 1;
  if kriz then
    select id, coalesce(max_gunluk, 2) mx into ki from saglik_ilac where kullanici_id = u and tur = 'gerektiginde' and aktif order by id limit 1;
    if ki.id is null then kriz := false;
    else
      select count(*) into n from saglik_ilac_alim where kullanici_id = u and ilac_id = ki.id and tarih = g and dilim = 'kriz' and alindi;
      if n >= ki.mx then raise exception 'Kriz ilacı günlük sınırı (%) doldu', ki.mx; end if;
      select max(zaman) into son from saglik_ilac_alim where kullanici_id = u and ilac_id = ki.id and dilim = 'kriz' and alindi and zaman <= z;
      if son is not null and z - son < interval '2 hours' then
        raise exception 'Son tabletten bu yana % dk geçti. En az 2 saat ara ver.', floor(extract(epoch from (z - son)) / 60)::int;
      end if;
    end if;
  end if;
  insert into saglik_atak(kullanici_id, zaman, siddet, sure_dk, belirtiler, tetikleyiciler, durum, tansiyon_b, tansiyon_k, nabiz, iyi_gelen, kriz_ilac, aktivite_id, notu)
  values (u, z, nullif(p->>'siddet','')::int, nullif(p->>'sure_dk','')::int,
          coalesce(array(select jsonb_array_elements_text(p->'belirtiler')), '{}'),
          coalesce(array(select jsonb_array_elements_text(p->'tetikleyiciler')), '{}'),
          nullif(p->>'durum',''), tb, tk, nb, nullif(p->>'iyi_gelen',''), kriz, ak, nullif(p->>'notu',''));
  if kriz then
    insert into saglik_ilac_alim(kullanici_id, ilac_id, tarih, dilim, alindi, zaman) values (u, ki.id, g, 'kriz', true, z);
  end if;
  if tb is not null and tk is not null then
    insert into saglik_olcum(kullanici_id, tur, deger, deger2, deger3, baglam, zaman, kaynak) values (u, 'tansiyon', tb, tk, nb, 'atak', z, 'widget');
  end if;
  return _saglik_widget(u);
end $function$;
