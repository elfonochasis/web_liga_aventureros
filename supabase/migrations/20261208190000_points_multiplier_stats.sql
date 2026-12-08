-- Clasificación: cada gesta validada aporta puntos × adventures.points_multiplier.
-- Fórmula por informe: (enemigos·ppe + oro·ppg + px·ppx + misión − caídos·penaliz) × multiplicador.
-- DROP + CREATE: CREATE OR REPLACE no permite cambiar tipos (sum(bigint) → numeric).

drop view if exists public.group_league_stats;
drop view if exists public.hero_league_stats;

create view public.hero_league_stats
with (security_invoker = true) as
with hero_missions as (
  select
    mr.league_id,
    mr.group_id,
    rr.hero_id,
    mr.id as report_id,
    coalesce(a.points_multiplier, 1)::numeric as mult,
    rr.enemies_defeated,
    rr.treasure_gold,
    rr.xp_gained,
    coalesce(rr.died, false) as died
  from public.report_results rr
  join public.mission_reports mr
    on mr.id = rr.report_id and mr.status = 'validado'
  join public.adventures a on a.id = mr.adventure_id
)
select
  l.id                                   as league_id,
  h.id                                   as hero_id,
  h.name                                 as hero_name,
  h.class, h.ancestry, h.level, h.status, h.portrait_url,
  g.id                                   as group_id,
  g.name                                 as group_name,
  count(distinct hm.report_id)::bigint   as missions,
  coalesce(sum(hm.enemies_defeated), 0)::bigint as enemies_defeated,
  coalesce(sum(hm.treasure_gold), 0)     as treasure_gold,
  coalesce(sum(hm.xp_gained), 0)::bigint as xp_gained,
  bool_or(hm.died)                       as died,
  round(
    coalesce(sum(
      (
          hm.enemies_defeated * l.points_per_enemy
        + hm.treasure_gold    * l.points_per_gold
        + hm.xp_gained        * l.points_per_xp
        + l.points_per_mission
        - (case when hm.died then l.death_penalty else 0 end)
      ) * hm.mult
    ), 0)
  , 1)                                   as points
from hero_missions hm
join public.leagues l on l.id = hm.league_id
join public.heroes h  on h.id = hm.hero_id
join public.groups g  on g.id = hm.group_id
group by l.id, h.id, g.id;

create view public.group_league_stats
with (security_invoker = true) as
with report_totals as (
  select
    mr.id as report_id,
    mr.league_id,
    mr.group_id,
    coalesce(a.points_multiplier, 1)::numeric as mult,
    coalesce(sum(rr.enemies_defeated), 0)::bigint as enemies_defeated,
    coalesce(sum(rr.treasure_gold), 0) as treasure_gold,
    coalesce(sum(rr.xp_gained), 0)::bigint as xp_gained,
    (count(*) filter (where rr.died))::bigint as fallen
  from public.mission_reports mr
  join public.adventures a on a.id = mr.adventure_id
  left join public.report_results rr on rr.report_id = mr.id
  where mr.status = 'validado'
  group by mr.id, mr.league_id, mr.group_id, a.points_multiplier
)
select
  l.id                                   as league_id,
  g.id                                   as group_id,
  g.name                                 as group_name,
  g.motto,
  g.emblem_url,
  count(distinct rt.report_id)::bigint   as missions,
  coalesce(sum(rt.enemies_defeated), 0)::bigint as enemies_defeated,
  coalesce(sum(rt.treasure_gold), 0)     as treasure_gold,
  coalesce(sum(rt.xp_gained), 0)::bigint as xp_gained,
  coalesce(sum(rt.fallen), 0)::bigint    as fallen,
  round(
    coalesce(sum(
      (
          rt.enemies_defeated * l.points_per_enemy
        + rt.treasure_gold    * l.points_per_gold
        + rt.xp_gained        * l.points_per_xp
        + l.points_per_mission
        - rt.fallen           * l.death_penalty
      ) * rt.mult
    ), 0)
  , 1)                                   as points
from report_totals rt
join public.leagues l on l.id = rt.league_id
join public.groups g  on g.id = rt.group_id
group by l.id, g.id;

comment on view public.hero_league_stats is
  'Clasificación de héroes: pesos de liga × points_multiplier de cada aventura.';
comment on view public.group_league_stats is
  'Clasificación de compañías: pesos de liga × points_multiplier de cada aventura.';
