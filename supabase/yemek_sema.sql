-- Sıra: önce bu dosya, sonra yemek_ev.sql (depo, ortak liste, üyeler; yemek_dolap ve yemek_tarif.begeni orada kaldırılır).
-- Yemek modülü şeması (Sağlık sayfası → Yemek). Yalnız şema; kişisel veri burada YOK — depo herkese açık.
-- Her tablo "sadece sahibi" kurallı. Besin değerleri USDA FoodData Central SR Legacy'den (TempoLife derlemesi, CC-BY-4.0).
-- Hesap kuralı: tüm gramlar ÇİĞ ve yenebilir kısım içindir; kalori ve besin toplamını yapay zekâ değil bu fonksiyonlar hesaplar.

create table public.yemek_ayar (
  kullanici_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  veri jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.yemek_besin (
  id bigint generated always as identity primary key,
  kullanici_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ad text not null,
  reyon text not null default 'Diğer',
  kcal numeric not null, protein numeric not null default 0, karb numeric not null default 0, yag numeric not null default 0,
  lif numeric, seker numeric, doymus numeric, tuz numeric,      -- 100 g için; null = kaynakta yok
  adet_g numeric,                                              -- 1 adet/dilim kaç gram (yoksa null)
  paket_g numeric,                                             -- marketteki yaygın paket
  net numeric not null default 1 check (net > 0 and net <= 1), -- yenebilir oran (kabuk, kemik payı)
  raf_gun int,
  fiyat numeric check (fiyat is null or fiyat >= 0),           -- paket fiyatı (TL)
  fiyat_kaynak text check (fiyat_kaynak in ('gercek','tahmin')),
  fiyat_tarih date,
  fiyat_market text,                                           -- fiyatın görüldüğü market
  kaynak text not null default 'usda',                         -- usda | etiket | claude
  kaynak_ad text,
  created_at timestamptz not null default now(),
  unique (kullanici_id, ad)
);

create table public.yemek_tarif (
  id bigint generated always as identity primary key,
  kullanici_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ad text not null,
  ogunler text[] not null default '{}',                        -- kahvalti | ogle | ara | aksam
  porsiyon numeric not null default 1 check (porsiyon > 0),    -- malzeme listesi kaç porsiyon için
  sure_dk int,
  malzemeler jsonb not null default '[]'::jsonb,               -- [{"b": besin_id, "g": gram, "not": "ince doğranmış"}]
  adimlar jsonb not null default '[]'::jsonb,                  -- ["1. adım", ...]
  ipucu text,
  etiketler text[] not null default '{}',                      -- tasinir | firin | tek-tencere | dondurulur ...
  saklama_gun int not null default 1,
  begeni int not null default 0 check (begeni between -1 and 1),
  kaynak text not null default 'claude',
  kaynaklar jsonb not null default '[]'::jsonb,               -- yararlanılan tarif sayfaları [{"ad","url"}]
  created_at timestamptz not null default now()
);
create index yemek_tarif_k on public.yemek_tarif(kullanici_id);

create table public.yemek_istek (
  id bigint generated always as identity primary key,
  kullanici_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tur text not null check (tur in ('hafta','degistir','soru','test')),
  veri jsonb not null default '{}'::jsonb,
  mesaj text,
  durum text not null default 'bekliyor' check (durum in ('bekliyor','gonderildi','isleniyor','tamam','hata')),
  cevap text,
  zaman timestamptz not null default now(),
  gonderildi timestamptz, bitti timestamptz
);
create index yemek_istek_k_z on public.yemek_istek(kullanici_id, zaman desc);

create table public.yemek_hafta (
  kullanici_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  bas date not null,                                           -- haftanın ilk günü
  hedef jsonb not null default '{}'::jsonb,                    -- {"kcal","protein","lif","seker","tuz","tolerans"}
  butce numeric,
  ozet text,
  hazirlik text,                                               -- markdown: önceden hazırlanacaklar
  alinan jsonb not null default '{}'::jsonb,                   -- alışverişte işaretlenenler {"besin_id": true}
  istek_id bigint references public.yemek_istek(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (kullanici_id, bas)
);

create table public.yemek_plan (
  id bigint generated always as identity primary key,
  kullanici_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  hafta date not null,
  tarih date not null,
  ogun text not null check (ogun in ('kahvalti','ogle','ara','aksam')),
  tarif_id bigint references public.yemek_tarif(id) on delete set null,
  porsiyon numeric not null default 1 check (porsiyon >= 0),   -- sahibinin yiyeceği porsiyon
  pisir numeric not null default 0 check (pisir >= 0),         -- bu öğünde pişecek toplam porsiyon (0 = önceden pişen yenir)
  durum text not null default 'planli' check (durum in ('planli','yendi','atlandi','disarida')),
  kisi_pors jsonb,                                             -- diğer kişilerin porsiyonları {"kisi_id": 0.75, "misafir": 2}; null = yemek_sofra doldurur
  tencere int,                                                 -- aynı numara = aynı tencereden yenir (pisir'i yemek_sofra hesaplar)
  pisti boolean not null default false,                        -- pişti, malzemesi dolaptan düşüldü
  elle jsonb,                                                  -- dışarıda: {"ad","kcal","protein","karb","yag","lif"}
  notu text,
  created_at timestamptz not null default now(),
  unique (kullanici_id, tarih, ogun),
  foreign key (kullanici_id, hafta) references public.yemek_hafta(kullanici_id, bas) on delete cascade
);
create index yemek_plan_tarif on public.yemek_plan(tarif_id);
create index yemek_plan_hafta on public.yemek_plan(kullanici_id, hafta);

create table public.yemek_dolap (
  kullanici_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  besin_id bigint not null references public.yemek_besin(id) on delete cascade,
  gram numeric not null check (gram >= 0),
  son_tarih date,
  guncelleme timestamptz not null default now(),
  primary key (kullanici_id, besin_id)
);
create index yemek_dolap_besin on public.yemek_dolap(besin_id);
create index yemek_hafta_istek on public.yemek_hafta(istek_id);

do $$ declare t text; begin
  foreach t in array array['yemek_ayar','yemek_besin','yemek_tarif','yemek_istek','yemek_hafta','yemek_plan','yemek_dolap'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy sadece_sahibi on public.%I for all to authenticated using (kullanici_id = (select auth.uid())) with check (kullanici_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Bir malzeme listesinin BİR porsiyonluk değeri
create function public.yemek_makro(p_malz jsonb, p_porsiyon numeric default 1)
returns table(kcal numeric, protein numeric, karb numeric, yag numeric, lif numeric, seker numeric, doymus numeric, tuz numeric, bulunamayan int)
language sql stable set search_path = public as $$
  select round(coalesce(sum(b.kcal*m.g/100),0)/p_porsiyon,1), round(coalesce(sum(b.protein*m.g/100),0)/p_porsiyon,1),
         round(coalesce(sum(b.karb*m.g/100),0)/p_porsiyon,1), round(coalesce(sum(b.yag*m.g/100),0)/p_porsiyon,1),
         round(coalesce(sum(b.lif*m.g/100),0)/p_porsiyon,1), round(coalesce(sum(b.seker*m.g/100),0)/p_porsiyon,1),
         round(coalesce(sum(b.doymus*m.g/100),0)/p_porsiyon,1), round(coalesce(sum(b.tuz*m.g/100),0)/p_porsiyon,2),
         (count(*) filter (where m.g is not null and b.id is null))::int
  from (select (x->>'b')::bigint b, (x->>'g')::numeric g from jsonb_array_elements(coalesce(p_malz,'[]'::jsonb)) x) m
  left join yemek_besin b on b.id = m.b
$$;

-- Haftanın her günü: toplamlar ve hedefe uyum. kcal_ok / protein_ok her gün için ayrı bakılır, ortalama alınmaz.
create function public.yemek_kontrol(p_uid uuid, p_bas date)
returns table(tarih date, ogun_sayisi int, kcal numeric, protein numeric, karb numeric, yag numeric, lif numeric, seker numeric, doymus numeric, tuz numeric,
  kcal_ok boolean, protein_ok boolean, lif_ok boolean, eksik_malzeme int)
language sql stable set search_path = public as $$
  with h as (select hedef from yemek_hafta where kullanici_id = p_uid and bas = p_bas),
  s as (
    select p.tarih, p.porsiyon, p.durum, p.elle, m.*
    from yemek_plan p left join yemek_tarif t on t.id = p.tarif_id
    left join lateral yemek_makro(t.malzemeler, t.porsiyon) m on true
    where p.kullanici_id = p_uid and p.hafta = p_bas and p.durum <> 'atlandi'),
  g as (
    select s.tarih, count(*)::int n,
      sum(case when durum='disarida' then coalesce((elle->>'kcal')::numeric,0) else s.kcal*porsiyon end) kcal,
      sum(case when durum='disarida' then coalesce((elle->>'protein')::numeric,0) else s.protein*porsiyon end) protein,
      sum(case when durum='disarida' then coalesce((elle->>'karb')::numeric,0) else s.karb*porsiyon end) karb,
      sum(case when durum='disarida' then coalesce((elle->>'yag')::numeric,0) else s.yag*porsiyon end) yag,
      sum(case when durum='disarida' then coalesce((elle->>'lif')::numeric,0) else s.lif*porsiyon end) lif,
      sum(case when durum='disarida' then 0 else s.seker*porsiyon end) seker,
      sum(case when durum='disarida' then 0 else s.doymus*porsiyon end) doymus,
      sum(case when durum='disarida' then 0 else s.tuz*porsiyon end) tuz,
      sum(coalesce(s.bulunamayan,0))::int eksik
    from s group by s.tarih)
  select g.tarih, g.n, round(g.kcal), round(g.protein), round(g.karb), round(g.yag), round(g.lif), round(g.seker), round(g.doymus), round(g.tuz,1),
    abs(g.kcal - (h.hedef->>'kcal')::numeric) <= coalesce((h.hedef->>'tolerans')::numeric, 100),
    g.protein >= (h.hedef->>'protein')::numeric,
    g.lif >= coalesce((h.hedef->>'lif')::numeric, 0), g.eksik
  from g cross join h order by g.tarih
$$;

-- Haftanın alışverişi: pişecek porsiyonlardan brüt ihtiyaç, dolaptaki düşülmüş, paket sayısı ve iki tutar
create function public.yemek_alisveris(p_uid uuid, p_bas date)
returns table(besin_id bigint, ad text, reyon text, net_g numeric, brut_g numeric, dolapta_g numeric, alinacak_g numeric, paket_g numeric, paket int,
  fiyat numeric, fiyat_kaynak text, kullanilan_tl numeric, kasa_tl numeric)
language sql stable set search_path = public as $$
  with i as (
    select (x->>'b')::bigint b, sum((x->>'g')::numeric / t.porsiyon * p.pisir) g, coalesce(sum((x->>'g')::numeric / t.porsiyon * p.pisir) filter (where not p.pisti),0) k
    from yemek_plan p join yemek_tarif t on t.id = p.tarif_id cross join lateral jsonb_array_elements(t.malzemeler) x
    where p.kullanici_id = p_uid and p.hafta = p_bas and p.pisir > 0 group by 1),
  a as (
    select b.*, i.g net_ihtiyac, i.g/b.net brut, coalesce(d.gram,0) dolap, greatest(i.k/b.net - coalesce(d.gram,0), 0) al
    from i join yemek_besin b on b.id = i.b left join yemek_dolap d on d.besin_id = b.id and d.kullanici_id = p_uid)
  select a.id, a.ad, a.reyon, round(net_ihtiyac), round(brut), round(dolap), round(al), a.paket_g,
    case when a.paket_g > 0 then greatest(0, ceil(al/a.paket_g - 0.02))::int end, a.fiyat, a.fiyat_kaynak,
    round(case when a.paket_g > 0 then brut/a.paket_g*a.fiyat end, 2),
    round(case when a.paket_g > 0 then greatest(0, ceil(al/a.paket_g - 0.02))*a.fiyat end, 2)
  from a order by a.reyon, a.ad
$$;

-- Sofra: kisi_pors boşsa yemek_hafta.hedef.kisiler'deki orana göre doldurur, sonra her tencerenin toplamını ilk yenen öğüne (pisir) yazar
create function public.yemek_sofra(p_uid uuid, p_bas date) returns int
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

-- Evdeki diğer kişilerin gün gün evde yediği ve hedefi
create function public.yemek_kisi_kontrol(p_uid uuid, p_bas date)
returns table(tarih date, kisi_id text, ad text, kcal numeric, protein numeric, hedef_kcal numeric, uygun boolean)
language sql stable set search_path = public as $$
  with k as (select x->>'id' id, x->>'ad' ad, (x->>'ev_kcal')::numeric ev from yemek_hafta h cross join lateral jsonb_array_elements(coalesce(h.hedef->'kisiler','[]'::jsonb)) x
             where h.kullanici_id = p_uid and h.bas = p_bas)
  select p.tarih, k.id, k.ad, round(sum(m.kcal * coalesce((p.kisi_pors->>k.id)::numeric,0))), round(sum(m.protein * coalesce((p.kisi_pors->>k.id)::numeric,0))), k.ev,
    abs(sum(m.kcal * coalesce((p.kisi_pors->>k.id)::numeric,0)) - k.ev) <= k.ev * 0.15
  from yemek_plan p join yemek_tarif t on t.id = p.tarif_id cross join lateral yemek_makro(t.malzemeler, t.porsiyon) m cross join k
  where p.kullanici_id = p_uid and p.hafta = p_bas group by p.tarih, k.id, k.ad, k.ev order by p.tarih, k.ad
$$;

revoke all on function public.yemek_makro(jsonb,numeric), public.yemek_kontrol(uuid,date), public.yemek_alisveris(uuid,date), public.yemek_sofra(uuid,date), public.yemek_kisi_kontrol(uuid,date) from public, anon;
grant execute on function public.yemek_makro(jsonb,numeric), public.yemek_kontrol(uuid,date), public.yemek_alisveris(uuid,date), public.yemek_sofra(uuid,date), public.yemek_kisi_kontrol(uuid,date) to authenticated, service_role;

-- İstek bitince yalnız sahibine bildirim (kilit ekranında kişisel ayrıntı yok)
create function public.yemek_istek_bildir() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.durum in ('tamam','hata') and old.durum is distinct from new.durum then
    new.bitti := coalesce(new.bitti, now());
    insert into push_kuyruk(anahtar, zaman, baslik, govde, url, kaynak, oncelik, hedef)
    values ('yemek:'||new.id||':'||new.durum, now(),
      case when new.durum = 'hata' then '🍽️ Yemek isteği tamamlanamadı' when new.tur = 'hafta' then '🍽️ Haftalık menün hazır' when new.tur = 'degistir' then '🔄 Yemek değişikliğin hazır' else '💬 Claude cevap verdi' end,
      'Açmak için dokun.', './?saglik=yemek', 'sunucu', 1, new.kullanici_id)
    on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.yemek_istek_bildir() from public, anon, authenticated;
create trigger yemek_istek_bildir before update of durum on public.yemek_istek for each row execute function public.yemek_istek_bildir();
