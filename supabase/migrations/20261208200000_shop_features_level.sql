-- Rasgos en BD, tienda de liga, config de precios y campos de progresión.

-- ---------------------------------------------------------------- rule_features
create table if not exists public.rule_features (
  id text primary key,
  game_system text not null check (game_system in ('aventuras', 'cronicas')),
  name text not null,
  description text,
  source text not null default 'general'
    check (source in ('class', 'species', 'general')),
  data jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists rule_features_system_idx on public.rule_features (game_system, active);

alter table public.rule_features enable row level security;

create policy rule_features_select on public.rule_features for select using (true);
create policy rule_features_admin on public.rule_features
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- leagues shop config
alter table public.leagues
  add column if not exists shop_enabled boolean not null default false,
  add column if not exists shop_buy_rate numeric not null default 1.0,
  add column if not exists shop_sell_rate numeric not null default 0.5,
  add column if not exists shop_buy_variance_pct numeric not null default 10,
  add column if not exists shop_sell_variance_pct numeric not null default 10;

comment on column public.leagues.shop_buy_rate is 'Multiplicador base de compra sobre precio de catálogo (p. ej. 1.0)';
comment on column public.leagues.shop_sell_rate is 'Multiplicador base de venta; debe ser < shop_buy_rate';

-- ---------------------------------------------------------------- league_shop_listings
create table if not exists public.league_shop_listings (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues (id) on delete cascade,
  catalog_item_id text references public.rule_items (id) on delete set null,
  name text not null,
  kind text not null default 'gear',
  base_price numeric not null check (base_price >= 0),
  stock int check (stock is null or stock >= 0),
  source text not null default 'admin' check (source in ('admin', 'player_sale')),
  sold_by_hero_id uuid references public.heroes (id) on delete set null,
  stats jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists league_shop_listings_league_idx
  on public.league_shop_listings (league_id, active);

alter table public.league_shop_listings enable row level security;

-- Lectura: liga con tienda activa (o admin)
create policy league_shop_select on public.league_shop_listings
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.leagues l
      where l.id = league_id and l.shop_enabled = true
        and l.status in ('inscripcion', 'en_curso', 'finalizada')
    )
  );

create policy league_shop_admin on public.league_shop_listings
  for all using (public.is_admin()) with check (public.is_admin());

-- Jugadores autenticados pueden insertar ventas (player_sale) y actualizar stock al comprar
create policy league_shop_player_insert on public.league_shop_listings
  for insert to authenticated
  with check (
    source = 'player_sale'
    and exists (
      select 1 from public.leagues l
      where l.id = league_id and l.shop_enabled = true
    )
  );

create policy league_shop_player_update on public.league_shop_listings
  for update to authenticated
  using (
    exists (
      select 1 from public.leagues l
      where l.id = league_id and l.shop_enabled = true
    )
  )
  with check (
    exists (
      select 1 from public.leagues l
      where l.id = league_id and l.shop_enabled = true
    )
  );
