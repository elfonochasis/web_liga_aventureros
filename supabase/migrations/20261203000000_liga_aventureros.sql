-- =====================================================================
--  LA LIGA DE AVENTUREROS — La Marca del Este
--  Esquema completo: perfiles, ligas, aventuras, grupos, héroes,
--  informes de misión, crónicas, clasificaciones y cementerio.
-- =====================================================================

-- ---------------------------------------------------------------------
--  Tipos enumerados
-- ---------------------------------------------------------------------
create type public.app_role      as enum ('admin', 'director', 'jugador');
create type public.hero_status   as enum ('activo', 'retirado', 'caido');
create type public.league_status as enum ('borrador', 'inscripcion', 'en_curso', 'finalizada');
create type public.report_status as enum ('pendiente', 'validado', 'rechazado');
create type public.entry_status  as enum ('pendiente', 'aprobada', 'rechazada');

-- ---------------------------------------------------------------------
--  Perfiles (1:1 con auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null default 'Aventurero anónimo',
  role          public.app_role not null default 'jugador',
  avatar_url    text,
  bio           text,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  Ligas
-- ---------------------------------------------------------------------
create table public.leagues (
  id                        uuid primary key default gen_random_uuid(),
  slug                      text not null unique,
  name                      text not null,
  tagline                   text,
  description               text,
  game_system               text default 'Aventuras en la Marca del Este',
  rules                     text,           -- reglas de la liga (markdown ligero)
  hero_creation_guidelines  text,           -- pautas para crear héroes
  periodicity               text,           -- p.ej. "Una misión cada dos semanas"
  prizes                    text,           -- premios (opcional)
  max_level                 int  default 10,
  starts_on                 date,
  ends_on                   date,
  status                    public.league_status not null default 'borrador',
  banner_url                text,
  -- Pesos de puntuación configurables por liga
  points_per_enemy          numeric not null default 1,
  points_per_gold           numeric not null default 0.01,
  points_per_xp             numeric not null default 0.01,
  points_per_mission        numeric not null default 10,
  death_penalty             numeric not null default 25,
  created_by                uuid references public.profiles (id) on delete set null,
  created_at                timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  Aventuras / misiones de cada liga
-- ---------------------------------------------------------------------
create table public.adventures (
  id                 uuid primary key default gen_random_uuid(),
  league_id          uuid not null references public.leagues (id) on delete cascade,
  title              text not null,
  summary            text,
  description        text,
  difficulty         int  not null default 2 check (difficulty between 1 and 5),
  recommended_level  text,
  available_from     date,
  available_until    date,
  order_index        int  not null default 0,
  created_at         timestamptz not null default now()
);
create index on public.adventures (league_id, order_index);

-- ---------------------------------------------------------------------
--  Grupos (compañías de aventureros) y miembros
-- ---------------------------------------------------------------------
create table public.groups (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  motto        text,
  description  text,
  emblem_url   text,
  director_id  uuid not null references public.profiles (id) on delete restrict,
  created_at   timestamptz not null default now()
);

-- Código de invitación separado para que no sea público
create table public.group_invites (
  group_id  uuid primary key references public.groups (id) on delete cascade,
  code      text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8))
);

create table public.group_members (
  group_id   uuid not null references public.groups (id) on delete cascade,
  player_id  uuid not null references public.profiles (id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (group_id, player_id)
);

-- Inscripción de un grupo en una liga
create table public.league_entries (
  id            uuid primary key default gen_random_uuid(),
  league_id     uuid not null references public.leagues (id) on delete cascade,
  group_id      uuid not null references public.groups (id) on delete cascade,
  status        public.entry_status not null default 'pendiente',
  requested_at  timestamptz not null default now(),
  decided_at    timestamptz,
  unique (league_id, group_id)
);

-- ---------------------------------------------------------------------
--  Héroes
-- ---------------------------------------------------------------------
create table public.heroes (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null references public.profiles (id) on delete cascade,
  group_id           uuid references public.groups (id) on delete set null,
  name               text not null,
  ancestry           text,               -- raza / linaje
  class              text,               -- clase
  level              int  not null default 1 check (level >= 0),
  alignment          text,
  portrait_url       text,
  backstory          text,
  status             public.hero_status not null default 'activo',
  validated          boolean not null default false,
  validated_by       uuid references public.profiles (id) on delete set null,
  validated_at       timestamptz,
  retired_at         timestamptz,
  died_at            timestamptz,
  death_cause        text,
  epitaph            text,
  killed_in_report   uuid,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index on public.heroes (owner_id);
create index on public.heroes (group_id);

-- ---------------------------------------------------------------------
--  Informes de misión y resultados por héroe
-- ---------------------------------------------------------------------
create table public.mission_reports (
  id            uuid primary key default gen_random_uuid(),
  league_id     uuid not null references public.leagues (id) on delete cascade,
  adventure_id  uuid not null references public.adventures (id),  -- NO ACTION: permite borrar la liga en cascada
  group_id      uuid not null references public.groups (id) on delete cascade,
  submitted_by  uuid references public.profiles (id) on delete set null,
  played_on     date not null default current_date,
  summary       text,                     -- relato de la sesión
  status        public.report_status not null default 'pendiente',
  validated_at  timestamptz,
  review_notes  text,
  created_at    timestamptz not null default now()
);
create index on public.mission_reports (league_id, status);
create index on public.mission_reports (group_id);

alter table public.heroes
  add constraint heroes_killed_in_report_fkey
  foreign key (killed_in_report) references public.mission_reports (id) on delete set null;

create table public.report_results (
  id                uuid primary key default gen_random_uuid(),
  report_id         uuid not null references public.mission_reports (id) on delete cascade,
  hero_id           uuid not null references public.heroes (id) on delete cascade,
  enemies_defeated  int     not null default 0 check (enemies_defeated >= 0),
  treasure_gold     numeric not null default 0 check (treasure_gold >= 0),
  xp_gained         int     not null default 0 check (xp_gained >= 0),
  level_after       int,
  died              boolean not null default false,
  death_cause       text,
  notable_deed      text,
  unique (report_id, hero_id)
);

-- ---------------------------------------------------------------------
--  Crónicas (narrativa general de la competición)
-- ---------------------------------------------------------------------
create table public.chronicles (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  title         text not null,
  excerpt       text,
  body          text not null default '',
  cover_url     text,
  league_id     uuid references public.leagues (id) on delete set null,
  author_id     uuid references public.profiles (id) on delete set null,
  published     boolean not null default false,
  published_at  timestamptz,
  created_at    timestamptz not null default now()
);

-- =====================================================================
--  Funciones auxiliares (security definer para evitar recursión RLS)
-- =====================================================================
create or replace function public.current_app_role()
returns public.app_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_director_of(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.groups where id = gid and director_id = auth.uid());
$$;

create or replace function public.is_member_of(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = gid and player_id = auth.uid());
$$;

create or replace function public.report_group(rid uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select group_id from public.mission_reports where id = rid;
$$;

create or replace function public.report_status_of(rid uuid)
returns public.report_status language sql stable security definer set search_path = public as $$
  select status from public.mission_reports where id = rid;
$$;

-- =====================================================================
--  Triggers
-- =====================================================================

-- Crear perfil al registrarse
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Solo un administrador (o el editor SQL / service role) puede cambiar roles
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Solo el administrador puede cambiar roles';
  end if;
  return new;
end;
$$;

create trigger guard_profile_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Código de invitación automático al crear grupo
create or replace function public.create_group_invite()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.group_invites (group_id) values (new.id);
  return new;
end;
$$;

create trigger create_group_invite
  after insert on public.groups
  for each row execute function public.create_group_invite();

-- Protección de héroes: el jugador no puede auto-validarse ni declararse caído;
-- si cambia datos esenciales de un héroe validado, vuelve a revisión.
create or replace function public.guard_hero_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  privileged boolean := auth.uid() is null
                        or coalesce(current_setting('liga.system_update', true), '') = 'on'
                        or public.is_admin()
                        or (old.group_id is not null and public.is_director_of(old.group_id));
begin
  new.updated_at := now();

  if not privileged then
    if new.validated is distinct from old.validated
       or new.validated_by is distinct from old.validated_by then
      raise exception 'Solo el director del grupo puede validar héroes';
    end if;
    if new.status = 'caido' and old.status <> 'caido' then
      raise exception 'La muerte de un héroe la certifica el director mediante un informe de misión';
    end if;
    if old.status = 'caido' and new.status <> 'caido' then
      raise exception 'Los muertos no regresan sin la venia del director';
    end if;
    if new.level is distinct from old.level then
      raise exception 'El nivel solo cambia mediante informes validados o por el director';
    end if;
    if old.validated and (new.name is distinct from old.name
        or new.class is distinct from old.class
        or new.ancestry is distinct from old.ancestry
        or new.group_id is distinct from old.group_id) then
      new.validated := false;
      new.validated_by := null;
      new.validated_at := null;
    end if;
    if new.group_id is not null and new.group_id is distinct from old.group_id
       and not public.is_member_of(new.group_id) then
      raise exception 'Debes pertenecer al grupo para asignarle un héroe';
    end if;
  end if;

  if new.status = 'retirado' and old.status <> 'retirado' then
    new.retired_at := now();
  end if;
  if new.status = 'caido' and old.status <> 'caido' and new.died_at is null then
    new.died_at := now();
  end if;
  if new.validated and not old.validated then
    new.validated_at := now();
    new.validated_by := coalesce(new.validated_by, auth.uid());
  end if;
  return new;
end;
$$;

create trigger guard_hero_update
  before update on public.heroes
  for each row execute function public.guard_hero_update();

-- Al validar un informe: aplicar muertes y niveles a los héroes
create or replace function public.apply_validated_report()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform set_config('liga.system_update', 'on', true);

  if new.status = 'validado' and old.status <> 'validado' then
    new.validated_at := now();

    update public.heroes h
       set level = coalesce(r.level_after, h.level)
      from public.report_results r
     where r.report_id = new.id and r.hero_id = h.id and r.level_after is not null;

    update public.heroes h
       set status = 'caido',
           died_at = coalesce(new.played_on::timestamptz, now()),
           death_cause = coalesce(r.death_cause, 'Caído en ' || (select title from public.adventures where id = new.adventure_id)),
           killed_in_report = new.id
      from public.report_results r
     where r.report_id = new.id and r.hero_id = h.id and r.died and h.status <> 'caido';
  end if;

  -- Si el administrador anula un informe validado, los caídos en él regresan
  if old.status = 'validado' and new.status <> 'validado' then
    new.validated_at := null;
    update public.heroes
       set status = 'activo', died_at = null, death_cause = null, killed_in_report = null
     where killed_in_report = new.id;
  end if;

  perform set_config('liga.system_update', 'off', true);
  return new;
end;
$$;

create trigger apply_validated_report
  before update on public.mission_reports
  for each row execute function public.apply_validated_report();

-- Unirse a un grupo con código de invitación
create or replace function public.join_group(invite_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  gid uuid;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión';
  end if;
  select group_id into gid from public.group_invites where code = upper(trim(invite_code));
  if gid is null then
    raise exception 'Código de invitación no válido';
  end if;
  insert into public.group_members (group_id, player_id) values (gid, auth.uid())
  on conflict do nothing;
  return gid;
end;
$$;

-- Regenerar código (director o admin)
create or replace function public.regenerate_invite(gid uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  new_code text := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
begin
  if not (public.is_admin() or public.is_director_of(gid)) then
    raise exception 'Sin permiso';
  end if;
  update public.group_invites set code = new_code where group_id = gid;
  return new_code;
end;
$$;

-- =====================================================================
--  Vistas: clasificaciones y cementerio (solo informes validados)
-- =====================================================================
create or replace view public.hero_league_stats
with (security_invoker = true) as
select
  l.id                                   as league_id,
  h.id                                   as hero_id,
  h.name                                 as hero_name,
  h.class, h.ancestry, h.level, h.status, h.portrait_url,
  g.id                                   as group_id,
  g.name                                 as group_name,
  count(distinct mr.id)                  as missions,
  coalesce(sum(rr.enemies_defeated), 0)  as enemies_defeated,
  coalesce(sum(rr.treasure_gold), 0)     as treasure_gold,
  coalesce(sum(rr.xp_gained), 0)         as xp_gained,
  bool_or(rr.died)                       as died,
  round(
      coalesce(sum(rr.enemies_defeated), 0) * l.points_per_enemy
    + coalesce(sum(rr.treasure_gold), 0)    * l.points_per_gold
    + coalesce(sum(rr.xp_gained), 0)        * l.points_per_xp
    + count(distinct mr.id)                 * l.points_per_mission
    - (case when bool_or(rr.died) then l.death_penalty else 0 end)
  , 1)                                   as points
from public.report_results rr
join public.mission_reports mr on mr.id = rr.report_id and mr.status = 'validado'
join public.leagues l          on l.id = mr.league_id
join public.heroes h           on h.id = rr.hero_id
join public.groups g           on g.id = mr.group_id
group by l.id, h.id, g.id;

create or replace view public.group_league_stats
with (security_invoker = true) as
select
  l.id                                   as league_id,
  g.id                                   as group_id,
  g.name                                 as group_name,
  g.motto,
  g.emblem_url,
  count(distinct mr.id)                  as missions,
  coalesce(sum(rr.enemies_defeated), 0)  as enemies_defeated,
  coalesce(sum(rr.treasure_gold), 0)     as treasure_gold,
  coalesce(sum(rr.xp_gained), 0)         as xp_gained,
  count(*) filter (where rr.died)        as fallen,
  round(
      coalesce(sum(rr.enemies_defeated), 0) * l.points_per_enemy
    + coalesce(sum(rr.treasure_gold), 0)    * l.points_per_gold
    + coalesce(sum(rr.xp_gained), 0)        * l.points_per_xp
    + count(distinct mr.id)                 * l.points_per_mission
    - count(*) filter (where rr.died)       * l.death_penalty
  , 1)                                   as points
from public.mission_reports mr
join public.leagues l        on l.id = mr.league_id
join public.groups g         on g.id = mr.group_id
left join public.report_results rr on rr.report_id = mr.id
where mr.status = 'validado'
group by l.id, g.id;

create or replace view public.fallen_heroes
with (security_invoker = true) as
select
  h.id, h.name, h.class, h.ancestry, h.level, h.portrait_url,
  h.died_at, h.death_cause, h.epitaph, h.created_at,
  p.display_name         as player_name,
  g.id                   as group_id,
  g.name                 as group_name,
  a.title                as adventure_title,
  l.name                 as league_name,
  l.slug                 as league_slug
from public.heroes h
join public.profiles p             on p.id = h.owner_id
left join public.groups g          on g.id = h.group_id
left join public.mission_reports mr on mr.id = h.killed_in_report
left join public.adventures a      on a.id = mr.adventure_id
left join public.leagues l         on l.id = mr.league_id
where h.status = 'caido';

-- =====================================================================
--  Row Level Security
-- =====================================================================
alter table public.profiles        enable row level security;
alter table public.leagues         enable row level security;
alter table public.adventures      enable row level security;
alter table public.groups          enable row level security;
alter table public.group_invites   enable row level security;
alter table public.group_members   enable row level security;
alter table public.league_entries  enable row level security;
alter table public.heroes          enable row level security;
alter table public.mission_reports enable row level security;
alter table public.report_results  enable row level security;
alter table public.chronicles      enable row level security;

-- PROFILES
create policy "perfiles visibles"        on public.profiles for select using (true);
create policy "editar mi perfil"         on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "admin edita perfiles"     on public.profiles for update using (public.is_admin());

-- LEAGUES
create policy "ligas publicadas"         on public.leagues for select using (status <> 'borrador' or public.is_admin());
create policy "admin gestiona ligas"     on public.leagues for all using (public.is_admin()) with check (public.is_admin());

-- ADVENTURES
create policy "aventuras visibles"       on public.adventures for select
  using (exists (select 1 from public.leagues l where l.id = league_id and (l.status <> 'borrador' or public.is_admin())));
create policy "admin gestiona aventuras" on public.adventures for all using (public.is_admin()) with check (public.is_admin());

-- GROUPS
create policy "grupos visibles"          on public.groups for select using (true);
create policy "directores crean grupos"  on public.groups for insert
  with check (director_id = auth.uid() and public.current_app_role() in ('director', 'admin'));
create policy "director edita su grupo"  on public.groups for update
  using (director_id = auth.uid() or public.is_admin())
  with check (director_id = auth.uid() or public.is_admin());
create policy "director borra su grupo"  on public.groups for delete using (director_id = auth.uid() or public.is_admin());

-- GROUP INVITES (solo director y admin)
create policy "ver código de invitación" on public.group_invites for select
  using (public.is_director_of(group_id) or public.is_admin());

-- GROUP MEMBERS
create policy "miembros visibles"        on public.group_members for select using (true);
create policy "director añade miembros"  on public.group_members for insert
  with check (public.is_director_of(group_id) or public.is_admin());
create policy "salir o expulsar"         on public.group_members for delete
  using (player_id = auth.uid() or public.is_director_of(group_id) or public.is_admin());

-- LEAGUE ENTRIES
create policy "inscripciones visibles"   on public.league_entries for select using (true);
create policy "director inscribe grupo"  on public.league_entries for insert
  with check (public.is_director_of(group_id) and status = 'pendiente'
              and exists (select 1 from public.leagues l where l.id = league_id and l.status in ('inscripcion', 'en_curso')));
create policy "director retira grupo"    on public.league_entries for delete
  using ((public.is_director_of(group_id) and status = 'pendiente') or public.is_admin());
create policy "admin decide inscripción" on public.league_entries for update using (public.is_admin()) with check (public.is_admin());

-- HEROES
create policy "héroes visibles"          on public.heroes for select using (true);
create policy "jugador crea héroe"       on public.heroes for insert
  with check (owner_id = auth.uid() and validated = false and status = 'activo'
              and (group_id is null or public.is_member_of(group_id)));
create policy "dueño, director o admin editan" on public.heroes for update
  using (owner_id = auth.uid() or public.is_director_of(group_id) or public.is_admin());
create policy "dueño borra héroe no validado" on public.heroes for delete
  using ((owner_id = auth.uid() and validated = false) or public.is_admin());

-- MISSION REPORTS
create policy "informes visibles"        on public.mission_reports for select
  using (status = 'validado' or public.is_director_of(group_id) or public.is_member_of(group_id) or public.is_admin());
create policy "director registra informe" on public.mission_reports for insert
  with check (public.is_director_of(group_id) and status = 'pendiente'
              and exists (select 1 from public.league_entries e
                          where e.league_id = mission_reports.league_id
                            and e.group_id = mission_reports.group_id
                            and e.status = 'aprobada'));
create policy "director edita informe pendiente" on public.mission_reports for update
  using ((public.is_director_of(group_id) and status = 'pendiente') or public.is_admin())
  with check (public.is_director_of(group_id) or public.is_admin());
create policy "director borra informe pendiente" on public.mission_reports for delete
  using ((public.is_director_of(group_id) and status = 'pendiente') or public.is_admin());

-- REPORT RESULTS
create policy "resultados visibles"      on public.report_results for select
  using (public.report_status_of(report_id) = 'validado'
         or public.is_director_of(public.report_group(report_id))
         or public.is_member_of(public.report_group(report_id))
         or public.is_admin());
create policy "director gestiona resultados" on public.report_results for all
  using ((public.is_director_of(public.report_group(report_id)) and public.report_status_of(report_id) = 'pendiente') or public.is_admin())
  with check (
    ((public.is_director_of(public.report_group(report_id)) and public.report_status_of(report_id) = 'pendiente') or public.is_admin())
    and exists (select 1 from public.heroes h where h.id = hero_id and h.group_id = public.report_group(report_id))
  );

-- CHRONICLES
create policy "crónicas publicadas"      on public.chronicles for select using (published or public.is_admin());
create policy "admin gestiona crónicas"  on public.chronicles for all using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
--  Permisos de la API
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.join_group(text) to authenticated;
grant execute on function public.regenerate_invite(uuid) to authenticated;
revoke execute on function public.join_group(text) from anon;
revoke execute on function public.regenerate_invite(uuid) from anon;
