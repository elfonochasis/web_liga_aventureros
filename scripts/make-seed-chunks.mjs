/**
 * Genera SQL por lotes desde scripts/.rules-seed.json para execute_sql/MCP.
 */
import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = resolve(repoRoot, "scripts/.rules-seed.json");
const dir = resolve(repoRoot, "scripts/seed-chunks");
const data = JSON.parse(readFileSync(src, "utf8"));
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

function esc(json) {
  return JSON.stringify(json).replace(/'/g, "''");
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

const files = [];

function write(name, sql) {
  const p = resolve(dir, name);
  writeFileSync(p, sql);
  // Rutas relativas al repo: el manifiesto no debe depender de la máquina.
  files.push(relative(repoRoot, p).replace(/\\/g, "/"));
}

write(
  "00-classes.sql",
  `insert into public.rule_classes (id, game_system, name, data, active, updated_at)
select x.id, x.game_system, x.name, x.data, coalesce(x.active, true), now()
from jsonb_to_recordset('${esc(data.classes)}'::jsonb)
  as x(id text, game_system text, name text, data jsonb, active boolean)
on conflict (id) do update set
  game_system = excluded.game_system,
  name = excluded.name,
  data = excluded.data,
  active = excluded.active,
  updated_at = now();`,
);

write(
  "01-species.sql",
  `insert into public.rule_species (id, game_system, name, data, active, updated_at)
select x.id, x.game_system, x.name, x.data, coalesce(x.active, true), now()
from jsonb_to_recordset('${esc(data.species)}'::jsonb)
  as x(id text, game_system text, name text, data jsonb, active boolean)
on conflict (id) do update set
  game_system = excluded.game_system,
  name = excluded.name,
  data = excluded.data,
  active = excluded.active,
  updated_at = now();`,
);

chunk(data.features, 40).forEach((slice, i) => {
  write(
    `02-features-${String(i).padStart(2, "0")}.sql`,
    `insert into public.rule_features (id, game_system, name, description, source, data, active, updated_at)
select x.id, x.game_system, x.name, x.description, x.source, x.data, coalesce(x.active, true), now()
from jsonb_to_recordset('${esc(slice)}'::jsonb)
  as x(id text, game_system text, name text, description text, source text, data jsonb, active boolean)
on conflict (id) do update set
  game_system = excluded.game_system,
  name = excluded.name,
  description = excluded.description,
  source = excluded.source,
  data = excluded.data,
  active = excluded.active,
  updated_at = now();`,
  );
});

chunk(data.items, 25).forEach((slice, i) => {
  write(
    `03-items-${String(i).padStart(2, "0")}.sql`,
    `insert into public.rule_items (
  id, game_system, kind, name, cost, damage, ac, ac_bonus, ac_ame, ve, tags, description, game_icon, data, active, updated_at
)
select
  x.id, x.game_system, x.kind, x.name, x.cost, x.damage, x.ac, x.ac_bonus, x.ac_ame, x.ve, x.tags, x.description, x.game_icon, x.data, coalesce(x.active, true), now()
from jsonb_to_recordset('${esc(slice)}'::jsonb)
  as x(
    id text, game_system text, kind text, name text, cost numeric, damage text, ac numeric,
    ac_bonus numeric, ac_ame numeric, ve numeric, tags text[], description text, game_icon text, data jsonb, active boolean
  )
on conflict (id) do update set
  game_system = excluded.game_system,
  kind = excluded.kind,
  name = excluded.name,
  cost = excluded.cost,
  damage = excluded.damage,
  ac = excluded.ac,
  ac_bonus = excluded.ac_bonus,
  ac_ame = excluded.ac_ame,
  ve = excluded.ve,
  tags = excluded.tags,
  description = excluded.description,
  game_icon = coalesce(public.rule_items.game_icon, excluded.game_icon),
  data = case
    when public.rule_items.game_icon is not null and btrim(public.rule_items.game_icon) <> ''
      then excluded.data || jsonb_build_object('gameIcon', public.rule_items.game_icon)
    else excluded.data
  end,
  active = excluded.active,
  updated_at = now();`,
  );
});

chunk(data.spells, 20).forEach((slice, i) => {
  write(
    `04-spells-${String(i).padStart(2, "0")}.sql`,
    `insert into public.rule_spells (
  id, game_system, name, level, lists, range, duration, description, game_icon, data, active, updated_at
)
select
  x.id, x.game_system, x.name, x.level, x.lists, x.range, x.duration, x.description, x.game_icon, x.data, coalesce(x.active, true), now()
from jsonb_to_recordset('${esc(slice)}'::jsonb)
  as x(
    id text, game_system text, name text, level int, lists text[], range text, duration text,
    description text, game_icon text, data jsonb, active boolean
  )
on conflict (id) do update set
  game_system = excluded.game_system,
  name = excluded.name,
  level = excluded.level,
  lists = excluded.lists,
  range = excluded.range,
  duration = excluded.duration,
  description = excluded.description,
  game_icon = coalesce(public.rule_spells.game_icon, excluded.game_icon),
  data = case
    when public.rule_spells.game_icon is not null and btrim(public.rule_spells.game_icon) <> ''
      then excluded.data || jsonb_build_object('gameIcon', public.rule_spells.game_icon)
    else excluded.data
  end,
  active = excluded.active,
  updated_at = now();`,
  );
});

writeFileSync(resolve(dir, "manifest.json"), JSON.stringify(files, null, 2));
console.log(JSON.stringify({ chunks: files.length, dir }));
