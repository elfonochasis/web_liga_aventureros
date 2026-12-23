-- Rasgos: mismos campos de icono que objetos y conjuros (import Foundry / tarjetas).
alter table public.rule_features
  add column if not exists image_url text,
  add column if not exists game_icon text;

comment on column public.rule_features.image_url is
  'URL pública del icono (p. ej. SVG Foundry en el bucket rule-assets).';
comment on column public.rule_features.game_icon is
  'Nombre game-icons de respaldo si no hay image_url.';
