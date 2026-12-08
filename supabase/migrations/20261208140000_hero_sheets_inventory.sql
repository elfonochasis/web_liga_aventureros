-- =====================================================================
-- Ficha completa de héroe, inventario, conjuros y game_system canónico.
-- =====================================================================

-- Sistemas de juego canónicos en ligas
update public.leagues
   set game_system = case
     when lower(coalesce(game_system, '')) like '%crónica%' then 'cronicas'
     when lower(coalesce(game_system, '')) like '%cronica%' then 'cronicas'
     else 'aventuras'
   end;

alter table public.leagues
  alter column game_system set default 'aventuras';

alter table public.leagues
  drop constraint if exists leagues_game_system_check;

alter table public.leagues
  add constraint leagues_game_system_check
  check (game_system in ('aventuras', 'cronicas'));

-- Ampliar héroes
alter table public.heroes
  add column if not exists game_system text not null default 'aventuras'
    check (game_system in ('aventuras', 'cronicas')),
  add column if not exists attr_str int not null default 10 check (attr_str between 1 and 25),
  add column if not exists attr_dex int not null default 10 check (attr_dex between 1 and 25),
  add column if not exists attr_con int not null default 10 check (attr_con between 1 and 25),
  add column if not exists attr_int int not null default 10 check (attr_int between 1 and 25),
  add column if not exists attr_wis int not null default 10 check (attr_wis between 1 and 25),
  add column if not exists attr_cha int not null default 10 check (attr_cha between 1 and 25),
  add column if not exists hp int not null default 1 check (hp >= 0),
  add column if not exists hp_max int not null default 1 check (hp_max >= 0),
  add column if not exists ac int,
  add column if not exists xp int not null default 0 check (xp >= 0),
  add column if not exists gold numeric not null default 0 check (gold >= 0),
  add column if not exists deity text,
  add column if not exists appearance text,
  add column if not exists sheet jsonb not null default '{}'::jsonb;

comment on column public.heroes.game_system is 'aventuras = Caja Roja AME; cronicas = Crónicas de la Marca';
comment on column public.heroes.sheet is 'Extras por sistema: BA, primarias, slots de conjuro, etc.';
comment on column public.heroes.ac is 'Clase de armadura (modelo del sistema elegido)';

-- Inventario
create table if not exists public.hero_inventory (
  id           uuid primary key default gen_random_uuid(),
  hero_id      uuid not null references public.heroes (id) on delete cascade,
  catalog_id   text,
  name         text not null,
  kind         text not null default 'gear'
                 check (kind in ('weapon', 'armor', 'shield', 'gear', 'magic', 'custom')),
  qty          int not null default 1 check (qty > 0),
  equipped     boolean not null default false,
  notes        text,
  stats        jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index if not exists hero_inventory_hero_idx on public.hero_inventory (hero_id);

-- Libro de conjuros del héroe
create table if not exists public.hero_spells (
  id           uuid primary key default gen_random_uuid(),
  hero_id      uuid not null references public.heroes (id) on delete cascade,
  catalog_id   text not null,
  prepared     boolean not null default false,
  notes        text,
  created_at   timestamptz not null default now(),
  unique (hero_id, catalog_id)
);

create index if not exists hero_spells_hero_idx on public.hero_spells (hero_id);

alter table public.hero_inventory enable row level security;
alter table public.hero_spells enable row level security;

-- Visibilidad: pública lectura de inventario/conjuros (ficha pública); escritura dueño/dir/admin
create policy "inventario visible"
  on public.hero_inventory for select using (true);

create policy "inventario gestiona dueño dir admin"
  on public.hero_inventory for all
  using (
    public.is_admin()
    or exists (select 1 from public.heroes h where h.id = hero_id and h.owner_id = auth.uid())
    or exists (
      select 1 from public.heroes h
      where h.id = hero_id and h.group_id is not null and public.is_director_of(h.group_id)
    )
  )
  with check (
    public.is_admin()
    or exists (select 1 from public.heroes h where h.id = hero_id and h.owner_id = auth.uid())
    or exists (
      select 1 from public.heroes h
      where h.id = hero_id and h.group_id is not null and public.is_director_of(h.group_id)
    )
  );

create policy "conjuros visibles"
  on public.hero_spells for select using (true);

create policy "conjuros gestiona dueño dir admin"
  on public.hero_spells for all
  using (
    public.is_admin()
    or exists (select 1 from public.heroes h where h.id = hero_id and h.owner_id = auth.uid())
    or exists (
      select 1 from public.heroes h
      where h.id = hero_id and h.group_id is not null and public.is_director_of(h.group_id)
    )
  )
  with check (
    public.is_admin()
    or exists (select 1 from public.heroes h where h.id = hero_id and h.owner_id = auth.uid())
    or exists (
      select 1 from public.heroes h
      where h.id = hero_id and h.group_id is not null and public.is_director_of(h.group_id)
    )
  );

grant select, insert, update, delete on public.hero_inventory to authenticated;
grant select on public.hero_inventory to anon;
grant select, insert, update, delete on public.hero_spells to authenticated;
grant select on public.hero_spells to anon;

-- Extender guard: cambios de ficha esencial invalidan validación
create or replace function public.guard_hero_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  privileged boolean := auth.uid() is null
                        or coalesce(current_setting('liga.system_update', true), '') = 'on'
                        or public.is_admin()
                        or (old.group_id is not null and public.is_director_of(old.group_id));
begin
  new.updated_at := now();

  if not privileged then
    if new.validated is distinct from old.validated
       or new.validated_by is distinct from old.validated_by then
      raise exception 'Solo el director del grupo puede validar héroes';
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
    if old.validated and (
         new.name is distinct from old.name
      or new.class is distinct from old.class
      or new.ancestry is distinct from old.ancestry
      or new.group_id is distinct from old.group_id
      or new.game_system is distinct from old.game_system
      or new.attr_str is distinct from old.attr_str
      or new.attr_dex is distinct from old.attr_dex
      or new.attr_con is distinct from old.attr_con
      or new.attr_int is distinct from old.attr_int
      or new.attr_wis is distinct from old.attr_wis
      or new.attr_cha is distinct from old.attr_cha
      or new.hp_max is distinct from old.hp_max
      or new.ac is distinct from old.ac
    ) then
      new.validated := false;
      new.validated_by := null;
      new.validated_at := null;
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
  return new;
end;
$$;
