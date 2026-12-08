-- Catálogos de reglas editables por el Consejo (AME / Crónicas).

create table if not exists public.rule_species (
  id text primary key,
  game_system text not null check (game_system in ('aventuras', 'cronicas')),
  name text not null,
  data jsonb not null default '{}'::jsonb,
  image_url text,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists rule_species_system_idx on public.rule_species (game_system, active);

create table if not exists public.rule_classes (
  id text primary key,
  game_system text not null check (game_system in ('aventuras', 'cronicas')),
  name text not null,
  data jsonb not null default '{}'::jsonb,
  image_url text,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists rule_classes_system_idx on public.rule_classes (game_system, active);

create table if not exists public.rule_items (
  id text primary key,
  game_system text not null check (game_system in ('aventuras', 'cronicas')),
  kind text not null check (kind in ('weapon', 'armor', 'shield', 'gear', 'magic')),
  name text not null,
  cost integer,
  damage text,
  ac integer,
  ac_bonus integer,
  ac_ame integer,
  ve numeric,
  tags text[] default '{}',
  description text,
  image_url text,
  data jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists rule_items_system_kind_idx on public.rule_items (game_system, kind, active);
create index if not exists rule_items_name_idx on public.rule_items using gin (to_tsvector('spanish', coalesce(name, '')));

create table if not exists public.rule_spells (
  id text primary key,
  game_system text not null check (game_system in ('aventuras', 'cronicas')),
  name text not null,
  level integer not null default 1,
  lists text[] not null default '{}',
  range text,
  duration text,
  description text,
  image_url text,
  data jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists rule_spells_system_idx on public.rule_spells (game_system, active, level);
create index if not exists rule_spells_name_idx on public.rule_spells using gin (to_tsvector('spanish', coalesce(name, '')));

alter table public.rule_species enable row level security;
alter table public.rule_classes enable row level security;
alter table public.rule_items enable row level security;
alter table public.rule_spells enable row level security;

create policy rule_species_select on public.rule_species for select using (true);
create policy rule_classes_select on public.rule_classes for select using (true);
create policy rule_items_select on public.rule_items for select using (true);
create policy rule_spells_select on public.rule_spells for select using (true);

create policy rule_species_admin on public.rule_species for all using (public.is_admin()) with check (public.is_admin());
create policy rule_classes_admin on public.rule_classes for all using (public.is_admin()) with check (public.is_admin());
create policy rule_items_admin on public.rule_items for all using (public.is_admin()) with check (public.is_admin());
create policy rule_spells_admin on public.rule_spells for all using (public.is_admin()) with check (public.is_admin());

-- Storage: assets de catálogo (imágenes de clases/objetos/conjuros)
insert into storage.buckets (id, name, public)
values ('rule-assets', 'rule-assets', true)
on conflict (id) do nothing;

create policy rule_assets_public_read on storage.objects
  for select using (bucket_id = 'rule-assets');

create policy rule_assets_admin_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'rule-assets' and public.is_admin());

create policy rule_assets_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'rule-assets' and public.is_admin())
  with check (bucket_id = 'rule-assets' and public.is_admin());

create policy rule_assets_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'rule-assets' and public.is_admin());
