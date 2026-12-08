-- Reglas estructuradas de forja por liga + packs de equipo inicial.

alter table public.leagues
  add column if not exists starting_level int not null default 1
    check (starting_level >= 1),
  add column if not exists allow_external_heroes boolean not null default false,
  add column if not exists allowed_class_ids text[],
  add column if not exists allowed_species_ids text[],
  add column if not exists allowed_alignments text[],
  add column if not exists attr_methods text[] not null default array['3d6', '4d6']::text[],
  add column if not exists equipment_mode text not null default 'free'
    check (equipment_mode in ('free', 'packs'));

comment on column public.leagues.starting_level is 'Nivel al que se forjan los héroes nuevos para esta liga';
comment on column public.leagues.allow_external_heroes is 'Permitir héroes no forjados para esta liga / con historial en otras';
comment on column public.leagues.equipment_mode is 'free = tienda libre en forja; packs = elegir pack obligatorio';

create table if not exists public.league_equipment_packs (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues (id) on delete cascade,
  name text not null,
  description text,
  gold int not null default 0 check (gold >= 0),
  items jsonb not null default '[]'::jsonb,
  class_ids text[],
  active boolean not null default true,
  sort_index int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists league_equipment_packs_league_idx
  on public.league_equipment_packs (league_id, active, sort_index);

alter table public.league_equipment_packs enable row level security;

create policy league_equipment_packs_select on public.league_equipment_packs
  for select using (true);

create policy league_equipment_packs_admin on public.league_equipment_packs
  for all using (public.is_admin()) with check (public.is_admin());
