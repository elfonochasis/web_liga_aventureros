-- Auditoría 2026-12-23: integridad de informes, avisos y karma.
-- 1) PX/oro se aplican y revierten en el mismo trigger que nivel/muerte.
-- 2) notify_user deja de ser un buzón abierto (anon/PUBLIC + cualquier autenticado).
-- 3) award_karma exige el feedback real del autor.
-- 4) search_path fijo en slugify_label; fill_public_slug no es RPC pública.

alter table public.report_results
  add column if not exists xp_before int,
  add column if not exists gold_before numeric;

comment on column public.report_results.xp_before is
  'PX del héroe justo antes de aplicar este informe validado; se restaura al anular.';
comment on column public.report_results.gold_before is
  'Oro del héroe justo antes de aplicar este informe validado; se restaura al anular.';

create or replace function public.apply_validated_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('liga.system_update', 'on', true);

  if new.status = 'validado' and old.status <> 'validado' then
    new.validated_at := now();

    -- Conserva el snapshot original si el informe se revalida tras anular.
    update public.report_results r
       set level_before = coalesce(r.level_before, h.level),
           xp_before = coalesce(r.xp_before, h.xp),
           gold_before = coalesce(r.gold_before, h.gold)
      from public.heroes h
     where r.report_id = new.id
       and r.hero_id = h.id;

    update public.heroes h
       set level = coalesce(r.level_after, h.level)
      from public.report_results r
     where r.report_id = new.id and r.hero_id = h.id and r.level_after is not null;

    -- PX/oro de todos los participantes, también los caídos en esta gesta.
    update public.heroes h
       set xp = coalesce(h.xp, 0) + coalesce(r.xp_gained, 0),
           gold = coalesce(h.gold, 0) + coalesce(r.treasure_gold, 0)
      from public.report_results r
     where r.report_id = new.id
       and r.hero_id = h.id;

    update public.heroes h
       set status = 'caido',
           died_at = coalesce(new.played_on::timestamptz, now()),
           death_cause = coalesce(r.death_cause, 'Caído en ' || (select title from public.adventures where id = new.adventure_id)),
           killed_in_report = new.id
      from public.report_results r
     where r.report_id = new.id and r.hero_id = h.id and r.died and h.status <> 'caido';
  end if;

  if old.status = 'validado' and new.status <> 'validado' then
    new.validated_at := null;

    update public.heroes
       set status = 'activo', died_at = null, death_cause = null, killed_in_report = null
     where killed_in_report = new.id;

    update public.heroes h
       set level = coalesce(
             r.level_before,
             (
               select max(r2.level_after)
                 from public.report_results r2
                 join public.mission_reports mr on mr.id = r2.report_id
                where r2.hero_id = h.id
                  and mr.status = 'validado'
                  and mr.id <> new.id
                  and r2.level_after is not null
             ),
             1
           )
      from public.report_results r
     where r.report_id = new.id
       and r.hero_id = h.id
       and r.level_after is not null;

    -- Solo revertir PX/oro si hay snapshot (informes nuevos). Los históricos no se tocan.
    update public.heroes h
       set xp = r.xp_before,
           gold = r.gold_before
      from public.report_results r
     where r.report_id = new.id
       and r.hero_id = h.id
       and r.xp_before is not null;
  end if;

  perform set_config('liga.system_update', 'off', true);
  return new;
end;
$$;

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
  caller uuid := auth.uid();
  href text := nullif(trim(p_href), '');
  allowed boolean := false;
begin
  if caller is null then
    raise exception 'No autenticado';
  end if;
  if p_user is null or p_kind is null or nullif(trim(p_title), '') is null then
    return null;
  end if;

  if href is not null then
    if left(href, 1) <> '/' or left(href, 2) = '//' or href ~ '[[:cntrl:]]' then
      href := null;
    end if;
  end if;

  allowed := public.is_admin()
    or caller = p_user
    or exists (select 1 from public.profiles pr where pr.id = p_user and pr.role = 'admin')
    or exists (
      select 1
        from public.groups g
       where g.director_id = caller
         and (
           exists (select 1 from public.group_members gm where gm.group_id = g.id and gm.player_id = p_user)
           or exists (select 1 from public.heroes h where h.group_id = g.id and h.owner_id = p_user)
         )
    )
    or exists (
      select 1
        from public.groups g
       where g.director_id = p_user
         and (
           g.director_id = caller
           or exists (select 1 from public.group_members gm where gm.group_id = g.id and gm.player_id = caller)
           or exists (select 1 from public.heroes h where h.group_id = g.id and h.owner_id = caller)
         )
    );

  if not allowed then
    raise exception 'No puedes avisar a ese aventurero';
  end if;

  insert into public.notifications (user_id, kind, title, body, href, ref_type, ref_id)
  values (p_user, p_kind, left(trim(p_title), 200), left(p_body, 2000), href, p_ref_type, p_ref_id)
  returning id into nid;
  return nid;
end;
$$;

revoke all on function public.notify_user(uuid, text, text, text, text, text, uuid) from public;
revoke all on function public.notify_user(uuid, text, text, text, text, text, uuid) from anon;
grant execute on function public.notify_user(uuid, text, text, text, text, text, uuid) to authenticated, service_role;

create or replace function public.award_karma(
  p_user uuid,
  p_delta integer,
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
  caller uuid := auth.uid();
  admin boolean := public.is_admin();
begin
  if p_user is null or p_delta = 0 then
    return;
  end if;

  if caller is null then
    raise exception 'No autenticado';
  end if;
  if not admin and caller is distinct from p_user then
    raise exception 'No puedes otorgar karma a otro aventurero';
  end if;
  if not admin and (p_delta < 1 or p_delta > 20) then
    raise exception 'Cantidad de karma no permitida';
  end if;
  if not admin and p_reason not in ('mission_feedback', 'league_feedback', 'mission_played') then
    raise exception 'Motivo de karma no permitido';
  end if;

  if not admin and p_reason = 'mission_feedback' then
    if p_ref_id is null or not exists (
      select 1 from public.mission_feedback mf
       where mf.report_id = p_ref_id and mf.author_id = caller
    ) then
      raise exception 'El karma de gesta exige una valoración propia';
    end if;
  end if;
  if not admin and p_reason = 'league_feedback' then
    if p_ref_id is null or not exists (
      select 1 from public.league_feedback lf
       where lf.league_id = p_ref_id and lf.author_id = caller
    ) then
      raise exception 'El karma de liga exige una encuesta propia';
    end if;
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

alter function public.slugify_label(raw text) set search_path = public;

revoke all on function public.fill_public_slug() from public;
revoke all on function public.fill_public_slug() from anon, authenticated;
