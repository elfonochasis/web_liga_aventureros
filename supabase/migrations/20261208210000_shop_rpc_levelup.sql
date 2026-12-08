-- Transacciones atómicas de tienda + subida de nivel (security definer).
-- El precio se calcula en BD para que el cliente no pueda manipularlo.

-- ---------------------------------------------------------------- helpers de precio
create or replace function public.shop_price_buy(p_base numeric, p_buy_rate numeric, p_sell_rate numeric, p_buy_var numeric)
returns numeric
language plpgsql
volatile
as $$
declare
  buy numeric := greatest(0.01, coalesce(p_buy_rate, 1));
  sell numeric := greatest(0, coalesce(p_sell_rate, 0.5));
  v numeric := greatest(0, coalesce(p_buy_var, 10)) / 100.0;
  factor numeric;
begin
  if sell >= buy then
    sell := buy * 0.5;
  end if;
  factor := 1 + (random() * 2 - 1) * v;
  return greatest(1, round(p_base * buy * factor));
end;
$$;

create or replace function public.shop_price_sell(p_base numeric, p_buy_rate numeric, p_sell_rate numeric, p_buy_var numeric, p_sell_var numeric)
returns numeric
language plpgsql
volatile
as $$
declare
  buy numeric := greatest(0.01, coalesce(p_buy_rate, 1));
  sell numeric := greatest(0, coalesce(p_sell_rate, 0.5));
  buy_var numeric := greatest(0, coalesce(p_buy_var, 10)) / 100.0;
  sell_var numeric := greatest(0, coalesce(p_sell_var, 10)) / 100.0;
  buy_min numeric;
  factor numeric;
  p numeric;
  cap numeric;
begin
  if sell >= buy then
    sell := buy * 0.5;
  end if;
  buy_min := p_base * buy * (1 - buy_var);
  factor := 1 + (random() * 2 - 1) * sell_var;
  p := round(p_base * sell * factor);
  cap := greatest(0, floor(buy_min) - 1);
  if p >= buy_min then
    p := cap;
  end if;
  return greatest(0, p);
end;
$$;

-- ---------------------------------------------------------------- compra
create or replace function public.shop_buy_listing(p_listing_id uuid, p_hero_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  listing public.league_shop_listings%rowtype;
  league public.leagues%rowtype;
  hero public.heroes%rowtype;
  price numeric;
begin
  if uid is null then
    raise exception 'Debes iniciar sesión';
  end if;

  select * into listing from public.league_shop_listings where id = p_listing_id for update;
  if not found or not listing.active then
    raise exception 'Objeto no disponible';
  end if;
  if listing.stock is not null and listing.stock <= 0 then
    raise exception 'Sin stock';
  end if;

  select * into league from public.leagues where id = listing.league_id for share;
  if not found or not league.shop_enabled then
    raise exception 'La tienda está cerrada';
  end if;

  select * into hero from public.heroes where id = p_hero_id for update;
  if not found or hero.owner_id <> uid then
    raise exception 'Héroe no encontrado';
  end if;
  if hero.status = 'caido' then
    raise exception 'Un caído no compra';
  end if;

  price := public.shop_price_buy(
    listing.base_price,
    league.shop_buy_rate,
    league.shop_sell_rate,
    league.shop_buy_variance_pct
  );
  if hero.gold < price then
    raise exception 'Necesitas % mo', price;
  end if;

  update public.heroes set gold = gold - price where id = hero.id;

  insert into public.hero_inventory (hero_id, catalog_id, name, kind, qty, equipped, stats)
  values (
    hero.id,
    listing.catalog_item_id,
    listing.name,
    listing.kind,
    1,
    false,
    coalesce(listing.stats, '{}'::jsonb) || jsonb_build_object('bought_price', price)
  );

  if listing.stock is not null then
    update public.league_shop_listings set stock = stock - 1 where id = listing.id;
  end if;

  return jsonb_build_object('price', price, 'name', listing.name);
end;
$$;

revoke all on function public.shop_buy_listing(uuid, uuid) from public;
grant execute on function public.shop_buy_listing(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------- venta
create or replace function public.shop_sell_inventory(p_inventory_id uuid, p_hero_id uuid, p_league_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  league public.leagues%rowtype;
  hero public.heroes%rowtype;
  inv public.hero_inventory%rowtype;
  base numeric := 0;
  cat_cost numeric;
  price numeric;
  bought numeric;
begin
  if uid is null then
    raise exception 'Debes iniciar sesión';
  end if;

  select * into league from public.leagues where id = p_league_id for share;
  if not found or not league.shop_enabled then
    raise exception 'La tienda está cerrada';
  end if;

  select * into hero from public.heroes where id = p_hero_id for update;
  if not found or hero.owner_id <> uid then
    raise exception 'Héroe no encontrado';
  end if;

  select * into inv from public.hero_inventory where id = p_inventory_id and hero_id = p_hero_id for update;
  if not found or inv.qty < 1 then
    raise exception 'No tienes ese objeto';
  end if;

  if inv.catalog_id is not null then
    select cost into cat_cost from public.rule_items where id = inv.catalog_id;
    base := coalesce(cat_cost, 0);
  end if;
  if base = 0 then
    bought := nullif((inv.stats ->> 'bought_price')::numeric, null);
    if bought is not null then
      base := bought;
    end if;
  end if;
  if base <= 0 then
    base := 1;
  end if;

  price := public.shop_price_sell(
    base,
    league.shop_buy_rate,
    league.shop_sell_rate,
    league.shop_buy_variance_pct,
    league.shop_sell_variance_pct
  );

  update public.heroes set gold = gold + price where id = hero.id;

  if inv.qty > 1 then
    update public.hero_inventory set qty = qty - 1 where id = inv.id;
  else
    delete from public.hero_inventory where id = inv.id;
  end if;

  insert into public.league_shop_listings (
    league_id, catalog_item_id, name, kind, base_price, stock, source, sold_by_hero_id, active, stats
  ) values (
    league.id,
    inv.catalog_id,
    inv.name,
    inv.kind,
    base,
    1,
    'player_sale',
    hero.id,
    true,
    coalesce(inv.stats, '{}'::jsonb)
  );

  return jsonb_build_object('price', price, 'name', inv.name);
end;
$$;

revoke all on function public.shop_sell_inventory(uuid, uuid, uuid) from public;
grant execute on function public.shop_sell_inventory(uuid, uuid, uuid) to authenticated;

-- ---------------------------------------------------------------- subida de nivel (valida PX en BD; bypass guard)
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
  i int;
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

  select id, name, data into cls_row
  from public.rule_classes
  where game_system = hero.game_system
    and active
    and (
      id = hero.class
      or name = hero.class
      or id = hero.game_system || '-' || lower(replace(coalesce(hero.class, ''), ' ', '-'))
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

  -- xpTable: índice 0 = nivel 1 (0 PX), índice n = PX para nivel n+1
  if xp_table is not null and jsonb_typeof(xp_table) = 'array' and jsonb_array_length(xp_table) > hero.level then
    xp_need := (xp_table ->> hero.level)::numeric;
  else
    -- fallback B/X guerrero aproximado: 2000 * 2^(nivel-1) a partir de nv2
    xp_need := case
      when next_level <= 1 then 0
      else 2000 * power(2, next_level - 2)
    end;
  end if;

  if hero.xp < xp_need then
    raise exception 'Aún no tienes PX suficientes (necesitas %)', xp_need;
  end if;

  -- Mod CON AME simplificado (tabla clásica)
  con_mod := case
    when hero.attr_con <= 3 then -3
    when hero.attr_con <= 5 then -2
    when hero.attr_con <= 8 then -1
    when hero.attr_con <= 12 then 0
    when hero.attr_con <= 15 then 1
    when hero.attr_con <= 17 then 2
    else 3
  end;

  rolled := 1 + floor(random() * hit_die)::int;
  gained := greatest(1, rolled + con_mod);

  sheet := coalesce(hero.sheet, '{}'::jsonb);
  features := coalesce(sheet -> 'class_features', '[]'::jsonb);
  if jsonb_typeof(features) <> 'array' then
    features := '[]'::jsonb;
  end if;

  -- rasgos de progression[level == next_level].features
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
      if not features ? (new_feats ->> i) and not (features @> jsonb_build_array(new_feats -> i)) then
        features := features || jsonb_build_array(new_feats -> i);
      end if;
    end loop;
  end if;

  sheet := sheet || jsonb_build_object(
    'class_features', features,
    'last_level_up', jsonb_build_object(
      'to', next_level,
      'hp_gained', gained,
      'hp_roll', rolled,
      'con_mod', con_mod,
      'xp_threshold', xp_need,
      'at', now()
    )
  );

  perform set_config('liga.system_update', 'on', true);

  update public.heroes
  set
    level = next_level,
    hp_max = hp_max + gained,
    hp = hp + gained,
    sheet = sheet
  where id = hero.id;

  return jsonb_build_object(
    'level', next_level,
    'hp_gained', gained,
    'hp_roll', rolled,
    'con_mod', con_mod,
    'hit_die', hit_die,
    'hp_max', hero.hp_max + gained
  );
end;
$$;

revoke all on function public.hero_confirm_level_up(uuid) from public;
grant execute on function public.hero_confirm_level_up(uuid) to authenticated;
