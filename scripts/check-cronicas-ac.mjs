/**
 * CA de Crónicas: la sobrecarga quita el bono de DES y no toca el penalizador.
 * Uso: node --experimental-strip-types scripts/check-cronicas-ac.mjs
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

const { shownArmorClass } = await import("../lib/heroes/load.ts");

const hero = (extra = {}) => ({
  game_system: "cronicas",
  class: "Guerrero",
  ancestry: "Enano",
  gold: 0,
  sheet: {},
  attr_str: 10,
  attr_dex: 16,
  ac: 17,
  ...extra,
});

const mail = {
  id: "mail",
  hero_id: "h",
  catalog_id: "crm-armor-cota-mallas",
  name: "Cota de mallas",
  kind: "armor",
  qty: 1,
  equipped: true,
  notes: null,
  stats: {},
};
const raft = {
  id: "raft",
  hero_id: "h",
  catalog_id: "crm-gear-balsa",
  name: "Balsa",
  kind: "gear",
  qty: 2,
  equipped: false,
  notes: null,
  stats: {},
};

assert.equal(shownArmorClass(hero(), [mail]), 17);
assert.equal(shownArmorClass(hero(), [mail, raft]), 15);
assert.equal(shownArmorClass(hero({ attr_dex: 6, ac: 14 }), [mail, raft]), 14);
assert.equal(shownArmorClass(hero(), []), 17);
assert.equal(shownArmorClass(hero(), [raft, { ...raft, id: "raft2" }]), 15);

console.log("OK: CA de Crónicas con sobrecarga");
