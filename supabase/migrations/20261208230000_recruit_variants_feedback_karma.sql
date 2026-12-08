-- Reclutamiento, variantes de aventura, feedback multi-autor, karma.

-- ---------------------------------------------------------------- recruitment
create table if not exists public.recruitment_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('company_seeking_players', 'player_seeking_table')),
  group_id uuid references public.groups (id) on delete cascade,
  modality text not null default 'ambas'
    check (modality in ('online', 'presencial', 'ambas')),
  region text,
  province text,
  city text,
  title text not null,
  body text,
  slots_needed int check (slots_needed is null or slots_needed > 0),
  contact_note text,
  status text not null default 'abierto' check (status in ('abierto', 'cerrado')),
  expires_on date,
  created_at timestamptz not null default now(),
  constraint recruitment_company_needs_group check (
    (kind = 'company_seeking_players' and group_id is not null)
    or (kind = 'player_seeking_table')
  )
);

create index if not exists recruitment_posts_open_idx
  on public.recruitment_posts (status, modality, created_at desc);

alter table public.recruitment_posts enable row level security;

create policy recruitment_posts_select on public.recruitment_posts
  for select using (status = 'abierto' or auth.uid() = author_id or public.is_admin());

create policy recruitment_posts_insert on public.recruitment_posts
  for insert to authenticated
  with check (
    auth.uid() = author_id
    and (
      kind = 'player_seeking_table'
      or (kind = 'company_seeking_players' and group_id is not null and public.is_director_of(group_id))
    )
  );

create policy recruitment_posts_update on public.recruitment_posts
  for update to authenticated
  using (auth.uid() = author_id or public.is_admin())
  with check (auth.uid() = author_id or public.is_admin());

create policy recruitment_posts_delete on public.recruitment_posts
  for delete to authenticated
  using (auth.uid() = author_id or public.is_admin());

-- ---------------------------------------------------------------- adventure variants + player brief
alter table public.adventures
  add column if not exists player_brief text;

comment on column public.adventures.player_brief is
  'Texto corto para jugadores de compañías despachadas (no sustituye briefing de DJ)';

create table if not exists public.adventure_variants (
  id uuid primary key default gen_random_uuid(),
  adventure_id uuid not null references public.adventures (id) on delete cascade,
  name text not null,
  sort_index int not null default 0,
  briefing text,
  rewards jsonb not null default '[]'::jsonb,
  rewards_notes text,
  director_notes text,
  pdf_path text,
  pdf_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists adventure_variants_adv_idx
  on public.adventure_variants (adventure_id, active, sort_index);

alter table public.adventure_assignments
  add column if not exists variant_id uuid references public.adventure_variants (id) on delete set null;

alter table public.adventure_variants enable row level security;

-- Lectura: admin, o director de grupo con assignment a esa aventura
create policy adventure_variants_select on public.adventure_variants
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.adventure_assignments aa
      where aa.adventure_id = adventure_variants.adventure_id
        and aa.variant_id = adventure_variants.id
        and public.is_director_of(aa.group_id)
    )
  );

create policy adventure_variants_admin on public.adventure_variants
  for all using (public.is_admin()) with check (public.is_admin());

-- Catálogo de aventuras: ligas no borrador (la UI/jugador usa player_dispatched_missions
-- para no proyectar briefing/PDF; el paquete DJ vive también en adventure_variants).
drop policy if exists "aventuras visibles" on public.adventures;

create policy adventures_select_visible on public.adventures
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.leagues l
      where l.id = adventures.league_id and l.status <> 'borrador'
    )
  );

-- Vista segura para jugadores: sin briefing ni PDF
create or replace view public.player_dispatched_missions
with (security_invoker = true) as
select
  aa.id as assignment_id,
  aa.group_id,
  aa.league_id,
  aa.status as assignment_status,
  aa.assigned_at,
  a.id as adventure_id,
  a.title,
  a.player_brief,
  a.difficulty,
  a.recommended_level,
  a.map_label,
  l.name as league_name,
  l.slug as league_slug
from public.adventure_assignments aa
join public.adventures a on a.id = aa.adventure_id
join public.leagues l on l.id = aa.league_id
where aa.status in ('enviada', 'aceptada', 'jugada');

grant select on public.player_dispatched_missions to authenticated, anon;

-- ---------------------------------------------------------------- mission feedback multi-autor
alter table public.mission_feedback drop constraint if exists mission_feedback_report_id_key;

alter table public.mission_feedback
  add column if not exists role text not null default 'director'
    check (role in ('director', 'player'));

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'mission_feedback_report_author_uidx'
  ) then
    alter table public.mission_feedback
      add constraint mission_feedback_report_author_uidx unique (report_id, author_id);
  end if;
end $$;

-- ---------------------------------------------------------------- league feedback
create table if not exists public.league_feedback (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('director', 'player')),
  rating int not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  unique (league_id, author_id)
);

create index if not exists league_feedback_league_idx on public.league_feedback (league_id, created_at desc);

alter table public.league_feedback enable row level security;

create policy league_feedback_select on public.league_feedback
  for select using (public.is_admin() or auth.uid() = author_id);

create policy league_feedback_insert on public.league_feedback
  for insert to authenticated
  with check (auth.uid() = author_id);

create policy league_feedback_update on public.league_feedback
  for update to authenticated
  using (auth.uid() = author_id or public.is_admin())
  with check (auth.uid() = author_id or public.is_admin());

-- ---------------------------------------------------------------- karma
alter table public.profiles
  add column if not exists karma int not null default 0;

create table if not exists public.karma_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta int not null,
  reason text not null,
  ref_type text,
  ref_id uuid,
  created_at timestamptz not null default now()
);

create unique index if not exists karma_events_idempotent_uidx
  on public.karma_events (user_id, reason, ref_type, ref_id)
  where ref_id is not null;

create index if not exists karma_events_user_idx on public.karma_events (user_id, created_at desc);

alter table public.karma_events enable row level security;

create policy karma_events_select on public.karma_events
  for select using (auth.uid() = user_id or public.is_admin());

create policy karma_events_admin_all on public.karma_events
  for all using (public.is_admin()) with check (public.is_admin());

-- Otorga karma de forma idempotente (security definer).
create or replace function public.award_karma(
  p_user uuid,
  p_delta int,
  p_reason text,
  p_ref_type text default null,
  p_ref_id uuid default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted int;
begin
  if p_user is null or p_delta = 0 then
    return;
  end if;
  if p_ref_id is not null then
    insert into public.karma_events (user_id, delta, reason, ref_type, ref_id)
    values (p_user, p_delta, p_reason, p_ref_type, p_ref_id)
    on conflict (user_id, reason, ref_type, ref_id) where ref_id is not null do nothing;
    get diagnostics inserted = row_count;
    if inserted = 0 then
      return;
    end if;
  else
    insert into public.karma_events (user_id, delta, reason, ref_type, ref_id)
    values (p_user, p_delta, p_reason, p_ref_type, p_ref_id);
  end if;
  update public.profiles set karma = karma + p_delta where id = p_user;
end;
$$;

grant execute on function public.award_karma(uuid, int, text, text, uuid) to authenticated;
