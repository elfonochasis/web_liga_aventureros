import type { SupabaseClient } from "@supabase/supabase-js";
import { aventurasBundle } from "./aventuras";
import { cronicasBundle } from "./cronicas";
import type { CatalogItem, GameSystemId, Spell, SystemBundle } from "./types";
import { invalidateRulesCache } from "./db";

const bundles: Record<GameSystemId, SystemBundle> = {
  aventuras: aventurasBundle,
  cronicas: cronicasBundle,
};

function itemRows(system: GameSystemId, items: CatalogItem[], kind: string) {
  return items.map((i) => ({
    id: i.id,
    game_system: system,
    kind: i.kind === "custom" ? "gear" : i.kind,
    name: i.name,
    cost: i.costGold ?? null,
    damage: i.damage ?? null,
    ac: null,
    ac_bonus: i.acBonus ?? null,
    ac_ame: i.acAme ?? null,
    ve: i.encumbrance ?? null,
    tags: i.tags ?? [],
    description: i.notes ?? null,
    data: i,
    active: true,
    updated_at: new Date().toISOString(),
  }));
}

function spellRows(system: GameSystemId, spells: Spell[]) {
  return spells.map((s) => ({
    id: s.id,
    game_system: system,
    name: s.name,
    level: s.level,
    lists: s.lists ?? [],
    range: s.range ?? null,
    duration: s.duration ?? null,
    description: s.description ?? null,
    data: s,
    active: true,
    updated_at: new Date().toISOString(),
  }));
}

/** Importa/actualiza catálogos JSON → tablas rule_*. */
export async function syncRulesToDb(supabase: SupabaseClient, system?: GameSystemId) {
  const systems: GameSystemId[] = system ? [system] : ["aventuras", "cronicas"];
  let upserted = 0;

  for (const sys of systems) {
    const b = bundles[sys];
    const classes = b.classes.map((c) => ({
      id: c.id,
      game_system: sys,
      name: c.name,
      data: c,
      active: true,
      updated_at: new Date().toISOString(),
    }));
    const species = b.species.map((s) => ({
      id: s.id,
      game_system: sys,
      name: s.name,
      data: s,
      active: true,
      updated_at: new Date().toISOString(),
    }));
    const items = [
      ...itemRows(sys, b.catalogs.weapons, "weapon"),
      ...itemRows(sys, b.catalogs.armor, "armor"),
      ...itemRows(sys, b.catalogs.gear, "gear"),
      ...itemRows(sys, b.catalogs.magicItems, "magic"),
    ];
    const spells = spellRows(sys, b.catalogs.spells);

    for (const chunk of chunked(classes, 100)) {
      const { error } = await supabase.from("rule_classes").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    for (const chunk of chunked(species, 100)) {
      const { error } = await supabase.from("rule_species").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    for (const chunk of chunked(items, 80)) {
      const { error } = await supabase.from("rule_items").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    for (const chunk of chunked(spells, 80)) {
      const { error } = await supabase.from("rule_spells").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    invalidateRulesCache(sys);
  }

  return upserted;
}

function chunked<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
