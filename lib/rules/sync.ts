import type { SupabaseClient } from "@supabase/supabase-js";
import { aventurasBundle } from "./aventuras";
import { cronicasBundle } from "./cronicas";
import type { CatalogItem, ClassDef, FeatureDef, GameSystemId, Spell, SpeciesDef, SystemBundle } from "./types";
import { invalidateRulesCache } from "./db";
import { inferProficiencyModes } from "./proficiency";
import { defaultXpTableFor } from "./xp";

const bundles: Record<GameSystemId, SystemBundle> = {
  aventuras: aventurasBundle,
  cronicas: cronicasBundle,
};

function slugPart(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function prepareClass(c: ClassDef): ClassDef {
  const withProf = inferProficiencyModes(c);
  const xpTable = withProf.xpTable?.length ? withProf.xpTable : defaultXpTableFor(withProf);
  const featureIds =
    withProf.featureIds?.length
      ? withProf.featureIds
      : (withProf.features ?? []).map((f, i) => `${withProf.id}-feat-${i + 1}-${slugPart(f)}`);
  return { ...withProf, xpTable, featureIds };
}

function featuresFromClass(sys: GameSystemId, c: ClassDef): FeatureDef[] {
  return (c.features ?? []).map((text, i) => ({
    id: c.featureIds?.[i] ?? `${c.id}-feat-${i + 1}-${slugPart(text)}`,
    name: text.slice(0, 80),
    description: text,
    source: "class" as const,
  }));
}

function featuresFromSpecies(sys: GameSystemId, s: SpeciesDef): FeatureDef[] {
  const texts = [...(s.traits ?? []), ...(s.skillNotes ?? [])];
  return texts.map((text, i) => ({
    id: s.featureIds?.[i] ?? `${s.id}-trait-${i + 1}-${slugPart(text)}`,
    name: text.slice(0, 80),
    description: text,
    source: "species" as const,
  }));
}

function itemRows(system: GameSystemId, items: CatalogItem[]) {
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

/** Importa/actualiza catálogos seed → tablas rule_*. */
export async function syncRulesToDb(supabase: SupabaseClient, system?: GameSystemId) {
  const systems: GameSystemId[] = system ? [system] : ["aventuras", "cronicas"];
  let upserted = 0;

  for (const sys of systems) {
    const b = bundles[sys];
    const preparedClasses = b.classes.map(prepareClass);
    const featureMap = new Map<string, FeatureDef>();
    for (const c of preparedClasses) {
      for (const f of featuresFromClass(sys, c)) featureMap.set(f.id, f);
    }
    for (const s of b.species) {
      for (const f of featuresFromSpecies(sys, s)) featureMap.set(f.id, f);
    }

    const classesPlain = preparedClasses.map((c) => ({
      id: c.id,
      game_system: sys,
      name: c.name,
      data: c,
      active: true,
      updated_at: new Date().toISOString(),
    }));
    const species = b.species.map((s) => {
      const texts = [...(s.traits ?? []), ...(s.skillNotes ?? [])];
      const featureIds = texts.map((t, i) => s.featureIds?.[i] ?? `${s.id}-trait-${i + 1}-${slugPart(t)}`);
      return {
        id: s.id,
        game_system: sys,
        name: s.name,
        data: { ...s, featureIds },
        active: true,
        updated_at: new Date().toISOString(),
      };
    });
    const features = [...featureMap.values()].map((f) => ({
      id: f.id,
      game_system: sys,
      name: f.name,
      description: f.description ?? null,
      source: f.source,
      data: f,
      active: true,
      updated_at: new Date().toISOString(),
    }));
    const items = [
      ...itemRows(sys, b.catalogs.weapons),
      ...itemRows(sys, b.catalogs.armor),
      ...itemRows(sys, b.catalogs.gear),
      ...itemRows(sys, b.catalogs.magicItems),
    ];
    const spells = spellRows(sys, b.catalogs.spells);

    for (const chunk of chunked(classesPlain, 100)) {
      const { error } = await supabase.from("rule_classes").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    for (const chunk of chunked(species, 100)) {
      const { error } = await supabase.from("rule_species").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    for (const chunk of chunked(features, 100)) {
      const { error } = await supabase.from("rule_features").upsert(chunk, { onConflict: "id" });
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
