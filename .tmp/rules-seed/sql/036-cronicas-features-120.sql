INSERT INTO rule_features (id, game_system, name, description, source, data, active, updated_at)
SELECT id, game_system, name, description, source, data, active, updated_at
FROM jsonb_to_recordset($seedjson$[{"id":"cronicas-semiorco-trait-1-modificadores","game_system":"cronicas","name":"Modificadores","description":"FUE +1, CON +1, CAR −2.","source":"species","data":{"id":"semiorco-trait-1-modificadores","name":"Modificadores","description":"FUE +1, CON +1, CAR −2.","source":"species"},"active":true,"updated_at":"2026-12-10T16:40:54.652Z"},{"id":"cronicas-semiorco-trait-2-tamano-y-marcha","game_system":"cronicas","name":"Tamaño y marcha","description":"Movimiento 10 m.","source":"species","data":{"id":"semiorco-trait-2-tamano-y-marcha","name":"Tamaño y marcha","description":"Movimiento 10 m.","source":"species"},"active":true,"updated_at":"2026-12-10T16:40:54.652Z"},{"id":"cronicas-semiorco-trait-3-longevidad","game_system":"cronicas","name":"Longevidad","description":"Esperanza de vida hasta ~60 años.","source":"species","data":{"id":"semiorco-trait-3-longevidad","name":"Longevidad","description":"Esperanza de vida hasta ~60 años.","source":"species"},"active":true,"updated_at":"2026-12-10T16:40:54.652Z"},{"id":"cronicas-semiorco-trait-4-rastrear","game_system":"cronicas","name":"Rastrear","description":"Como explorador: +2 a rastrear.","source":"species","data":{"id":"semiorco-trait-4-rastrear","name":"Rastrear","description":"Como explorador: +2 a rastrear.","source":"species"},"active":true,"updated_at":"2026-12-10T16:40:54.652Z"}]$seedjson$::jsonb)
AS x(id text, game_system text, name text, description text, source text, data jsonb, active boolean, updated_at timestamptz)
ON CONFLICT (id) DO UPDATE SET
  game_system = EXCLUDED.game_system,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  source = EXCLUDED.source,
  data = EXCLUDED.data,
  active = EXCLUDED.active,
  updated_at = EXCLUDED.updated_at;