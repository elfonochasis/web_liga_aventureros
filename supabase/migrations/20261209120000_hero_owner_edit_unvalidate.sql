-- Dueño puede editar un héroe validado: se fuerza validated=false.
-- DJ/admin/sistema siguen con privilegio completo (validar, nivel, muerte…).

create or replace function public.guard_hero_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  privileged boolean := auth.uid() is null
                        or coalesce(current_setting('liga.system_update', true), '') = 'on'
                        or public.is_admin()
                        or (old.group_id is not null and public.is_director_of(old.group_id));
  mechanical boolean;
begin
  new.updated_at := now();

  if not privileged then
    if new.validated is distinct from old.validated
       or new.validated_by is distinct from old.validated_by then
      -- El dueño puede invalidar al editar; no puede auto-validarse.
      if new.validated = true and old.validated = false then
        raise exception 'Solo el director del grupo puede validar héroes';
      end if;
      if new.validated = false and old.validated = true and auth.uid() is distinct from old.owner_id then
        raise exception 'Solo el director del grupo puede validar héroes';
      end if;
    end if;
    if new.status = 'caido' and old.status <> 'caido' then
      raise exception 'La muerte de un héroe la certifica el director mediante un informe de misión';
    end if;
    if old.status = 'caido' and new.status <> 'caido' then
      raise exception 'Los muertos no regresan sin la venia del director';
    end if;
    if new.level is distinct from old.level then
      raise exception 'El nivel solo cambia mediante informes validados o por el director';
    end if;

    mechanical :=
         new.name is distinct from old.name
      or new.class is distinct from old.class
      or new.ancestry is distinct from old.ancestry
      or new.alignment is distinct from old.alignment
      or new.group_id is distinct from old.group_id
      or new.game_system is distinct from old.game_system
      or new.attr_str is distinct from old.attr_str
      or new.attr_dex is distinct from old.attr_dex
      or new.attr_con is distinct from old.attr_con
      or new.attr_int is distinct from old.attr_int
      or new.attr_wis is distinct from old.attr_wis
      or new.attr_cha is distinct from old.attr_cha
      or new.hp is distinct from old.hp
      or new.hp_max is distinct from old.hp_max
      or new.ac is distinct from old.ac
      or new.gold is distinct from old.gold
      or new.xp is distinct from old.xp
      or new.sheet is distinct from old.sheet
      or new.deity is distinct from old.deity
      or new.appearance is distinct from old.appearance
      or new.portrait_url is distinct from old.portrait_url
      or new.backstory is distinct from old.backstory
      or (new.validated = false and old.validated = true);

    -- Dueño: edición permitida; si estaba validado, se abre borrador.
    if old.validated and mechanical then
      if auth.uid() = old.owner_id then
        new.validated := false;
      else
        raise exception 'Héroe validado: solo el dueño o el Director pueden alterar la hoja';
      end if;
    end if;

    if new.group_id is not null and new.group_id is distinct from old.group_id
       and not public.is_member_of(new.group_id) then
      raise exception 'Debes pertenecer al grupo para asignarle un héroe';
    end if;
  end if;

  if new.status = 'retirado' and old.status <> 'retirado' then
    new.retired_at := now();
  end if;
  if new.status = 'caido' and old.status <> 'caido' and new.died_at is null then
    new.died_at := now();
  end if;
  if new.validated and not old.validated then
    new.validated_at := now();
    new.validated_by := coalesce(new.validated_by, auth.uid());
  end if;
  if not new.validated and old.validated then
    new.validated_by := null;
    new.validated_at := null;
  end if;
  return new;
end;
$$;
