-- Notificaciones internas, presets de liga/packs e iconos de catálogo.

-- ---------------------------------------------------------------- notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  href text,
  ref_type text,
  ref_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;

create index if not exists notifications_user_idx
  on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications
  for update using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- Inserts solo vía security definer (actions server).
create or replace function public.notify_user(
  p_user uuid,
  p_kind text,
  p_title text,
  p_body text default null,
  p_href text default null,
  p_ref_type text default null,
  p_ref_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  nid uuid;
begin
  if p_user is null or p_kind is null or p_title is null then
    return null;
  end if;
  insert into public.notifications (user_id, kind, title, body, href, ref_type, ref_id)
  values (p_user, p_kind, p_title, p_body, p_href, p_ref_type, p_ref_id)
  returning id into nid;
  return nid;
end;
$$;

grant execute on function public.notify_user(uuid, text, text, text, text, text, uuid) to authenticated;

-- ---------------------------------------------------------------- game_icon on catalogs
alter table public.rule_items add column if not exists game_icon text;
alter table public.rule_spells add column if not exists game_icon text;

-- ---------------------------------------------------------------- league_presets
create table if not exists public.league_presets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  game_system text not null check (game_system in ('aventuras', 'cronicas')),
  payload jsonb not null default '{}'::jsonb,
  is_system boolean not null default false,
  active boolean not null default true,
  sort_index int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.league_presets enable row level security;

drop policy if exists league_presets_select on public.league_presets;
create policy league_presets_select on public.league_presets
  for select using (active or public.is_admin());

drop policy if exists league_presets_admin on public.league_presets;
create policy league_presets_admin on public.league_presets
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.league_presets (name, description, game_system, payload, is_system, sort_index)
values
  (
    'One-shot AME · packs',
    'Misión única Aventuras, inscripción corta, equipo por packs.',
    'aventuras',
    '{
      "format": "oneshot",
      "status": "borrador",
      "game_system": "aventuras",
      "equipment_mode": "packs",
      "attr_methods": ["3d6", "4d6"],
      "starting_level": 1,
      "max_level": 3,
      "require_validated_heroes": true,
      "allow_late_join": false,
      "shop_enabled": false,
      "points_per_enemy": 1,
      "points_per_gold": 0.1,
      "points_per_xp": 0.01,
      "points_per_mission": 10,
      "death_penalty": 5
    }'::jsonb,
    true,
    1
  ),
  (
    'Temporada Crónicas · libre',
    'Temporada larga Crónicas con compra libre y tienda.',
    'cronicas',
    '{
      "format": "temporada",
      "status": "borrador",
      "game_system": "cronicas",
      "equipment_mode": "free",
      "attr_methods": ["4d6"],
      "starting_level": 1,
      "max_level": 10,
      "require_validated_heroes": true,
      "allow_late_join": true,
      "shop_enabled": true,
      "shop_buy_rate": 1,
      "shop_sell_rate": 0.5,
      "points_per_enemy": 1,
      "points_per_gold": 0.05,
      "points_per_xp": 0.01,
      "points_per_mission": 15,
      "death_penalty": 10
    }'::jsonb,
    true,
    2
  ),
  (
    'Liga competitiva AME',
    'Temporada Aventuras con packs, validación estricta y puntuación alta.',
    'aventuras',
    '{
      "format": "temporada",
      "status": "borrador",
      "game_system": "aventuras",
      "equipment_mode": "packs",
      "attr_methods": ["3d6"],
      "starting_level": 1,
      "max_level": 5,
      "require_validated_heroes": true,
      "allow_external_heroes": false,
      "allow_late_join": false,
      "shop_enabled": true,
      "points_per_enemy": 2,
      "points_per_gold": 0.1,
      "points_per_xp": 0.02,
      "points_per_mission": 20,
      "death_penalty": 15
    }'::jsonb,
    true,
    3
  )
on conflict do nothing;

-- ---------------------------------------------------------------- equipment_pack_presets
create table if not exists public.equipment_pack_presets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  game_system text not null check (game_system in ('aventuras', 'cronicas')),
  gold int not null default 0,
  items jsonb not null default '[]'::jsonb,
  class_ids text[],
  active boolean not null default true,
  sort_index int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.equipment_pack_presets enable row level security;

drop policy if exists equipment_pack_presets_select on public.equipment_pack_presets;
create policy equipment_pack_presets_select on public.equipment_pack_presets
  for select using (active or public.is_admin());

drop policy if exists equipment_pack_presets_admin on public.equipment_pack_presets;
create policy equipment_pack_presets_admin on public.equipment_pack_presets
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.equipment_pack_presets (name, description, game_system, gold, items, sort_index)
values
  (
    'Explorador ligero (AME)',
    'Kit básico de viaje para forja o packs de liga.',
    'aventuras',
    50,
    '[
      {"name":"Mochila","kind":"gear","qty":1},
      {"name":"Antorcha","kind":"gear","qty":3},
      {"name":"Raciones (1 día)","kind":"gear","qty":5},
      {"name":"Cuerda (15 m)","kind":"gear","qty":1}
    ]'::jsonb,
    1
  ),
  (
    'Guerrero de frontera (AME)',
    'Armamento sencillo + oro restante.',
    'aventuras',
    25,
    '[
      {"name":"Espada corta","kind":"weapon","qty":1,"equipped":true},
      {"name":"Escudo","kind":"shield","qty":1,"equipped":true},
      {"name":"Armadura de cuero","kind":"armor","qty":1,"equipped":true}
    ]'::jsonb,
    2
  ),
  (
    'Viajero de Crónicas',
    'Equipo de camino para Crónicas.',
    'cronicas',
    40,
    '[
      {"name":"Mochila","kind":"gear","qty":1},
      {"name":"Antorcha","kind":"gear","qty":4},
      {"name":"Manta","kind":"gear","qty":1},
      {"name":"Cantimplora","kind":"gear","qty":1}
    ]'::jsonb,
    3
  )
on conflict do nothing;
