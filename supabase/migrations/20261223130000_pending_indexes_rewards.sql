-- Pendiente de auditoría: índices FK que el advisor marcó, y evitar
-- reaplicar PX/oro al revalidar informes históricos sin snapshot.

create index if not exists account_deletion_requests_decided_by_idx
  on public.account_deletion_requests (decided_by);
create index if not exists activity_events_actor_id_idx
  on public.activity_events (actor_id);
create index if not exists adventure_assignments_assigned_by_idx
  on public.adventure_assignments (assigned_by);
create index if not exists adventure_assignments_variant_id_idx
  on public.adventure_assignments (variant_id);
create index if not exists chronicles_author_id_idx
  on public.chronicles (author_id);
create index if not exists chronicles_league_id_idx
  on public.chronicles (league_id);
create index if not exists director_requests_decided_by_idx
  on public.director_requests (decided_by);
create index if not exists group_members_player_id_idx
  on public.group_members (player_id);
create index if not exists groups_director_id_idx
  on public.groups (director_id);
create index if not exists heroes_killed_in_report_idx
  on public.heroes (killed_in_report);
create index if not exists heroes_validated_by_idx
  on public.heroes (validated_by);
create index if not exists league_entries_group_id_idx
  on public.league_entries (group_id);
create index if not exists league_feedback_author_id_idx
  on public.league_feedback (author_id);
create index if not exists league_shop_listings_catalog_item_id_idx
  on public.league_shop_listings (catalog_item_id);
create index if not exists league_shop_listings_sold_by_hero_id_idx
  on public.league_shop_listings (sold_by_hero_id);
create index if not exists leagues_created_by_idx
  on public.leagues (created_by);
create index if not exists mission_feedback_author_id_idx
  on public.mission_feedback (author_id);
create index if not exists mission_feedback_group_id_idx
  on public.mission_feedback (group_id);
create index if not exists mission_reports_adventure_id_idx
  on public.mission_reports (adventure_id);
create index if not exists mission_reports_submitted_by_idx
  on public.mission_reports (submitted_by);
create index if not exists recruitment_posts_author_id_idx
  on public.recruitment_posts (author_id);
create index if not exists recruitment_posts_group_id_idx
  on public.recruitment_posts (group_id);
create index if not exists report_results_hero_id_idx
  on public.report_results (hero_id);
create index if not exists social_comments_user_id_idx
  on public.social_comments (user_id);

alter table public.report_results
  add column if not exists rewards_applied boolean not null default false;

comment on column public.report_results.rewards_applied is
  'True si este resultado ya sumó PX/oro al héroe; evita duplicar al revalidar informes antiguos.';

-- Los informes ya validados se dan por aplicados: el seed y el código anterior
-- no dejaron snapshot, así que no se puede reconstruir el XP previo.
update public.report_results r
   set rewards_applied = true
  from public.mission_reports mr
 where mr.id = r.report_id
   and mr.status = 'validado'
   and r.rewards_applied = false;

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
       and r.hero_id = h.id
       and r.rewards_applied = false;

    update public.heroes h
       set level = coalesce(r.level_after, h.level)
      from public.report_results r
     where r.report_id = new.id and r.hero_id = h.id and r.level_after is not null;

    -- PX/oro solo la primera vez que este resultado se aplica.
    update public.heroes h
       set xp = coalesce(h.xp, 0) + coalesce(r.xp_gained, 0),
           gold = coalesce(h.gold, 0) + coalesce(r.treasure_gold, 0)
      from public.report_results r
     where r.report_id = new.id
       and r.hero_id = h.id
       and r.rewards_applied = false;

    update public.report_results
       set rewards_applied = true
     where report_id = new.id
       and rewards_applied = false;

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

    -- Revertir PX/oro solo con snapshot (informes nuevos).
    update public.heroes h
       set xp = r.xp_before,
           gold = r.gold_before
      from public.report_results r
     where r.report_id = new.id
       and r.hero_id = h.id
       and r.xp_before is not null;

    -- Si hubo snapshot, el premio deja de estar aplicado y podrá reaplicarse.
    -- Sin snapshot (histórico) se deja rewards_applied para no duplicar al revalidar.
    update public.report_results
       set rewards_applied = false
     where report_id = new.id
       and xp_before is not null;
  end if;

  perform set_config('liga.system_update', 'off', true);
  return new;
end;
$$;
