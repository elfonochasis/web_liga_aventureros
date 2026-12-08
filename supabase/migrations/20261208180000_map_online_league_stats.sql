-- Compañías online, mapa de misiones, config de ligas y feedback post-misión.

-- ---------------------------------------------------------------- groups online
alter table public.groups
  add column if not exists is_online boolean not null default false;

comment on column public.groups.is_online is 'true = mesa online (no presencial); región/ciudad opcionales';

-- ---------------------------------------------------------------- adventures map + config
alter table public.adventures
  add column if not exists map_x numeric check (map_x is null or (map_x >= 0 and map_x <= 100)),
  add column if not exists map_y numeric check (map_y is null or (map_y >= 0 and map_y <= 100)),
  add column if not exists map_label text,
  add column if not exists points_multiplier numeric not null default 1,
  add column if not exists estimated_sessions int,
  add column if not exists director_notes text,
  add column if not exists tags text[] not null default '{}';

comment on column public.adventures.map_x is '% horizontal sobre el mapa de la Marca (0-100)';
comment on column public.adventures.map_y is '% vertical sobre el mapa de la Marca (0-100)';

-- ---------------------------------------------------------------- leagues config
alter table public.leagues
  add column if not exists format text not null default 'temporada'
    check (format in ('temporada', 'oneshot')),
  add column if not exists max_groups int,
  add column if not exists min_heroes_per_group int,
  add column if not exists max_heroes_per_group int,
  add column if not exists registration_closes_on date,
  add column if not exists allow_late_join boolean not null default false,
  add column if not exists require_validated_heroes boolean not null default true,
  add column if not exists scoring_notes text;

comment on column public.leagues.format is 'temporada = varias misiones; oneshot = liga de una misión';

-- ---------------------------------------------------------------- mission feedback
create table if not exists public.mission_feedback (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.mission_reports (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  league_id uuid not null references public.leagues (id) on delete cascade,
  adventure_id uuid not null references public.adventures (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  difficulty_felt int check (difficulty_felt is null or difficulty_felt between 1 and 5),
  duration_hours numeric,
  body text,
  created_at timestamptz not null default now()
);

create index if not exists mission_feedback_league_idx on public.mission_feedback (league_id, created_at desc);
create index if not exists mission_feedback_adventure_idx on public.mission_feedback (adventure_id);

alter table public.mission_feedback enable row level security;

create policy mission_feedback_select_admin on public.mission_feedback
  for select using (public.is_admin() or auth.uid() = author_id);

create policy mission_feedback_insert_author on public.mission_feedback
  for insert to authenticated
  with check (auth.uid() = author_id);

create policy mission_feedback_update_author on public.mission_feedback
  for update to authenticated
  using (auth.uid() = author_id or public.is_admin())
  with check (auth.uid() = author_id or public.is_admin());
