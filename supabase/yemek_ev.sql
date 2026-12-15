-- Yemek modülü, ev ortak kullanımı: depo, alışveriş listesi, canım çekti, beğeni, hareket kaydı.
-- Sahip her şeyi yönetir. Diğer ERP üyeleri (erp_uye) depo ve listeyi tam yetkiyle kullanır; menüyü yalnız
-- yemek_uye_veri() üzerinden görür (kalori hedefi, bütçe, sağlık bilgisi, Claude yazışması gitmez).

do $$ begin if exists(select 1 from public.yemek_dolap) then raise exception 'yemek_dolap boş değil'; end if; end $$;
drop function public.yemek_alisveris(uuid,date);
drop table public.yemek_dolap;
alter table public.yemek_tarif drop column begeni;

create function public.yemek_kucuk(p text) returns text language sql immutable set search_path = public as $$
  select lower(translate(btrim(coalesce(p,'')), 'İIÇŞĞÜÖ', 'iıçşğüö')) $$;

create table public.yemek_depo (
  id bigint generated always as identity primary key,
  ad text not null check (length(btrim(ad)) between 1 and 80),
  bolum text not null check (bolum in ('buzdolabi','dondurucu','kiler')),
  durum text not null default 'var' check (durum in ('var','azaldi','yok')),
  besin_id bigint references public.yemek_besin(id) on delete set null,
  market text, marka text, notu text,
  ekleyen uuid default auth.uid(), guncelleyen uuid default auth.uid(),
  guncelleme timestamptz not null default now(), created_at timestamptz not null default now()
);
create unique index yemek_depo_tek on public.yemek_depo(bolum, public.yemek_kucuk(ad));
create index yemek_depo_besin on public.yemek_depo(besin_id);

create table public.yemek_liste (
  id bigint generated always as identity primary key,
  ad text not null check (length(btrim(ad)) between 1 and 80),
  besin_id bigint references public.yemek_besin(id) on delete set null,
  depo_id bigint references public.yemek_depo(id) on delete set null,
  miktar text check (length(miktar) <= 60), market text check (length(market) <= 60), marka text check (length(marka) <= 60), notu text check (length(notu) <= 300),
  aciliyet smallint not null default 0 check (aciliyet between 0 and 2),   -- 0 normal · 1 yakında · 2 acil
  durum text not null default 'bekliyor' check (durum in ('bekliyor','alindi','iptal')),
  kaynak text not null default 'elle' check (kaynak in ('elle','depo','menu')),
  hafta date, gerekli_g numeric,                                            -- menüden gelen ihtiyaç
  ekleyen uuid default auth.uid(), alan uuid, alinma timestamptz, depo_onceki text,
  created_at timestamptz not null default now()
);
create unique index yemek_liste_besin on public.yemek_liste(besin_id) where durum = 'bekliyor' and besin_id is not null;
create unique index yemek_liste_ad on public.yemek_liste(public.yemek_kucuk(ad)) where durum = 'bekliyor';
create index yemek_liste_depo on public.yemek_liste(depo_id);

create table public.yemek_canim (
  id bigint generated always as identity primary key,
  ekleyen uuid not null default auth.uid(),
  metin text not null check (length(btrim(metin)) between 1 and 120),
  notu text check (length(notu) <= 300),
  durum text not null default 'bekliyor' check (durum in ('bekliyor','menude','yapildi')),
  tarif_id bigint references public.yemek_tarif(id) on delete set null,
  hafta date, zaman timestamptz not null default now()
);
create index yemek_canim_tarif on public.yemek_canim(tarif_id);

create table public.yemek_begeni (
  tarif_id bigint not null references public.yemek_tarif(id) on delete cascade,
  kullanici uuid not null default auth.uid(),
  puan smallint not null check (puan in (-1, 1)),
  notu text check (length(notu) <= 300),
  zaman timestamptz not null default now(),
  primary key (tarif_id, kullanici)
);

create table public.yemek_kayit (
  id bigint generated always as identity primary key,
  zaman timestamptz not null default now(),
  kullanici uuid, tur text not null, metin text not null
);
create index yemek_kayit_z on public.yemek_kayit(zaman desc);

do $$ declare t text; begin
  foreach t in array array['yemek_depo','yemek_liste','yemek_canim','yemek_begeni','yemek_kayit'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
create policy uye on public.yemek_depo for all to authenticated using ((select erp_uye())) with check ((select erp_uye()));
create policy uye on public.yemek_liste for all to authenticated using ((select erp_uye())) with check ((select erp_uye()));
create policy uye_okur on public.yemek_canim for select to authenticated using ((select erp_uye()));
create policy uye_ekler on public.yemek_canim for insert to authenticated with check ((select erp_uye()) and ekleyen = (select auth.uid()));
create policy kendi_degistirir on public.yemek_canim for update to authenticated using ((select erp_uye()) and ((select auth.uid()) = ekleyen or (select auth.uid()) = (select erp_sahip()))) with check ((select erp_uye()) and ((select auth.uid()) = ekleyen or (select auth.uid()) = (select erp_sahip())));
create policy kendi_siler on public.yemek_canim for delete to authenticated using ((select erp_uye()) and ((select auth.uid()) = ekleyen or (select auth.uid()) = (select erp_sahip())));
create policy uye_okur on public.yemek_begeni for select to authenticated using ((select erp_uye()));
create policy kendi_ekler on public.yemek_begeni for insert to authenticated with check ((select erp_uye()) and kullanici = (select auth.uid()));
create policy kendi_degistirir on public.yemek_begeni for update to authenticated using ((select erp_uye()) and kullanici = (select auth.uid())) with check (kullanici = (select auth.uid()));
create policy kendi_siler on public.yemek_begeni for delete to authenticated using ((select erp_uye()) and kullanici = (select auth.uid()));
create policy sahip_okur on public.yemek_kayit for select to authenticated using ((select auth.uid()) = (select erp_sahip()));
revoke insert, update, delete on public.yemek_kayit from authenticated;
create policy uye_okur on public.yemek_tarif for select to authenticated using ((select erp_uye()));
create policy uye_okur on public.yemek_besin for select to authenticated using ((select erp_uye()));

-- ── Depoda var mı: o haftaya taze sayılan "var" kaydı ihtiyacı karşılar
create function public.yemek_evde(p_besin bigint, p_raf int, p_bas date) returns boolean
language sql stable set search_path = public as $$
  select exists(select 1 from yemek_depo d where d.besin_id = p_besin and d.durum = 'var'
    and (d.bolum = 'dondurucu' or p_raf is null or (d.guncelleme at time zone 'Europe/Istanbul')::date >= p_bas - 2
         or (d.guncelleme at time zone 'Europe/Istanbul')::date + p_raf >= p_bas)) $$;

create function public.yemek_bolum(p_ad text, p_reyon text) returns text language sql immutable set search_path = public as $$
  select case when p_ad ilike '%dondurulmuş%' then 'dondurucu' when p_ad in ('Soğan','Patates','Sarımsak','Tatlı patates') then 'kiler'
    when p_reyon in ('Et ve balık','Süt ve kahvaltılık','Sebze','Meyve') then 'buzdolabi' else 'kiler' end $$;

-- Haftanın alışverişi ve maliyeti (evde = depoda var görünüyor, alınacak sayılmaz)
create function public.yemek_alisveris(p_uid uuid, p_bas date)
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
    case when a.paket_g > 0 then greatest(0, ceil(al/a.paket_g - 0.02))::int end, a.fiyat, a.fiyat_kaynak,
    round(case when a.paket_g > 0 then brut/a.paket_g*a.fiyat end, 2),
    round(case when a.paket_g > 0 then greatest(0, ceil(al/a.paket_g - 0.02))*a.fiyat end, 2)
  from a order by a.reyon, a.ad
$$;

-- Menü ihtiyacını ortak listeye işler: eksikleri ekler, gereği kalmayanı çıkarır, elle girilen ayrıntılara dokunmaz
create function public.yemek_liste_esitle() returns void
language plpgsql security definer set search_path = public as $$
declare bg date := (now() at time zone 'Europe/Istanbul')::date; r record;
begin
  if auth.uid() is not null and not erp_uye() then raise exception 'yetki yok'; end if;
  create temp table if not exists _ym_iht(b bigint primary key, ad text, g numeric, bas date) on commit drop;
  truncate _ym_iht;
  insert into _ym_iht
    select b.id, b.ad, sum(i.g / b.net), min(i.hafta)
    from (select (x->>'b')::bigint b, p.hafta, (x->>'g')::numeric / t.porsiyon * p.pisir g
          from yemek_plan p join yemek_tarif t on t.id = p.tarif_id cross join lateral jsonb_array_elements(t.malzemeler) x
          where p.kullanici_id = erp_sahip() and p.hafta + 6 >= bg and p.tarih >= bg and p.pisir > 0 and not p.pisti) i
    join yemek_besin b on b.id = i.b
    where not yemek_evde(b.id, b.raf_gun, i.hafta)
    group by b.id, b.ad;
  delete from yemek_liste l where l.kaynak = 'menu' and l.durum = 'bekliyor' and not exists(select 1 from _ym_iht i where i.b = l.besin_id)
    and l.miktar is null and l.market is null and l.marka is null and l.notu is null and l.aciliyet = 0;
  update yemek_liste l set gerekli_g = null where l.durum = 'bekliyor' and l.gerekli_g is not null and not exists(select 1 from _ym_iht i where i.b = l.besin_id);
  for r in select * from _ym_iht loop
    update yemek_liste set gerekli_g = r.g where durum = 'bekliyor' and besin_id = r.b;
    if found then continue; end if;
    update yemek_liste set gerekli_g = r.g, besin_id = r.b where durum = 'bekliyor' and yemek_kucuk(ad) = yemek_kucuk(r.ad);
    if found then continue; end if;
    if exists(select 1 from yemek_liste where durum = 'iptal' and besin_id = r.b and hafta + 6 >= bg) then continue; end if;
    insert into yemek_liste(ad, besin_id, kaynak, hafta, gerekli_g, ekleyen) values (r.ad, r.b, 'menu', r.bas, r.g, null);
  end loop;
end $$;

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
  perform yemek_liste_esitle();
  return n;
end $$;

-- ── Tetikler
create function public.yemek_kayit_yaz(p_tur text, p_metin text) returns void language sql security definer set search_path = public as $$
  insert into yemek_kayit(kullanici, tur, metin) select auth.uid(), p_tur, left(p_metin, 300) where auth.uid() is not null $$;

create function public.yemek_depo_once() returns trigger language plpgsql set search_path = public as $$
begin
  new.ad := btrim(new.ad);
  if new.besin_id is null then
    select b.id into new.besin_id from yemek_besin b
    where yemek_kucuk(b.ad) = yemek_kucuk(new.ad) or yemek_kucuk(split_part(b.ad, ' (', 1)) = yemek_kucuk(new.ad)
    order by (yemek_kucuk(b.ad) = yemek_kucuk(new.ad)) desc, b.id limit 1;
  end if;
  if tg_op = 'INSERT' or old.durum is distinct from new.durum then
    new.guncelleme := now(); new.guncelleyen := coalesce(auth.uid(), new.guncelleyen);
  end if;
  return new;
end $$;
create trigger yemek_depo_once before insert or update on public.yemek_depo for each row execute function public.yemek_depo_once();

create function public.yemek_depo_sonra() returns trigger language plpgsql security definer set search_path = public as $$
declare d text := case coalesce(new.durum, old.durum) when 'var' then 'var' when 'azaldi' then 'azaldı' else 'yok' end;
begin
  if tg_op = 'INSERT' then perform yemek_kayit_yaz('depo', new.ad || ' depoya eklendi: ' || d);
  elsif tg_op = 'DELETE' then perform yemek_kayit_yaz('depo', old.ad || ' depodan silindi');
  elsif old.durum is distinct from new.durum then perform yemek_kayit_yaz('depo', new.ad || ': ' || d);
  elsif old.besin_id is not distinct from new.besin_id and old.bolum = new.bolum then return null; end if;
  perform yemek_liste_esitle();
  return null;
end $$;
create trigger yemek_depo_sonra after insert or update or delete on public.yemek_depo for each row execute function public.yemek_depo_sonra();

create function public.yemek_liste_once() returns trigger language plpgsql set search_path = public as $$
begin
  new.ad := btrim(new.ad);
  if new.besin_id is null then
    select coalesce((select d.besin_id from yemek_depo d where d.id = new.depo_id),
      (select b.id from yemek_besin b where yemek_kucuk(b.ad) = yemek_kucuk(new.ad) or yemek_kucuk(split_part(b.ad, ' (', 1)) = yemek_kucuk(new.ad)
       order by (yemek_kucuk(b.ad) = yemek_kucuk(new.ad)) desc, b.id limit 1)) into new.besin_id;
  end if;
  if new.depo_id is null then
    select d.id into new.depo_id from yemek_depo d where (new.besin_id is not null and d.besin_id = new.besin_id) or yemek_kucuk(d.ad) = yemek_kucuk(new.ad)
    order by (d.durum <> 'var') desc, d.id limit 1;
  end if;
  if tg_op = 'UPDATE' and old.durum is distinct from new.durum then
    if new.durum = 'alindi' then new.alan := auth.uid(); new.alinma := now(); else new.alan := null; new.alinma := null; end if;
  end if;
  return new;
end $$;
create trigger yemek_liste_once before insert or update on public.yemek_liste for each row execute function public.yemek_liste_once();

-- alındı → depoda "var"; geri alınırsa depodaki eski durum döner
create function public.yemek_liste_sonra() returns trigger language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_once text;
begin
  if tg_op = 'DELETE' then
    if old.durum = 'bekliyor' and old.kaynak <> 'menu' then perform yemek_kayit_yaz('liste', old.ad || ' listeden silindi'); end if;
    return null;
  end if;
  if tg_op = 'INSERT' then
    if new.kaynak <> 'menu' then perform yemek_kayit_yaz('liste', new.ad || ' listeye eklendi' || case new.aciliyet when 2 then ' (acil)' when 1 then ' (yakında)' else '' end); end if;
  elsif old.durum is distinct from new.durum then
    if new.durum = 'alindi' then
      perform yemek_kayit_yaz('liste', new.ad || ' alındı');
      select id, durum into v_id, v_once from yemek_depo where id = new.depo_id;
      if v_id is null and new.kaynak = 'menu' and new.besin_id is not null then
        insert into yemek_depo(ad, bolum, durum, besin_id) select b.ad, yemek_bolum(b.ad, b.reyon), 'var', b.id from yemek_besin b where b.id = new.besin_id
          on conflict (bolum, yemek_kucuk(ad)) do update set durum = 'var' returning id into v_id;
        v_once := 'yok';
      elsif v_id is not null then
        update yemek_depo set durum = 'var', guncelleme = now() where id = v_id;
      end if;
      update yemek_liste set depo_id = v_id, depo_onceki = v_once where id = new.id;
    elsif old.durum = 'alindi' then
      perform yemek_kayit_yaz('liste', new.ad || ' geri alındı');
      update yemek_depo set durum = coalesce(old.depo_onceki, 'yok') where id = new.depo_id;
    elsif new.durum = 'iptal' then perform yemek_kayit_yaz('liste', new.ad || ' listeden çıkarıldı'); end if;
  end if;
  if new.durum = 'bekliyor' and new.aciliyet = 2 and (tg_op = 'INSERT' or old.aciliyet is distinct from 2) then
    insert into push_kuyruk(anahtar, zaman, baslik, govde, url, kaynak, oncelik, hedef)
    select 'ymacil:' || new.id || ':' || to_char(now(), 'YYYYMMDDHH24MI') || ':' || u.kullanici, now(), '🛒 Acil: ' || new.ad,
      coalesce(nullif(concat_ws(', ', new.miktar, new.marka, new.market), ''), 'Alışveriş listesine eklendi.'), './?sayfa=yemek&bolum=alis', 'sunucu', 1, u.kullanici
    from erp_uyeler u where u.kullanici is distinct from auth.uid() on conflict do nothing;
  end if;
  return null;
end $$;
create trigger yemek_liste_sonra after insert or update or delete on public.yemek_liste for each row execute function public.yemek_liste_sonra();

create function public.yemek_canim_sonra() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then perform yemek_kayit_yaz('canim', 'Canı çekti: ' || new.metin);
  elsif tg_op = 'DELETE' then perform yemek_kayit_yaz('canim', 'İstek silindi: ' || old.metin); end if;
  return null;
end $$;
create trigger yemek_canim_sonra after insert or delete on public.yemek_canim for each row execute function public.yemek_canim_sonra();

create function public.yemek_begeni_sonra() returns trigger language plpgsql security definer set search_path = public as $$
declare a text := (select ad from yemek_tarif where id = coalesce(new.tarif_id, old.tarif_id));
begin
  if tg_op = 'DELETE' then if a is not null then perform yemek_kayit_yaz('begeni', a || ': beğeni kaldırıldı'); end if;
  elsif tg_op = 'INSERT' or old.puan is distinct from new.puan or old.notu is distinct from new.notu then
    perform yemek_kayit_yaz('begeni', a || case new.puan when 1 then ': beğendi' else ': beğenmedi' end || coalesce(' (' || nullif(new.notu, '') || ')', '')); end if;
  return null;
end $$;
create trigger yemek_begeni_sonra after insert or update or delete on public.yemek_begeni for each row execute function public.yemek_begeni_sonra();

do $$ declare t text; begin
  foreach t in array array['yemek_depo','yemek_liste','yemek_canim','yemek_begeni','yemek_plan','yemek_tarif'] loop
    execute format('create trigger erp_degisim_t after insert or delete or update on public.%I for each statement execute function erp_degisim_tetik()', t);
  end loop;
end $$;

create or replace function public.yemek_istek_bildir() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.durum in ('tamam','hata') and old.durum is distinct from new.durum then
    new.bitti := coalesce(new.bitti, now());
    insert into push_kuyruk(anahtar, zaman, baslik, govde, url, kaynak, oncelik, hedef)
    values ('yemek:'||new.id||':'||new.durum, now(),
      case when new.durum = 'hata' then '🍽️ Yemek isteği tamamlanamadı' when new.tur = 'hafta' then '🍽️ Haftalık menün hazır' when new.tur = 'degistir' then '🔄 Yemek değişikliğin hazır' else '💬 Claude cevap verdi' end,
      'Açmak için dokun.', './?sayfa=yemek', 'sunucu', 1, new.kullanici_id)
    on conflict do nothing;
    if new.durum = 'tamam' and new.tur = 'hafta' then
      insert into push_kuyruk(anahtar, zaman, baslik, govde, url, kaynak, oncelik, hedef)
      select 'yemek:'||new.id||':uye:'||u.kullanici, now(), '🍽️ Yeni haftalık menü hazır', 'Bakıp beğendiklerini işaretleyebilirsin.', './?sayfa=yemek', 'sunucu', 2, u.kullanici
      from erp_uyeler u where u.kullanici <> new.kullanici_id on conflict do nothing;
    end if;
  end if;
  return new;
end $$;

-- ── Üye ekranı: yalnız gerekenler
create function public.yemek_uye_veri() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s uuid := erp_sahip(); bg date := (now() at time zone 'Europe/Istanbul')::date; v jsonb; ben text; kisiler jsonb;
begin
  if not erp_uye() then raise exception 'yetki yok'; end if;
  select a.veri into v from yemek_ayar a where a.kullanici_id = s;
  kisiler := coalesce(v->'kisiler', '[]'::jsonb);
  select k->>'id' into ben from jsonb_array_elements(kisiler) k where k->>'uye' = auth.uid()::text limit 1;
  return jsonb_build_object(
    'ben', (select jsonb_build_object('id',k->'id','ad',k->'ad','yas',k->'yas','cins',k->'cins','boy',k->'boy','kilo',k->'kilo','hareket',k->'hareket','amac',k->'amac','ogunler',k->'ogunler','alerji',k->'alerji','yemez',k->'yemez','sever',k->'sever','dikkat',k->'dikkat')
            from jsonb_array_elements(kisiler) k where k->>'id' = ben),
    'adlar', coalesce((select jsonb_object_agg(k->>'uye', k->>'ad') from jsonb_array_elements(kisiler) k where k->>'uye' is not null), '{}'::jsonb) || jsonb_build_object(s::text, coalesce(v->>'ad', 'Gökay')),
    'saat', v->'saat', 'market', v->'market',
    'haftalar', coalesce((select jsonb_agg(jsonb_build_object('bas', h.bas, 'hazirlik', h.hazirlik) order by h.bas) from yemek_hafta h where h.kullanici_id = s and h.bas + 6 >= bg - 7), '[]'::jsonb),
    'plan', coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'hafta',p.hafta,'tarih',p.tarih,'ogun',p.ogun,'tarif_id',p.tarif_id,'pisir',p.pisir,'pisti',p.pisti,'tencere',p.tencere,
        'ben', case when ben is null then null else coalesce((p.kisi_pors->>ben)::numeric, 0) end,
        'sofra', (case when p.durum in ('planli','yendi') then jsonb_build_array(jsonb_build_object('ad', coalesce(v->>'ad','Gökay'), 'p', p.porsiyon)) else '[]'::jsonb end)
          || coalesce((select jsonb_agg(jsonb_build_object('ad', case when e.kid = 'misafir' then 'Misafir' else coalesce((select k->>'ad' from jsonb_array_elements(kisiler) k where k->>'id' = e.kid), '?') end, 'p', e.vp::numeric)) from jsonb_each_text(p.kisi_pors) e(kid,vp) where e.vp::numeric > 0), '[]'::jsonb)))
        from yemek_plan p where p.kullanici_id = s and p.tarih >= bg - 7), '[]'::jsonb));
end $$;

-- Üye "varım / yokum": kendi porsiyonunu değiştirir, pişecek miktar ve liste yenilenir. p_pors null = olağan porsiyon
create function public.yemek_uye_katil(p_plan bigint, p_pors numeric default null) returns numeric language plpgsql security definer set search_path = public as $$
declare s uuid := erp_sahip(); ben text; p yemek_plan; v numeric;
begin
  if not erp_uye() then raise exception 'yetki yok'; end if;
  select k->>'id' into ben from yemek_ayar a, jsonb_array_elements(coalesce(a.veri->'kisiler','[]'::jsonb)) k where a.kullanici_id = s and k->>'uye' = auth.uid()::text limit 1;
  if ben is null then raise exception 'Hesabın evdekiler listesiyle eşleşmemiş'; end if;
  select * into p from yemek_plan where id = p_plan and kullanici_id = s for update;
  if not found then raise exception 'Öğün bulunamadı'; end if;
  if p.tarih < (now() at time zone 'Europe/Istanbul')::date or p.pisti then raise exception 'Bu öğün artık değiştirilemez'; end if;
  if p_pors is not null and (p_pors < 0 or p_pors > 3) then raise exception 'Porsiyon 0 ile 3 arasında olmalı'; end if;
  v := coalesce(p_pors, (select greatest(0.25, least(3, round(p.porsiyon * (k->>'oran')::numeric * 4) / 4)) from yemek_hafta h, jsonb_array_elements(coalesce(h.hedef->'kisiler','[]'::jsonb)) k
        where h.kullanici_id = s and h.bas = p.hafta and k->>'id' = ben), 1);
  update yemek_plan set kisi_pors = case when v = 0 then coalesce(kisi_pors,'{}'::jsonb) - ben else coalesce(kisi_pors,'{}'::jsonb) || jsonb_build_object(ben, v) end where id = p_plan;
  perform yemek_sofra(s, p.hafta);
  perform yemek_kayit_yaz('sofra', to_char(p.tarih,'DD.MM') || ' ' || case p.ogun when 'kahvalti' then 'kahvaltı' when 'ogle' then 'öğle' when 'ara' then 'ara öğün' else 'akşam' end || case when v = 0 then ': yok' else ': var' end);
  return v;
end $$;

-- Üye kendi bilgisini günceller (yalnız izinli alanlar)
create function public.yemek_uye_profil(p jsonb) returns void language plpgsql security definer set search_path = public as $$
declare s uuid := erp_sahip(); ben text; y jsonb := '{}'::jsonb; a text; n numeric;
begin
  if not erp_uye() then raise exception 'yetki yok'; end if;
  select k->>'id' into ben from yemek_ayar q, jsonb_array_elements(coalesce(q.veri->'kisiler','[]'::jsonb)) k where q.kullanici_id = s and k->>'uye' = auth.uid()::text limit 1;
  if ben is null then raise exception 'Hesabın evdekiler listesiyle eşleşmemiş'; end if;
  foreach a in array array['alerji','yemez','sever','dikkat'] loop if p ? a then y := y || jsonb_build_object(a, left(coalesce(p->>a,''), 300)); end if; end loop;
  if p ? 'boy' then n := (p->>'boy')::numeric; if n is null or n not between 80 and 230 then raise exception 'Boyu kontrol et'; end if; y := y || jsonb_build_object('boy', n); end if;
  if p ? 'kilo' then n := (p->>'kilo')::numeric; if n is null or n not between 10 and 300 then raise exception 'Kiloyu kontrol et'; end if; y := y || jsonb_build_object('kilo', n); end if;
  if p ? 'hareket' then n := (p->>'hareket')::numeric; if n not in (1.2,1.375,1.55,1.725) then raise exception 'Hareket geçersiz'; end if; y := y || jsonb_build_object('hareket', n); end if;
  if p ? 'amac' then if p->>'amac' not in ('ver','koru','al') then raise exception 'Amaç geçersiz'; end if; y := y || jsonb_build_object('amac', p->>'amac'); end if;
  if p ? 'ogunler' then
    if jsonb_typeof(p->'ogunler') <> 'array' or exists(select 1 from jsonb_array_elements_text(p->'ogunler') o where o not in ('kahvalti','ogle','ara','aksam')) then raise exception 'Öğün geçersiz'; end if;
    y := y || jsonb_build_object('ogunler', p->'ogunler'); end if;
  update yemek_ayar q set updated_at = now(), veri = jsonb_set(q.veri, '{kisiler}', (select jsonb_agg(case when k->>'id' = ben then k || y else k end order by o) from jsonb_array_elements(q.veri->'kisiler') with ordinality e(k,o))) where q.kullanici_id = s;
  perform yemek_kayit_yaz('profil', 'Bilgilerini güncelledi');
end $$;

-- Kişi formundaki hesap seçimi (yalnız sahip görür)
create function public.yemek_hesaplar() returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() = erp_sahip() then coalesce((select jsonb_agg(jsonb_build_object('kullanici', u.kullanici, 'eposta', u.eposta) order by u.eposta) from erp_uyeler u where u.kullanici <> auth.uid()), '[]'::jsonb) end $$;

revoke all on function public.yemek_hesaplar(), public.yemek_kucuk(text), public.yemek_evde(bigint,int,date), public.yemek_bolum(text,text), public.yemek_alisveris(uuid,date), public.yemek_liste_esitle(), public.yemek_kayit_yaz(text,text),
  public.yemek_uye_veri(), public.yemek_uye_katil(bigint,numeric), public.yemek_uye_profil(jsonb), public.yemek_depo_once(), public.yemek_depo_sonra(), public.yemek_liste_once(), public.yemek_liste_sonra(), public.yemek_canim_sonra(), public.yemek_begeni_sonra() from public, anon;
revoke all on function public.yemek_kayit_yaz(text,text), public.yemek_depo_once(), public.yemek_depo_sonra(), public.yemek_liste_once(), public.yemek_liste_sonra(), public.yemek_canim_sonra(), public.yemek_begeni_sonra() from authenticated;
grant execute on function public.yemek_hesaplar(), public.yemek_kucuk(text), public.yemek_evde(bigint,int,date), public.yemek_bolum(text,text), public.yemek_alisveris(uuid,date), public.yemek_liste_esitle(), public.yemek_uye_veri(), public.yemek_uye_katil(bigint,numeric), public.yemek_uye_profil(jsonb) to authenticated, service_role;
