-- =====================================================================
--  Slug público por defecto
--  Las acciones de la app ya generan slugs únicos, pero cualquier inserción
--  sin slug (seed de demo, SQL manual, importaciones) fallaba por el
--  NOT NULL añadido en 20261209230000_public_slugs. Este trigger rellena un
--  slug único a partir del nombre cuando no se proporciona.
-- =====================================================================

create or replace function public.fill_public_slug()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  src text;
  base text;
  candidate text;
  n int := 1;
  taken boolean;
begin
  if new.slug is not null and new.slug <> '' then
    return new;
  end if;

  src := coalesce(
    nullif(to_jsonb(new) ->> 'name', ''),
    case tg_table_name when 'heroes' then 'heroe' when 'groups' then 'compania' else 'gesta' end
  );
  base := coalesce(nullif(public.slugify_label(src), ''), 'x');
  candidate := base;

  loop
    execute format('select exists (select 1 from public.%I where slug = $1)', tg_table_name)
      into taken
      using candidate;
    exit when not taken;
    n := n + 1;
    candidate := base || '-' || n;
  end loop;

  new.slug := candidate;
  return new;
end;
$$;

drop trigger if exists fill_public_slug on public.heroes;
create trigger fill_public_slug before insert on public.heroes
  for each row execute function public.fill_public_slug();

drop trigger if exists fill_public_slug on public.groups;
create trigger fill_public_slug before insert on public.groups
  for each row execute function public.fill_public_slug();

drop trigger if exists fill_public_slug on public.mission_reports;
create trigger fill_public_slug before insert on public.mission_reports
  for each row execute function public.fill_public_slug();
