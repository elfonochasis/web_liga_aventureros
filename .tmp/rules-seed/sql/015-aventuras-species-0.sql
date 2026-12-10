INSERT INTO rule_species (id, game_system, name, data, active, updated_at)
SELECT id, game_system, name, data, active, updated_at
FROM jsonb_to_recordset($seedjson$[{"id":"aventuras-humano","game_system":"aventuras","name":"Humano","data":{"id":"humano","name":"Humano","size":"mediano","movement":12,"notes":"En AME la raza suele ir ligada a la clase (humano = clases no raciales).","traits":["Sin modificadores raciales | Elige una clase no racial (guerrero, mago, clérigo…). Sin bonos/penalizaciones de especie."],"featureIds":["humano-trait-1-sin-modificadores-raciales"]},"active":true,"updated_at":"2026-12-10T16:40:54.644Z"},{"id":"aventuras-incluido-clase","game_system":"aventuras","name":"Según clase (raza-como-clase)","data":{"id":"incluido-clase","name":"Según clase (raza-como-clase)","notes":"Elfo, enano, halfling y otras razas-clase eligen la «clase» racial; sus rasgos van en la ficha de clase.","traits":["Rasgos en la clase | Los rasgos raciales se listan en la clase seleccionada (raza-como-clase)."],"featureIds":["incluido-clase-trait-1-rasgos-en-la-clase"]},"active":true,"updated_at":"2026-12-10T16:40:54.644Z"}]$seedjson$::jsonb)
AS x(id text, game_system text, name text, data jsonb, active boolean, updated_at timestamptz)
ON CONFLICT (id) DO UPDATE SET
  game_system = EXCLUDED.game_system,
  name = EXCLUDED.name,
  data = EXCLUDED.data,
  active = EXCLUDED.active,
  updated_at = EXCLUDED.updated_at;