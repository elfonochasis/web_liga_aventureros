-- El muro público se alimenta de activity_events. El seed histórico no pasó
-- por recordActivity, así que el muro quedaba casi vacío pese a gestas validadas.
-- Además, cualquier autenticado podía insertar eventos falsos (with check true).

insert into public.activity_events (kind, entity_type, entity_id, title, summary, url_path, created_at)
select
  'report_validated',
  'gesta',
  mr.id,
  a.title,
  left(coalesce(nullif(mr.summary, ''), 'Validada por ' || g.name), 240),
  '/gestas/' || mr.slug,
  coalesce(mr.played_on::timestamp + interval '12 hours', mr.validated_at, mr.created_at)
from public.mission_reports mr
join public.adventures a on a.id = mr.adventure_id
join public.groups g on g.id = mr.group_id
where mr.status = 'validado'
  and mr.slug is not null
  and not exists (
    select 1 from public.activity_events ae
    where ae.kind = 'report_validated' and ae.entity_id = mr.id
  );

insert into public.activity_events (kind, entity_type, entity_id, title, summary, url_path, created_at)
select
  'hero_fallen',
  'hero',
  h.id,
  h.name || ' ha caído',
  case when a.title is not null then 'En la gesta «' || a.title || '»' else h.death_cause end,
  '/heroes/' || h.slug,
  coalesce(h.died_at, h.updated_at, h.created_at)
from public.heroes h
left join public.mission_reports mr on mr.id = h.killed_in_report
left join public.adventures a on a.id = mr.adventure_id
where h.status = 'caido'
  and h.slug is not null
  and not exists (
    select 1 from public.activity_events ae
    where ae.kind = 'hero_fallen' and ae.entity_id = h.id
  );

insert into public.activity_events (kind, entity_type, entity_id, title, summary, url_path, created_at)
select
  'chronicle_published',
  'cronica',
  c.id,
  c.title,
  c.excerpt,
  '/cronicas/' || c.slug,
  coalesce(c.published_at, c.created_at)
from public.chronicles c
where c.published = true
  and c.slug is not null
  and not exists (
    select 1 from public.activity_events ae
    where ae.kind = 'chronicle_published' and ae.entity_id = c.id
  );

insert into public.activity_events (kind, entity_type, entity_id, title, summary, url_path, created_at)
select
  'league_opened',
  'liga',
  l.id,
  l.name,
  l.tagline,
  '/ligas/' || l.slug,
  l.created_at
from public.leagues l
where l.status in ('inscripcion', 'en_curso', 'finalizada')
  and l.slug is not null
  and not exists (
    select 1 from public.activity_events ae
    where ae.kind = 'league_opened' and ae.entity_id = l.id
  );

drop policy if exists activity_events_insert_auth on public.activity_events;

-- Solo el actor legítimo puede publicar en el muro.
create policy activity_events_insert_auth on public.activity_events
  for insert to authenticated
  with check (
    public.is_admin()
    or (
      kind = 'hero_created'
      and entity_type = 'hero'
      and actor_id = auth.uid()
      and exists (
        select 1 from public.heroes h
        where h.id = entity_id and h.owner_id = auth.uid()
      )
    )
    or (
      kind = 'report_validated'
      and entity_type = 'gesta'
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role in ('director', 'admin')
      )
      and exists (
        select 1 from public.mission_reports mr
        where mr.id = entity_id and mr.status = 'validado'
      )
    )
    or (
      kind = 'hero_fallen'
      and entity_type = 'hero'
      and exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role in ('director', 'admin')
      )
      and exists (
        select 1 from public.heroes h
        where h.id = entity_id and h.status = 'caido'
      )
    )
  );
