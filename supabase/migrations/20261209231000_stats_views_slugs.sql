-- Incluye slugs públicos en vistas de clasificación y cementerio.

drop view if exists public.group_league_stats;
drop view if exists public.hero_league_stats;
drop view if exists public.fallen_heroes;

create view public.hero_league_stats
with (security_invoker = true) as
with hero_missions as (
  select
    mr.league_id,
    mr.group_id,
    rr.hero_id,
    mr.id as report_id,
    coalesce(a.points_multiplier, 1::numeric) as mult,
    rr.enemies_defeated,
    rr.treasure_gold,
    rr.xp_gained,
    coalesce(rr.died, false) as died
  from report_results rr
  join mission_reports mr on mr.id = rr.report_id and mr.status = 'validado'::report_status
  join adventures a on a.id = mr.adventure_id
)
select
  l.id as league_id,
  h.id as hero_id,
  h.slug as hero_slug,
  h.name as hero_name,
  h.class,
  h.ancestry,
  h.level,
  h.status,
  h.portrait_url,
  g.id as group_id,
  g.slug as group_slug,
  g.name as group_name,
  count(distinct hm.report_id) as missions,
  coalesce(sum(hm.enemies_defeated), 0::bigint) as enemies_defeated,
  coalesce(sum(hm.treasure_gold), 0::numeric) as treasure_gold,
  coalesce(sum(hm.xp_gained), 0::bigint) as xp_gained,
  bool_or(hm.died) as died,
  round(
    coalesce(
      sum(
        (
          hm.enemies_defeated::numeric * l.points_per_enemy
          + hm.treasure_gold * l.points_per_gold
          + hm.xp_gained::numeric * l.points_per_xp
          + l.points_per_mission
          - case when hm.died then l.death_penalty else 0::numeric end
        ) * hm.mult
      ),
      0::numeric
    ),
    1
  ) as points
from hero_missions hm
join leagues l on l.id = hm.league_id
join heroes h on h.id = hm.hero_id
join groups g on g.id = hm.group_id
group by l.id, h.id, g.id;

create view public.group_league_stats
with (security_invoker = true) as
with report_totals as (
  select
    mr.id as report_id,
    mr.league_id,
    mr.group_id,
    coalesce(a.points_multiplier, 1::numeric) as mult,
    coalesce(sum(rr.enemies_defeated), 0::bigint) as enemies_defeated,
    coalesce(sum(rr.treasure_gold), 0::numeric) as treasure_gold,
    coalesce(sum(rr.xp_gained), 0::bigint) as xp_gained,
    count(*) filter (where rr.died) as fallen
  from mission_reports mr
  join adventures a on a.id = mr.adventure_id
  left join report_results rr on rr.report_id = mr.id
  where mr.status = 'validado'::report_status
  group by mr.id, mr.league_id, mr.group_id, a.points_multiplier
)
select
  l.id as league_id,
  g.id as group_id,
  g.slug as group_slug,
  g.name as group_name,
  g.motto,
  g.emblem_url,
  count(distinct rt.report_id) as missions,
  coalesce(sum(rt.enemies_defeated), 0::numeric)::bigint as enemies_defeated,
  coalesce(sum(rt.treasure_gold), 0::numeric) as treasure_gold,
  coalesce(sum(rt.xp_gained), 0::numeric)::bigint as xp_gained,
  coalesce(sum(rt.fallen), 0::numeric)::bigint as fallen,
  round(
    coalesce(
      sum(
        (
          rt.enemies_defeated::numeric * l.points_per_enemy
          + rt.treasure_gold * l.points_per_gold
          + rt.xp_gained::numeric * l.points_per_xp
          + l.points_per_mission
          - rt.fallen::numeric * l.death_penalty
        ) * rt.mult
      ),
      0::numeric
    ),
    1
  ) as points
from report_totals rt
join leagues l on l.id = rt.league_id
join groups g on g.id = rt.group_id
group by l.id, g.id;

create view public.fallen_heroes
with (security_invoker = true) as
select
  h.id,
  h.slug,
  h.name,
  h.class,
  h.ancestry,
  h.level,
  h.portrait_url,
  h.died_at,
  h.death_cause,
  h.epitaph,
  h.created_at,
  p.display_name as player_name,
  g.id as group_id,
  g.slug as group_slug,
  g.name as group_name,
  a.title as adventure_title,
  l.name as league_name,
  l.slug as league_slug
from heroes h
join profiles p on p.id = h.owner_id
left join groups g on g.id = h.group_id
left join mission_reports mr on mr.id = h.killed_in_report
left join adventures a on a.id = mr.adventure_id
left join leagues l on l.id = mr.league_id
where h.status = 'caido'::hero_status;
