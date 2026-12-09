-- Slugs públicos identificables para héroes, compañías y gestas.
-- Las rutas privadas (admin/director/jugador) siguen usando UUID.

create or replace function public.slugify_label(raw text)
returns text
language sql
immutable
as $$
  select trim(both '-' from regexp_replace(
    lower(
      translate(
        coalesce(nullif(trim(raw), ''), 'item'),
        'áàäâÁÀÄÂéèëêÉÈËÊíìïîÍÌÏÎóòöôÓÒÖÔúùüûÚÙÜÛñÑçÇ',
        'aaaaAAAAeeeeEEEEiiiiIIIIooooOOOOuuuuUUUUnNcC'
      )
    ),
    '[^a-z0-9]+',
    '-',
    'g'
  ));
$$;

alter table public.heroes add column if not exists slug text;
alter table public.groups add column if not exists slug text;
alter table public.mission_reports add column if not exists slug text;

-- Héroes: nombre + sufijo corto del id si hay colisión.
with ranked as (
  select
    id,
    public.slugify_label(name) as base,
    row_number() over (
      partition by public.slugify_label(name)
      order by created_at, id
    ) as rn
  from public.heroes
  where slug is null or slug = ''
)
update public.heroes h
set slug = case
  when r.rn = 1 then left(r.base, 80)
  else left(r.base, 70) || '-' || r.rn::text
end
from ranked r
where h.id = r.id;

-- Compañías.
with ranked as (
  select
    id,
    public.slugify_label(name) as base,
    row_number() over (
      partition by public.slugify_label(name)
      order by created_at, id
    ) as rn
  from public.groups
  where slug is null or slug = ''
)
update public.groups g
set slug = case
  when r.rn = 1 then left(r.base, 80)
  else left(r.base, 70) || '-' || r.rn::text
end
from ranked r
where g.id = r.id;

-- Gestas: título de aventura + fecha (+ sufijo si hace falta).
with ranked as (
  select
    mr.id,
    public.slugify_label(
      coalesce(a.title, 'gesta') || '-' || to_char(mr.played_on, 'YYYY-MM-DD')
    ) as base,
    row_number() over (
      partition by public.slugify_label(
        coalesce(a.title, 'gesta') || '-' || to_char(mr.played_on, 'YYYY-MM-DD')
      )
      order by mr.created_at, mr.id
    ) as rn
  from public.mission_reports mr
  left join public.adventures a on a.id = mr.adventure_id
  where mr.slug is null or mr.slug = ''
)
update public.mission_reports mr
set slug = case
  when r.rn = 1 then left(r.base, 80)
  else left(r.base, 70) || '-' || r.rn::text
end
from ranked r
where mr.id = r.id;

-- Fallback por si quedó vacío.
update public.heroes set slug = 'heroe-' || substr(id::text, 1, 8) where slug is null or slug = '';
update public.groups set slug = 'compania-' || substr(id::text, 1, 8) where slug is null or slug = '';
update public.mission_reports set slug = 'gesta-' || substr(id::text, 1, 8) where slug is null or slug = '';

alter table public.heroes alter column slug set not null;
alter table public.groups alter column slug set not null;
alter table public.mission_reports alter column slug set not null;

create unique index if not exists heroes_slug_uidx on public.heroes (slug);
create unique index if not exists groups_slug_uidx on public.groups (slug);
create unique index if not exists mission_reports_slug_uidx on public.mission_reports (slug);

comment on column public.heroes.slug is 'Identificador público URL (/heroes/{slug})';
comment on column public.groups.slug is 'Identificador público URL (/grupos/{slug})';
comment on column public.mission_reports.slug is 'Identificador público URL (/gestas/{slug})';
