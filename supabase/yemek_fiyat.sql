-- Fiyat sistemi: menüde ve listede fiyatsız ürün kalmaz. Sıra: yemek_sema.sql, yemek_ev.sql, bu dosya.
-- fiyat_kaynak: gercek = fişten/elle · tahmin = seçili marketin internet fiyatı · yaklasik = başka market, pazar, hal veya benzer ürün
alter table public.yemek_besin drop constraint yemek_besin_fiyat_kaynak_check;
alter table public.yemek_besin add constraint yemek_besin_fiyat_kaynak_check check (fiyat_kaynak in ('gercek','tahmin','yaklasik'));
alter table public.yemek_besin add column fiyat_notu text check (length(fiyat_notu) <= 200);
alter table public.yemek_istek drop constraint yemek_istek_tur_check;
alter table public.yemek_istek add constraint yemek_istek_tur_check check (tur in ('hafta','degistir','soru','test','fiyat'));
create trigger erp_degisim_t after update on public.yemek_besin for each statement execute function erp_degisim_tetik();

-- Araştırılacak ürünler: süren ve gelecek menünün malzemeleri + bekleyen liste. durum: yok = fiyat boş · eski = tazelenmeli
create function public.yemek_fiyat_eksik(p_uid uuid)
returns table(besin_id bigint, ad text, reyon text, paket_g numeric, adet_g numeric, fiyat numeric, fiyat_kaynak text, fiyat_market text, fiyat_notu text, fiyat_tarih date, durum text)
language sql stable set search_path = public as $$
  with bg as (select (now() at time zone 'Europe/Istanbul')::date g),
  k as (
    select (x->>'b')::bigint b from yemek_plan p join yemek_tarif t on t.id = p.tarif_id cross join lateral jsonb_array_elements(t.malzemeler) x, bg
    where p.kullanici_id = p_uid and p.hafta + 6 >= bg.g and p.pisir > 0
    union select l.besin_id from yemek_liste l where l.durum = 'bekliyor' and l.besin_id is not null)
  select b.id, b.ad, b.reyon, b.paket_g, b.adet_g, b.fiyat, b.fiyat_kaynak, b.fiyat_market, b.fiyat_notu, b.fiyat_tarih,
    case when b.fiyat is null or b.paket_g is null then 'yok' else 'eski' end
  from k join yemek_besin b on b.id = k.b cross join bg
  where b.reyon is distinct from 'İçecek' and (b.fiyat is null or b.paket_g is null or b.fiyat_tarih is null
    or b.fiyat_tarih < bg.g - case b.fiyat_kaynak when 'gercek' then 60 else 7 end)
  order by (b.fiyat is null or b.paket_g is null) desc, b.reyon, b.ad $$;
revoke all on function public.yemek_fiyat_eksik(uuid) from public, anon;
grant execute on function public.yemek_fiyat_eksik(uuid) to authenticated, service_role;

create or replace function public.yemek_istek_bildir() returns trigger language plpgsql security definer set search_path = public as $$
declare eksik text;
begin
  -- Haftalık menü ve fiyat isteği, fiyatsız ürün varken "tamam" olamaz
  if new.durum = 'tamam' and old.durum is distinct from 'tamam' and new.tur in ('hafta','fiyat') then
    select string_agg(e.ad, ', ') into eksik from yemek_fiyat_eksik(new.kullanici_id) e where e.durum = 'yok';
    if eksik is not null then raise exception 'Fiyatı boş ürün var, yaklaşık da olsa fiyat yazmadan istek tamamlanamaz: %', eksik; end if;
  end if;
  if new.durum in ('tamam','hata') and old.durum is distinct from new.durum then
    new.bitti := coalesce(new.bitti, now());
    insert into push_kuyruk(anahtar, zaman, baslik, govde, url, kaynak, oncelik, hedef)
    values ('yemek:'||new.id||':'||new.durum, now(),
      case when new.durum = 'hata' then '🍽️ Yemek isteği tamamlanamadı' when new.tur = 'hafta' then '🍽️ Haftalık menün hazır' when new.tur = 'degistir' then '🔄 Yemek değişikliğin hazır' when new.tur = 'fiyat' then '🏷️ Fiyatlar güncellendi' else '💬 Claude cevap verdi' end,
      'Açmak için dokun.', case when new.tur = 'fiyat' then './?sayfa=yemek&bolum=alis' else './?sayfa=yemek' end, 'sunucu', 1, new.kullanici_id)
    on conflict do nothing;
    if new.durum = 'tamam' and new.tur = 'hafta' then
      insert into push_kuyruk(anahtar, zaman, baslik, govde, url, kaynak, oncelik, hedef)
      select 'yemek:'||new.id||':uye:'||u.kullanici, now(), '🍽️ Yeni haftalık menü hazır', 'Bakıp beğendiklerini işaretleyebilirsin.', './?sayfa=yemek', 'sunucu', 2, u.kullanici
      from erp_uyeler u where u.kullanici <> new.kullanici_id on conflict do nothing;
    end if;
  end if;
  return new;
end $$;

-- Az miktar gerekse de en az 1 paket alınır
create or replace function public.yemek_alisveris(p_uid uuid, p_bas date)
returns table(besin_id bigint, ad text, reyon text, net_g numeric, brut_g numeric, evde boolean, alinacak_g numeric, paket_g numeric, paket int,
  fiyat numeric, fiyat_kaynak text, kullanilan_tl numeric, kasa_tl numeric)
language sql stable set search_path = public as $$
  with i as (
    select (x->>'b')::bigint b, sum((x->>'g')::numeric / t.porsiyon * p.pisir) g, coalesce(sum((x->>'g')::numeric / t.porsiyon * p.pisir) filter (where not p.pisti),0) k
    from yemek_plan p join yemek_tarif t on t.id = p.tarif_id cross join lateral jsonb_array_elements(t.malzemeler) x
    where p.kullanici_id = p_uid and p.hafta = p_bas and p.pisir > 0 group by 1),
  a as (select b.*, i.g net_ihtiyac, i.g/b.net brut, e.evde, case when e.evde then 0 else i.k/b.net end al
    from i join yemek_besin b on b.id = i.b cross join lateral (select yemek_evde(b.id, b.raf_gun, p_bas) evde) e)
  select a.id, a.ad, a.reyon, round(net_ihtiyac), round(brut), a.evde, round(al), a.paket_g,
    case when a.paket_g > 0 then greatest(case when al > 0 then 1 else 0 end, ceil(al/a.paket_g - 0.02))::int end, a.fiyat, a.fiyat_kaynak,
    round(case when a.paket_g > 0 then brut/a.paket_g*a.fiyat end, 2),
    round(case when a.paket_g > 0 then greatest(case when al > 0 then 1 else 0 end, ceil(al/a.paket_g - 0.02))*a.fiyat end, 2)
  from a order by a.reyon, a.ad
$$;
