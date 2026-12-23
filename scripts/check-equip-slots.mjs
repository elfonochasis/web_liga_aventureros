/**
 * Comprueba el reparto de huecos de la hoja clásica.
 * Uso: node --experimental-strip-types scripts/check-equip-slots.mjs
 */
import assert from "node:assert/strict";
import { assignEquipSlots, planEquipChange } from "../lib/heroes/equip-slots.ts";

const item = (id, name, kind, equipped = true, equip_slot = null) => ({
  id,
  hero_id: "h",
  catalog_id: id,
  name,
  kind,
  qty: 1,
  equipped,
  equip_slot,
  notes: null,
  stats: {},
});

const catalog = {
  helm: { id: "helm", name: "Yelmo de hierro", kind: "armor", slot: "helmet" },
  mail: { id: "mail", name: "Cota de mallas", kind: "armor", slot: "body" },
  shield: { id: "shield", name: "Escudo", kind: "shield", slot: "shield" },
  sword: { id: "sword", name: "Espada larga", kind: "weapon" },
  dagger: { id: "dagger", name: "Daga", kind: "weapon" },
  halberd: { id: "halberd", name: "Alabarda", kind: "weapon", damageTwoHands: "1d10", tags: ["dos manos"] },
  longsword: { id: "longsword", name: "Espada larga", kind: "weapon", damageTwoHands: "1d10", tags: ["Versátil (a dos manos 1d10)"] },
  rope: { id: "rope", name: "Cuerda", kind: "gear" },
};

const of = (row) => catalog[row.catalog_id];

const basic = assignEquipSlots(
  [item("helm", "Yelmo de hierro", "armor"), item("mail", "Cota de mallas", "armor"), item("shield", "Escudo", "shield"), item("sword", "Espada larga", "weapon")],
  of,
);
assert.equal(basic.slots.head?.item.id, "helm");
assert.equal(basic.slots.body?.item.id, "mail");
assert.equal(basic.slots.off?.item.id, "shield");
assert.equal(basic.slots.main?.item.id, "sword");
assert.equal(basic.extra.length, 0);

const two = assignEquipSlots([item("halberd", "Alabarda", "weapon"), item("rope", "Cuerda", "gear")], of);
assert.equal(two.slots.main?.item.id, "halberd");
assert.equal(two.slots.off?.item.id, "halberd");
assert.equal(two.extra[0]?.item.id, "rope");

const versatile = assignEquipSlots(
  [item("longsword", "Espada larga", "weapon"), item("shield", "Escudo", "shield")],
  of,
);
assert.equal(versatile.slots.main?.item.id, "longsword");
assert.equal(versatile.slots.off?.item.id, "shield");

const saved = assignEquipSlots(
  [item("sword", "Espada larga", "weapon", true, "off"), item("dagger", "Daga", "weapon", true, "main")],
  of,
);
assert.equal(saved.slots.off?.item.id, "sword");
assert.equal(saved.slots.main?.item.id, "dagger");

const swap = planEquipChange(
  [item("sword", "Espada larga", "weapon", true, "main"), item("dagger", "Daga", "weapon", false)],
  of,
  "dagger",
  true,
  "main",
);
assert.equal(swap.ok, true);
assert.deepEqual(
  swap.ok ? swap.patches : [],
  [
    { id: "sword", equipped: false, equip_slot: null },
    { id: "dagger", equipped: true, equip_slot: "main" },
  ],
);

const bad = planEquipChange([item("shield", "Escudo", "shield", false)], of, "shield", true, "main");
assert.equal(bad.ok, false);

const both = planEquipChange(
  [item("shield", "Escudo", "shield", true, "off"), item("halberd", "Alabarda", "weapon", false)],
  of,
  "halberd",
  true,
  "off",
);
assert.equal(both.ok, true);
assert.equal(both.ok && both.patches.some((p) => p.id === "shield" && !p.equipped), true);
assert.equal(both.ok && both.patches.find((p) => p.id === "halberd")?.equip_slot, "main");

console.log("OK: huecos de equipo");
