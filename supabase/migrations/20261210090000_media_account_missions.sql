-- =====================================================================
-- Media (avatares/retratos), solicitud de baja de cuenta,
-- resultados públicos de misión y refuerzo director≠jugador en liga.
-- =====================================================================

-- ---------------------------------------------------------------- media bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  2097152,
  array['image/webp', 'image/png', 'image/jpeg', 'image/gif']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists media_public_read on storage.objects;
create policy media_public_read on storage.objects
  for select using (bucket_id = 'media');

drop policy if exists media_owner_insert on storage.objects;
create policy media_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists media_owner_update on storage.objects;
create policy media_owner_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists media_owner_delete on storage.objects;
create policy media_owner_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------- account deletion requests
create table if not exists public.account_deletion_requests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  reason      text,
  status      text not null default 'pendiente'
                check (status in ('pendiente', 'aprobada', 'rechazada')),
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  decided_by  uuid references public.profiles (id) on delete set null,
  admin_note  text
);

create unique index if not exists account_deletion_pending_uidx
  on public.account_deletion_requests (user_id)
  where status = 'pendiente';

alter table public.account_deletion_requests enable row level security;

drop policy if exists account_deletion_select_own on public.account_deletion_requests;
create policy account_deletion_select_own on public.account_deletion_requests
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists account_deletion_insert_own on public.account_deletion_requests;
create policy account_deletion_insert_own on public.account_deletion_requests
  for insert to authenticated
  with check (user_id = auth.uid() and status = 'pendiente');

drop policy if exists account_deletion_admin on public.account_deletion_requests;
create policy account_deletion_admin on public.account_deletion_requests
  for update using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- mission results (public totals when closed)
create or replace function public.adventure_results_ready(p_league_id uuid)
returns table (adventure_id uuid)
language sql
stable
security definer
set search_path = public
as $$
  with approved as (
    select group_id
    from public.league_entries
    where league_id = p_league_id and status = 'aprobada'
  ),
  approved_count as (
    select count(*)::int as n from approved
  )
  select a.id
  from public.adventures a
  cross join approved_count ac
  where a.league_id = p_league_id
    and ac.n > 0
    and (a.available_until is null or a.available_until < current_date)
    and not exists (
      select 1 from approved ap
      where not exists (
        select 1
        from public.mission_reports mr
        where mr.adventure_id = a.id
          and mr.group_id = ap.group_id
          and mr.status <> 'rechazado'
      )
    );
$$;

grant execute on function public.adventure_results_ready(uuid) to anon, authenticated;

create or replace function public.adventure_mission_totals(p_adventure_id uuid)
returns table (
  adventure_id uuid,
  title text,
  companies int,
  enemies_defeated bigint,
  treasure_gold numeric,
  xp_gained bigint,
  fallen bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  lid uuid;
  ready boolean;
begin
  select a.league_id into lid from public.adventures a where a.id = p_adventure_id;
  if lid is null then
    return;
  end if;

  select exists (
    select 1 from public.adventure_results_ready(lid) r where r.adventure_id = p_adventure_id
  ) into ready;

  if not ready then
    return;
  end if;

  return query
  select
    a.id,
    a.title,
    count(distinct mr.group_id)::int,
    coalesce(sum(rr.enemies_defeated), 0)::bigint,
    coalesce(sum(rr.treasure_gold), 0),
    coalesce(sum(rr.xp_gained), 0)::bigint,
    coalesce(sum(case when rr.died then 1 else 0 end), 0)::bigint
  from public.adventures a
  join public.mission_reports mr
    on mr.adventure_id = a.id and mr.status = 'validado'
  left join public.report_results rr on rr.report_id = mr.id
  where a.id = p_adventure_id
  group by a.id, a.title;
end;
$$;

grant execute on function public.adventure_mission_totals(uuid) to anon, authenticated;

-- Staff pack: briefing/description/pdf only for admin or director enrolled in the league.
create or replace function public.adventure_staff_pack(p_adventure_id uuid)
returns table (
  id uuid,
  league_id uuid,
  title text,
  summary text,
  description text,
  briefing text,
  player_brief text,
  difficulty int,
  recommended_level text,
  available_from date,
  available_until date,
  pdf_path text,
  pdf_url text,
  map_label text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  ok boolean := false;
  lid uuid;
begin
  select a.league_id into lid from public.adventures a where a.id = p_adventure_id;
  if lid is null then
    return;
  end if;

  if public.is_admin() then
    ok := true;
  else
    select exists (
      select 1
      from public.league_entries le
      join public.groups g on g.id = le.group_id
      where le.league_id = lid
        and le.status <> 'rechazada'
        and g.director_id = auth.uid()
    ) into ok;
  end if;

  if not ok then
    return;
  end if;

  return query
  select
    a.id, a.league_id, a.title, a.summary, a.description, a.briefing, a.player_brief,
    a.difficulty, a.recommended_level, a.available_from, a.available_until,
    a.pdf_path, a.pdf_url, a.map_label
  from public.adventures a
  where a.id = p_adventure_id;
end;
$$;

grant execute on function public.adventure_staff_pack(uuid) to authenticated;
