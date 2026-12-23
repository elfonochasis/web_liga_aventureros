-- Hueco elegido en la hoja clásica. Nulo = se infiere al leer.
alter table public.hero_inventory
  add column if not exists equip_slot text;

alter table public.hero_inventory
  drop constraint if exists hero_inventory_equip_slot_check;

alter table public.hero_inventory
  add constraint hero_inventory_equip_slot_check
  check (
    equip_slot is null
    or equip_slot in ('head', 'body', 'feet', 'main', 'off', 'cloak', 'ring1', 'ring2')
  );

comment on column public.hero_inventory.equip_slot is 'Hueco de la hoja clásica; nulo si va en mochila o aún no se ha guardado.';
