-- Alışveriş listeleri: yalnız kayıtlı ürünlerden ve yalnız sepete basınca oluşur; menü listeye dokunmaz.
-- Sıra: yemek_sema.sql, yemek_ev.sql, yemek_fiyat.sql, bu dosya.

-- Menü artık listeye yazmaz
create or replace function public.yemek_sofra(p_uid uuid, p_bas date) returns int
language plpgsql volatile set search_path = public as $$
declare n int;
begin
  update yemek_plan p set kisi_pors = coalesce((
      select jsonb_object_agg(k->>'id', greatest(0.25, least(3, round(p.porsiyon * (k->>'oran')::numeric * 4) / 4)))
      from yemek_hafta h cross join lateral jsonb_array_elements(coalesce(h.hedef->'kisiler','[]'::jsonb)) k
      where h.kullanici_id = p_uid and h.bas = p_bas and k->'ogunler' ? p.ogun), '{}'::jsonb)
  where p.kullanici_id = p_uid and p.hafta = p_bas and p.kisi_pors is null;
  with r as (
    select p.id, p.tarif_id, coalesce(p.tencere, -p.id) pot, p.pisti, p.tarih, array_position(array['kahvalti','ogle','ara','aksam'], p.ogun) sira,
      case when p.durum in ('planli','yendi') then p.porsiyon else 0 end
        + coalesce((select sum(v::numeric) from jsonb_each_text(p.kisi_pors) e(k,v)), 0) pay
    from yemek_plan p where p.kullanici_id = p_uid and p.hafta = p_bas and p.tarif_id is not null),
  g as (
    select tarif_id, pot, sum(pay) toplam, (array_agg(id order by tarih, sira) filter (where pay > 0))[1] ilk
    from r group by tarif_id, pot having not bool_or(pisti)),
  y as (select r.id, case when r.id = g.ilk then g.toplam else 0 end yeni from r join g using (tarif_id, pot))
  update yemek_plan p set pisir = y.yeni from y where p.id = y.id and p.pisir is distinct from y.yeni;
  get diagnostics n = row_count;
  return n;
end $$;

-- Fiyatı aranacaklar: süren ve gelecek menünün malzemeleri
create or replace function public.yemek_fiyat_eksik(p_uid uuid)
returns table(besin_id bigint, ad text, reyon text, paket_g numeric, adet_g numeric, fiyat numeric, fiyat_kaynak text, fiyat_market text, fiyat_notu text, fiyat_tarih date, durum text)
language sql stable set search_path = public as $$
  with bg as (select (now() at time zone 'Europe/Istanbul')::date g),
  k as (
    select distinct (x->>'b')::bigint b from yemek_plan p join yemek_tarif t on t.id = p.tarif_id cross join lateral jsonb_array_elements(t.malzemeler) x, bg
    where p.kullanici_id = p_uid and p.hafta + 6 >= bg.g and p.pisir > 0)
  select b.id, b.ad, b.reyon, b.paket_g, b.adet_g, b.fiyat, b.fiyat_kaynak, b.fiyat_market, b.fiyat_notu, b.fiyat_tarih,
    case when b.fiyat is null or b.paket_g is null then 'yok' else 'eski' end
  from k join yemek_besin b on b.id = k.b cross join bg
  where b.reyon is distinct from 'İçecek' and (b.fiyat is null or b.paket_g is null or b.fiyat_tarih is null
    or b.fiyat_tarih < bg.g - case b.fiyat_kaynak when 'gercek' then 60 else 7 end)
  order by (b.fiyat is null or b.paket_g is null) desc, b.reyon, b.ad $$;

-- Toplu değişiklikte (liste tamamlama) tek tek kayıt düşülmez: yemek.sessiz
create or replace function public.yemek_depo_sonra() returns trigger language plpgsql security definer set search_path = public as $$
declare d text := case coalesce(new.durum, old.durum) when 'var' then 'var' when 'azaldi' then 'azaldı' else 'yok' end;
begin
  if coalesce(current_setting('yemek.sessiz', true), '') = '1' then return null; end if;
  if tg_op = 'INSERT' then perform yemek_kayit_yaz('depo', new.ad || ' depoya eklendi: ' || d);
  elsif tg_op = 'DELETE' then perform yemek_kayit_yaz('depo', old.ad || ' depodan silindi');
  elsif old.durum is distinct from new.durum then perform yemek_kayit_yaz('depo', new.ad || ': ' || d); end if;
  return null;
end $$;

drop table public.yemek_liste;
drop function public.yemek_liste_esitle();
drop function public.yemek_liste_once();
drop function public.yemek_liste_sonra();
drop function public.yemek_bolum(text,text);

-- Kayıtlı ürün: bölüm, tür ve alınacağı yer
alter table public.yemek_depo rename column market to yer;
alter table public.yemek_depo add column tur text check (length(tur) <= 60);
alter table public.yemek_depo add column yildiz boolean not null default false;  -- sık kullanılan, listede üstte (evin ortak bilgisi)
alter table public.yemek_depo drop constraint yemek_depo_bolum_check;
alter table public.yemek_depo add constraint yemek_depo_bolum_check check (bolum in ('buzdolabi','dondurucu','kiler','ev'));

create table public.yemek_alis (
  id bigint generated always as identity primary key,
  durum text not null default 'acik' check (durum in ('acik','tamam')),
  degisme timestamptz not null default now(),          -- listenin adı bu tarihten gelir
  ekleyen uuid default auth.uid(), created_at timestamptz not null default now(),
  tamamlanma timestamptz, tamamlayan uuid
);
create unique index yemek_alis_tek_acik on public.yemek_alis((true)) where durum = 'acik';
create table public.yemek_alis_urun (
  id bigint generated always as identity primary key,
  liste_id bigint not null references public.yemek_alis(id) on delete cascade,
  depo_id bigint references public.yemek_depo(id) on delete set null,
  ad text not null, bolum text, tur text, yer text not null check (length(yer) between 1 and 60),
  miktar text check (length(miktar) <= 60), marka text check (length(marka) <= 60), notu text check (length(notu) <= 300),
  aciliyet smallint not null default 0 check (aciliyet between 0 and 2),
  alindi boolean not null default false, alan uuid, alinma timestamptz, depo_onceki text,
  ekleyen uuid default auth.uid(), created_at timestamptz not null default now(),
  unique (liste_id, depo_id)
);
create index yemek_alis_urun_depo on public.yemek_alis_urun(depo_id);
alter table public.yemek_alis enable row level security;
alter table public.yemek_alis_urun enable row level security;
revoke all on public.yemek_alis, public.yemek_alis_urun from anon, authenticated;
grant select on public.yemek_alis, public.yemek_alis_urun to authenticated;
grant update (yer, miktar, marka, notu, aciliyet, alindi) on public.yemek_alis_urun to authenticated;
grant delete on public.yemek_alis_urun to authenticated;
create policy uye_okur on public.yemek_alis for select to authenticated using ((select erp_uye()));
create policy uye on public.yemek_alis_urun for all to authenticated using ((select erp_uye())) with check ((select erp_uye()));

create function public.yemek_alis_urun_once() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists(select 1 from yemek_alis where id = old.liste_id and durum = 'tamam') and coalesce(current_setting('yemek.sessiz', true), '') <> '1'
     and not (tg_op = 'UPDATE' and new.depo_id is null and old.depo_id is not null) then   -- ürün kaydı silinince bağ kopar, liste bozulmaz
    raise exception 'Bu liste tamamlandı. Değiştirmek için önce yeniden aç.'; end if;
  if tg_op = 'DELETE' then return old; end if;
  if new.alindi is distinct from old.alindi then new.alan := case when new.alindi then auth.uid() end; new.alinma := case when new.alindi then now() end; end if;
  return new;
end $$;
create trigger yemek_alis_urun_once before update or delete on public.yemek_alis_urun for each row execute function public.yemek_alis_urun_once();

create function public.yemek_alis_urun_sonra() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('yemek.sessiz', true), '') = '1' then return null; end if;
  if tg_op = 'DELETE' then
    perform yemek_kayit_yaz('liste', old.ad || ' listeden çıkarıldı');
    update yemek_alis set degisme = now() where id = old.liste_id;
    delete from yemek_alis l where l.id = old.liste_id and l.durum = 'acik' and not exists(select 1 from yemek_alis_urun u where u.liste_id = l.id);
    return null;
  end if;
  if tg_op = 'INSERT' then perform yemek_kayit_yaz('liste', new.ad || ' listeye eklendi' || case new.aciliyet when 2 then ' (acil)' when 1 then ' (yakında)' else '' end); end if;
  if tg_op = 'INSERT' or (new.yer, new.miktar, new.marka, new.notu, new.aciliyet) is distinct from (old.yer, old.miktar, old.marka, old.notu, old.aciliyet) then
    update yemek_alis set degisme = now() where id = new.liste_id; end if;
  if new.aciliyet = 2 and not new.alindi and (tg_op = 'INSERT' or old.aciliyet is distinct from 2) then
    insert into push_kuyruk(anahtar, zaman, baslik, govde, url, kaynak, oncelik, hedef)
    select 'ymacil:' || new.id || ':' || to_char(now(), 'YYYYMMDDHH24MI') || ':' || u.kullanici, now(), '🛒 Acil: ' || new.ad,
      concat_ws(', ', new.miktar, new.marka, new.yer), './?sayfa=yemek&bolum=alis', 'sunucu', 1, u.kullanici
    from erp_uyeler u where u.kullanici is distinct from auth.uid() on conflict do nothing;
  end if;
  return null;
end $$;
create trigger yemek_alis_urun_sonra after insert or update or delete on public.yemek_alis_urun for each row execute function public.yemek_alis_urun_sonra();

-- Sepet: kayıtlı ürünü açık listeye koyar (liste yoksa açar); listede varsa ayrıntısını günceller
create function public.yemek_sepete(p_depo bigint, p jsonb default '{}'::jsonb) returns bigint language plpgsql security definer set search_path = public as $$
declare d yemek_depo; l bigint; y text := nullif(btrim(coalesce(p->>'yer', '')), '');
begin
  if not erp_uye() then raise exception 'yetki yok'; end if;
  select * into d from yemek_depo where id = p_depo;
  if not found then raise exception 'Ürün bulunamadı'; end if;
  y := coalesce(y, d.yer);
  if y is null then raise exception 'Nereden alınacağını seç'; end if;
  perform pg_advisory_xact_lock(hashtext('yemek_alis'));
  select id into l from yemek_alis where durum = 'acik';
  if l is null then insert into yemek_alis default values returning id into l; end if;
  insert into yemek_alis_urun(liste_id, depo_id, ad, bolum, tur, yer, miktar, marka, notu, aciliyet)
  values (l, d.id, d.ad, d.bolum, d.tur, y, nullif(btrim(p->>'miktar'), ''), nullif(btrim(p->>'marka'), ''), nullif(btrim(p->>'notu'), ''), coalesce((p->>'aciliyet')::int, 0))
  on conflict (liste_id, depo_id) do update set yer = excluded.yer, miktar = excluded.miktar, marka = excluded.marka, notu = excluded.notu, aciliyet = excluded.aciliyet;
  if d.yer is null then update yemek_depo set yer = y where id = d.id; end if;
  return l;
end $$;

-- Tamamlandı: işaretli ürünler depoda "var" olur, işaretsizlerin durumu değişmez
create function public.yemek_alis_tamamla(p_id bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare a int; k int;
begin
  if not erp_uye() then raise exception 'yetki yok'; end if;
  perform pg_advisory_xact_lock(hashtext('yemek_alis'));
  perform 1 from yemek_alis where id = p_id and durum = 'acik' for update;
  if not found then raise exception 'Liste bulunamadı ya da zaten tamamlandı'; end if;
  select count(*) filter (where alindi), count(*) filter (where not alindi) into a, k from yemek_alis_urun where liste_id = p_id;
  if a = 0 then raise exception 'Önce aldığın ürünleri işaretle'; end if;
  perform set_config('yemek.sessiz', '1', true);
  update yemek_alis_urun u set depo_onceki = d.durum from yemek_depo d where d.id = u.depo_id and u.liste_id = p_id and u.alindi;
  update yemek_depo d set durum = 'var', guncelleme = now(), guncelleyen = auth.uid() from yemek_alis_urun u where u.depo_id = d.id and u.liste_id = p_id and u.alindi;
  update yemek_alis set durum = 'tamam', tamamlanma = now(), tamamlayan = auth.uid() where id = p_id;
  perform set_config('yemek.sessiz', '', true);
  perform yemek_kayit_yaz('liste', 'Alışveriş tamamlandı: ' || a || ' ürün alındı' || case when k > 0 then ', ' || k || ' ürün alınmadı' else '' end);
  return jsonb_build_object('alinan', a, 'kalan', k);
end $$;

-- Yeniden aç: depo eski haline döner (arada elle değişen hariç); o sırada başka açık liste varsa bu listeyle birleşir
create function public.yemek_alis_ac(p_id bigint) returns void language plpgsql security definer set search_path = public as $$
declare t timestamptz; b bigint;
begin
  if not erp_uye() then raise exception 'yetki yok'; end if;
  perform pg_advisory_xact_lock(hashtext('yemek_alis'));
  select tamamlanma into t from yemek_alis where id = p_id and durum = 'tamam' for update;
  if not found then raise exception 'Liste bulunamadı ya da zaten açık'; end if;
  select id into b from yemek_alis where durum = 'acik';
  perform set_config('yemek.sessiz', '1', true);
  update yemek_depo d set durum = u.depo_onceki from yemek_alis_urun u where u.depo_id = d.id and u.liste_id = p_id and u.alindi and u.depo_onceki is not null and d.durum = 'var' and d.guncelleme = t;
  update yemek_alis_urun set depo_onceki = null where liste_id = p_id;
  if b is not null then
    update yemek_alis_urun u set liste_id = p_id where u.liste_id = b and not exists(select 1 from yemek_alis_urun e where e.liste_id = p_id and e.depo_id = u.depo_id);
    delete from yemek_alis where id = b;
  end if;
  update yemek_alis set durum = 'acik', tamamlanma = null, tamamlayan = null, degisme = now() where id = p_id;
  perform set_config('yemek.sessiz', '', true);
  perform yemek_kayit_yaz('liste', 'Alışveriş listesi yeniden açıldı');
end $$;

create trigger erp_degisim_t after insert or delete or update on public.yemek_alis for each statement execute function erp_degisim_tetik();
create trigger erp_degisim_t after insert or delete or update on public.yemek_alis_urun for each statement execute function erp_degisim_tetik();

-- Zamanlanmış Claude görevinin talimatı: görev her çalıştığında buradan okur. Yalnız proje yönetimi (postgres/service_role) erişir.
create table public.yemek_talimat (id int primary key check (id = 1), metin text not null, guncelleme timestamptz not null default now());
alter table public.yemek_talimat enable row level security;
revoke all on public.yemek_talimat from anon, authenticated;

revoke all on function public.yemek_sepete(bigint,jsonb), public.yemek_alis_tamamla(bigint), public.yemek_alis_ac(bigint), public.yemek_alis_urun_once(), public.yemek_alis_urun_sonra() from public, anon, authenticated;
grant execute on function public.yemek_sepete(bigint,jsonb), public.yemek_alis_tamamla(bigint), public.yemek_alis_ac(bigint) to authenticated, service_role;

-- Malzeme listesinden ürün kaydederken önerilecek bölüm ve tür (yemek_besin.json sürüm 2)
alter table public.yemek_besin add column bolum text, add column tur text;

-- Toplu ürün silme: kayda tek satır düşer
create or replace function public.yemek_depo_sil(p_idler jsonb) returns integer language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not coalesce(erp_uye(), false) then raise exception 'Yetkin yok'; end if;
  perform set_config('yemek.sessiz', '1', true);
  delete from yemek_depo where id in (select x::bigint from jsonb_array_elements_text(p_idler) x);
  get diagnostics n = row_count;
  perform set_config('yemek.sessiz', '', true);
  if n > 0 then perform yemek_kayit_yaz('depo', n || ' ürün depodan silindi'); end if;
  return n;
end $$;
revoke all on function public.yemek_depo_sil(jsonb) from public, anon;
grant execute on function public.yemek_depo_sil(jsonb) to authenticated;
