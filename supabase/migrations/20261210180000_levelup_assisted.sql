-- Subida de nivel asistida: CON según sistema, historial de tiradas HP, rasgos del nivel.

create or replace function public.hero_confirm_level_up(p_hero_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  hero public.heroes%rowtype;
  cls_row record;
  cls_data jsonb;
  hit_die int;
  max_level int;
  league_max int;
  xp_need numeric;
  xp_table jsonb;
  next_level int;
  con_mod int;
  rolled int;
  gained int;
  features jsonb;
  new_feats jsonb;
  sheet jsonb;
  hp_rolls jsonb;
  i int;
  sys text;
begin
  if uid is null then
    raise exception 'Debes iniciar sesión';
  end if;

  select * into hero from public.heroes where id = p_hero_id for update;
  if not found or hero.owner_id <> uid then
    raise exception 'Héroe no encontrado';
  end if;
  if hero.status = 'caido' then
    raise exception 'Los caídos no suben de nivel';
  end if;

  next_level := hero.level + 1;
  sys := lower(coalesce(hero.game_system, 'aventuras'));

  select id, name, data into cls_row
  from public.rule_classes
  where game_system = hero.game_system
    and active
    and (
      id = hero.class
      or name = hero.class
      or id = hero.game_system || '-' || lower(replace(coalesce(hero.class, ''), ' ', '-'))
      or id like '%-' || lower(replace(coalesce(hero.class, ''), ' ', '-'))
    )
  limit 1;

  if cls_row.id is null then
    raise exception 'Clase desconocida en el catálogo';
  end if;

  cls_data := coalesce(cls_row.data, '{}'::jsonb);
  hit_die := coalesce((cls_data ->> 'hitDie')::int, 8);
  max_level := coalesce((cls_data ->> 'maxLevel')::int, 20);
  xp_table := cls_data -> 'xpTable';

  if hero.group_id is not null then
    select l.max_level into league_max
    from public.league_entries e
    join public.leagues l on l.id = e.league_id
    where e.group_id = hero.group_id and e.status = 'aprobada'
    limit 1;
  end if;

  if next_level > least(max_level, coalesce(league_max, max_level)) then
    raise exception 'Has alcanzado el nivel máximo';
  end if;

  if xp_table is not null and jsonb_typeof(xp_table) = 'array' and jsonb_array_length(xp_table) > hero.level then
    xp_need := (xp_table ->> hero.level)::numeric;
  else
    xp_need := case
      when next_level <= 1 then 0
      else 2000 * power(2, next_level - 2)
    end;
  end if;

  if hero.xp < xp_need then
    raise exception 'Aún no tienes PX suficientes (necesitas %)', xp_need;
  end if;

  -- CON: AME (3–18) vs Crónicas (1–19)
  if sys like '%cronic%' then
    con_mod := case
      when hero.attr_con <= 1 then -4
      when hero.attr_con <= 3 then -3
      when hero.attr_con <= 5 then -2
      when hero.attr_con <= 8 then -1
      when hero.attr_con <= 12 then 0
      when hero.attr_con <= 15 then 1
      when hero.attr_con <= 17 then 2
      else 3
    end;
  else
    con_mod := case
      when hero.attr_con <= 3 then -3
      when hero.attr_con <= 5 then -2
      when hero.attr_con <= 8 then -1
      when hero.attr_con <= 12 then 0
      when hero.attr_con <= 15 then 1
      when hero.attr_con <= 17 then 2
      else 3
    end;
  end if;

  rolled := 1 + floor(random() * hit_die)::int;
  gained := greatest(1, rolled + con_mod);

  sheet := coalesce(hero.sheet, '{}'::jsonb);
  features := coalesce(sheet -> 'class_features', '[]'::jsonb);
  if jsonb_typeof(features) <> 'array' then
    features := '[]'::jsonb;
  end if;

  new_feats := '[]'::jsonb;
  if cls_data ? 'progression' and jsonb_typeof(cls_data -> 'progression') = 'array' then
    for i in 0 .. jsonb_array_length(cls_data -> 'progression') - 1 loop
      if ((cls_data -> 'progression' -> i ->> 'level')::int) = next_level then
        new_feats := coalesce(cls_data -> 'progression' -> i -> 'features', '[]'::jsonb);
        exit;
      end if;
    end loop;
  end if;
  if jsonb_typeof(new_feats) = 'array' then
    for i in 0 .. jsonb_array_length(new_feats) - 1 loop
      if not (features @> jsonb_build_array(new_feats -> i)) then
        features := features || jsonb_build_array(new_feats -> i);
      end if;
    end loop;
  end if;

  hp_rolls := coalesce(sheet -> 'hp_rolls', '[]'::jsonb);
  if jsonb_typeof(hp_rolls) <> 'array' then
    hp_rolls := '[]'::jsonb;
  end if;
  hp_rolls := hp_rolls || jsonb_build_array(jsonb_build_object(
    'level', next_level,
    'roll', rolled,
    'con_mod', con_mod,
    'gained', gained
  ));

  sheet := sheet || jsonb_build_object(
    'class_features', features,
    'hp_rolls', hp_rolls,
    'last_level_up', jsonb_build_object(
      'to', next_level,
      'hp_gained', gained,
      'hp_roll', rolled,
      'con_mod', con_mod,
      'features', new_feats,
      'xp_threshold', xp_need,
      'at', now()
    )
  );

  -- Invalidar validación de hoja al cambiar stats
  perform set_config('liga.system_update', 'on', true);

  update public.heroes
  set
    level = next_level,
    hp_max = hp_max + gained,
    hp = hp + gained,
    sheet = sheet,
    validated = false
  where id = hero.id;

  return jsonb_build_object(
    'level', next_level,
    'hp_gained', gained,
    'hp_roll', rolled,
    'con_mod', con_mod,
    'hit_die', hit_die,
    'hp_max', hero.hp_max + gained,
    'features', new_feats
  );
end;
$$;

revoke all on function public.hero_confirm_level_up(uuid) from public;
grant execute on function public.hero_confirm_level_up(uuid) to authenticated;
