-- Reescribe url_path de actividad con slugs públicos (deja de apuntar a UUID).

update public.activity_events ae
set url_path = '/heroes/' || h.slug
from public.heroes h
where ae.entity_type = 'hero'
  and ae.entity_id = h.id
  and ae.url_path ~ '/heroes/[0-9a-f]{8}-';

update public.activity_events ae
set url_path = '/grupos/' || g.slug
from public.groups g
where ae.entity_type = 'group'
  and ae.entity_id = g.id
  and ae.url_path ~ '/grupos/[0-9a-f]{8}-';

update public.activity_events ae
set url_path = '/gestas/' || mr.slug
from public.mission_reports mr
where ae.entity_type = 'gesta'
  and ae.entity_id = mr.id
  and ae.url_path ~ '/gestas/[0-9a-f]{8}-';
