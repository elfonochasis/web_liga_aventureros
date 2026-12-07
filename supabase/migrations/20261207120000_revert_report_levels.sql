-- =====================================================================
-- Al anular un informe validado, restaurar también el nivel de los héroes.
-- Se guarda level_before en el momento de validar (snapshot).
-- Informes históricos sin snapshot: fallback al mayor level_after de otros
-- informes aún validados del mismo héroe, o 1.
-- =====================================================================

alter table public.report_results
  add column if not exists level_before int;

comment on column public.report_results.level_before is
  'Nivel del héroe justo antes de aplicar este informe validado; se restaura al anular.';

create or replace function public.apply_validated_report()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform set_config('liga.system_update', 'on', true);

  if new.status = 'validado' and old.status <> 'validado' then
    new.validated_at := now();

    -- Snapshot del nivel actual antes de subir
    update public.report_results r
       set level_before = h.level
      from public.heroes h
     where r.report_id = new.id
       and r.hero_id = h.id
       and r.level_after is not null;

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

  -- Si el administrador anula un informe validado: caídos + niveles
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
  end if;

  perform set_config('liga.system_update', 'off', true);
  return new;
end;
$$;
