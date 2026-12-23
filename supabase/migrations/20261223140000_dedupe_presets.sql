-- El seed de presets se insertó dos veces: ON CONFLICT no tenía UNIQUE
-- y el INSERT de league_presets ni siquiera lo declaraba.

delete from public.league_presets a
 using public.league_presets b
 where a.name = b.name
   and a.game_system = b.game_system
   and (a.created_at, a.id) > (b.created_at, b.id);

delete from public.equipment_pack_presets a
 using public.equipment_pack_presets b
 where a.name = b.name
   and a.game_system = b.game_system
   and (a.created_at, a.id) > (b.created_at, b.id);

create unique index if not exists league_presets_name_system_uidx
  on public.league_presets (name, game_system);

create unique index if not exists equipment_pack_presets_name_system_uidx
  on public.equipment_pack_presets (name, game_system);
