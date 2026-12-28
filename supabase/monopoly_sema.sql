-- Masa oyunu yardımcısı (monopoly/): biten oyunların kaydı. Oyun telefonda oynanır, buraya yalnız sonuç yazılır.
create table if not exists public.monopoly_oyunlar (
  id uuid primary key,
  ekleyen uuid not null default auth.uid() references auth.users(id) on delete cascade,
  basladi timestamptz not null,
  bitti timestamptz not null,
  hamle integer not null default 0 check (hamle >= 0),
  kazanan text not null check (char_length(kazanan) <= 40),
  oyuncular jsonb not null check (jsonb_typeof(oyuncular) = 'array' and pg_column_size(oyuncular) < 20000),
  eklendi timestamptz not null default now()
);
create index if not exists monopoly_oyunlar_bitti on public.monopoly_oyunlar (bitti desc);
create index if not exists monopoly_oyunlar_ekleyen on public.monopoly_oyunlar (ekleyen);
alter table public.monopoly_oyunlar enable row level security;
revoke all on public.monopoly_oyunlar from anon, authenticated;
grant select, insert on public.monopoly_oyunlar to authenticated;
create policy uye_okur on public.monopoly_oyunlar for select to authenticated using ((select erp_uye()));
create policy uye_ekler on public.monopoly_oyunlar for insert to authenticated
  with check ((select erp_uye()) and ekleyen = (select auth.uid()));
