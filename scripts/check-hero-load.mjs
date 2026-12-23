/**
 * Comprueba carga de Crónicas y peso de Aventuras.
 * Uso: node --experimental-strip-types scripts/check-hero-load.mjs
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

register(
  "data:text/javascript," +
    encodeURIComponent(`
      import { existsSync } from "node:fs";
      import { dirname, join } from "node:path";
      import { fileURLToPath, pathToFileURL } from "node:url";
      const root = ${JSON.stringify(process.cwd())};
      export async function resolve(specifier, context, next) {
        let spec = specifier;
        if (spec.startsWith("@/")) spec = pathToFileURL(join(root, spec.slice(2))).href;
        try {
          return await next(spec, context);
        } catch (err) {
          if (spec.startsWith("file:") || spec.startsWith(".") || spec.startsWith("/")) {
            const base = spec.startsWith("file:") ? fileURLToPath(spec) : join(dirname(fileURLToPath(context.parentURL)), spec);
            for (const ext of [".ts", ".tsx", ".js", "/index.ts"]) {
              if (existsSync(base + ext)) return next(pathToFileURL(base + ext).href, context);
            }
          }
          throw err;
        }
      }
      export async function load(url, context, next) {
        if (url.endsWith(".json")) return next(url, { ...context, importAttributes: { type: "json" } });
        return next(url, context);
      }
    `),
  pathToFileURL("./"),
);

const { heroLoad, loadBlocksCarry } = await import("../lib/heroes/load.ts");

const hero = (system, extra = {}) => ({
  id: "h",
  game_system: system,
  class: "Guerrero",
  ancestry: null,
  attr_str: 10,
  gold: 0,
  sheet: {},
  ...extra,
});

const item = (id, qty = 1) => ({
  id,
  hero_id: "h",
  catalog_id: id,
  name: id,
  kind: "gear",
  qty,
  equipped: false,
  notes: null,
  stats: {},
});

const catalog = {
  rope: { id: "rope", name: "Cuerda", kind: "gear", encumbrance: 1, weightKg: 2 },
  chest: { id: "chest", name: "Cofre", kind: "gear", encumbrance: 40, weightKg: 20 },
};
const of = (row) => catalog[row.catalog_id];

const light = heroLoad(hero("cronicas"), [item("rope")], of);
assert.equal(light.system, "cronicas");
assert.equal(light.state, "ligera");
assert.equal(loadBlocksCarry(light), null);

const over = heroLoad(hero("cronicas"), [item("chest")], of);
assert.equal(over.system, "cronicas");
assert.equal(over.state, "sobrecargado");
assert.match(loadBlocksCarry(over) ?? "", /Sobrecargado/);

const coins = heroLoad(hero("cronicas", { gold: 150 }), [item("rope")], of);
assert.equal(coins.system === "cronicas" && coins.ve, 2);

const kg = heroLoad(hero("aventuras"), [item("rope", 2)], of);
assert.equal(kg.system, "aventuras");
assert.equal(kg.kg, 4);
assert.equal(kg.state, "ligera");
assert.equal(loadBlocksCarry(kg), null);

const heavy = heroLoad(hero("aventuras", { ancestry: "Humano" }), [item("chest", 2)], of);
assert.equal(heavy.system === "aventuras" && heavy.state, "pesada");
assert.equal(heavy.system === "aventuras" && heavy.movement, 6);
assert.equal(loadBlocksCarry(heavy), null);

const elf = heroLoad(hero("aventuras", { ancestry: "Elfa" }), [item("chest"), item("rope", 5)], of);
assert.equal(elf.system === "aventuras" && elf.kg, 30);
assert.equal(elf.system === "aventuras" && elf.state, "pesada");

const excess = heroLoad(hero("aventuras"), [item("chest", 5)], of);
assert.equal(excess.system === "aventuras" && excess.state, "excesiva");
assert.equal(loadBlocksCarry(excess), null);

console.log("OK: carga de la hoja");
