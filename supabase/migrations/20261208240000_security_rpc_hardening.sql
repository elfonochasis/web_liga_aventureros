-- Endurece EXECUTE de funciones SECURITY DEFINER expuestas por PostgREST
-- y cierra search_path en helpers de precio de tienda.
-- Ver advisors: anon/authenticated_security_definer_function_executable,
-- function_search_path_mutable.

-- ---------------------------------------------------------------- helpers de precio (solo uso interno)
create or replace function public.shop_price_buy(
  p_base numeric,
  p_buy_rate numeric,
  p_sell_rate numeric,
  p_buy_var numeric
)
returns numeric
language plpgsql
volatile
set search_path = public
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

create or replace function public.shop_price_sell(
  p_base numeric,
  p_buy_rate numeric,
  p_sell_rate numeric,
  p_buy_var numeric,
  p_sell_var numeric
)
returns numeric
language plpgsql
volatile
set search_path = public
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

-- ---------------------------------------------------------------- award_karma: no auto-grantarse cantidades arbitrarias
create or replace function public.award_karma(
  p_user uuid,
  p_delta int,
  p_reason text,
  p_ref_type text default null,
  p_ref_id uuid default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted int;
  caller uuid := auth.uid();
  admin boolean := public.is_admin();
begin
  if p_user is null or p_delta = 0 then
    return;
  end if;

  -- Solo el propio usuario (feedback) o un Gran Maestre (premios de liga).
  if caller is null then
    raise exception 'No autenticado';
  end if;
  if not admin and caller is distinct from p_user then
    raise exception 'No puedes otorgar karma a otro aventurero';
  end if;
  if not admin and (p_delta < 1 or p_delta > 20) then
    raise exception 'Cantidad de karma no permitida';
  end if;
  if not admin and p_reason not in ('mission_feedback', 'league_feedback', 'mission_played') then
    raise exception 'Motivo de karma no permitido';
  end if;

  if p_ref_id is not null then
    insert into public.karma_events (user_id, delta, reason, ref_type, ref_id)
    values (p_user, p_delta, p_reason, p_ref_type, p_ref_id)
    on conflict (user_id, reason, ref_type, ref_id) where ref_id is not null do nothing;
    get diagnostics inserted = row_count;
    if inserted = 0 then
      return;
    end if;
  else
    insert into public.karma_events (user_id, delta, reason, ref_type, ref_id)
    values (p_user, p_delta, p_reason, p_ref_type, p_ref_id);
  end if;
  update public.profiles set karma = karma + p_delta where id = p_user;
end;
$$;

-- ---------------------------------------------------------------- Revocar EXECUTE amplio (PUBLIC/anon)
-- Helpers RLS: deben seguir siendo ejecutables por anon + authenticated.
revoke all on function public.current_app_role() from public;
revoke all on function public.is_admin() from public;
revoke all on function public.is_director_of(uuid) from public;
revoke all on function public.is_member_of(uuid) from public;
revoke all on function public.report_group(uuid) from public;
revoke all on function public.report_status_of(uuid) from public;

grant execute on function public.current_app_role() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_director_of(uuid) to anon, authenticated;
grant execute on function public.is_member_of(uuid) to anon, authenticated;
grant execute on function public.report_group(uuid) to anon, authenticated;
grant execute on function public.report_status_of(uuid) to anon, authenticated;

-- Solo triggers / internos: nadie vía PostgREST.
revoke all on function public.apply_validated_report() from public;
revoke all on function public.apply_validated_report() from anon, authenticated;
revoke all on function public.create_group_invite() from public;
revoke all on function public.create_group_invite() from anon, authenticated;
revoke all on function public.guard_hero_update() from public;
revoke all on function public.guard_hero_update() from anon, authenticated;
revoke all on function public.guard_profile_role() from public;
revoke all on function public.guard_profile_role() from anon, authenticated;
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon, authenticated;

-- Helpers de precio: no RPC públicos.
revoke all on function public.shop_price_buy(numeric, numeric, numeric, numeric) from public;
revoke all on function public.shop_price_buy(numeric, numeric, numeric, numeric) from anon, authenticated;
revoke all on function public.shop_price_sell(numeric, numeric, numeric, numeric, numeric) from public;
revoke all on function public.shop_price_sell(numeric, numeric, numeric, numeric, numeric) from anon, authenticated;

-- RPCs intencionadas: solo usuarios autenticados (con checks internos).
revoke all on function public.join_group(text) from public;
revoke all on function public.join_group(text) from anon;
grant execute on function public.join_group(text) to authenticated;

revoke all on function public.regenerate_invite(uuid) from public;
revoke all on function public.regenerate_invite(uuid) from anon;
grant execute on function public.regenerate_invite(uuid) to authenticated;

revoke all on function public.hero_confirm_level_up(uuid) from public;
revoke all on function public.hero_confirm_level_up(uuid) from anon;
grant execute on function public.hero_confirm_level_up(uuid) to authenticated;

revoke all on function public.shop_buy_listing(uuid, uuid) from public;
revoke all on function public.shop_buy_listing(uuid, uuid) from anon;
grant execute on function public.shop_buy_listing(uuid, uuid) to authenticated;

revoke all on function public.shop_sell_inventory(uuid, uuid, uuid) from public;
revoke all on function public.shop_sell_inventory(uuid, uuid, uuid) from anon;
grant execute on function public.shop_sell_inventory(uuid, uuid, uuid) to authenticated;

revoke all on function public.award_karma(uuid, int, text, text, uuid) from public;
revoke all on function public.award_karma(uuid, int, text, text, uuid) from anon;
grant execute on function public.award_karma(uuid, int, text, text, uuid) to authenticated;
