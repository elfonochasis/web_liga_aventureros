import type { SupabaseClient } from "@supabase/supabase-js";
import { aventurasBundle } from "./aventuras";
import { cronicasBundle } from "./cronicas";
import type { CatalogItem, ClassDef, FeatureDef, GameSystemId, Spell, SpeciesDef, SystemBundle } from "./types";
import { invalidateRulesCache } from "./db";
import { resolveCatalogIcon } from "./icons";
import { inferProficiencyModes } from "./proficiency";
import { parseFeatureLine } from "./feature-text";
import { attachProgression } from "./progression";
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
      : (withProf.features ?? []).map((f, i) => {
          const name = parseFeatureLine(f).name || f;
          return `${withProf.id}-feat-${i + 1}-${slugPart(name)}`;
        });
  let prepared: ClassDef = { ...withProf, xpTable, featureIds };
  if (!prepared.progression?.length) {
    prepared = attachProgression(prepared);
  }
  return prepared;
}

/** Rasgos de clase (nivel 1 + hitos de progression) → rule_features. */
function featuresFromClass(_sys: GameSystemId, c: ClassDef): FeatureDef[] {
  const out: FeatureDef[] = [];
  const seen = new Set<string>();

  const push = (text: string, level: number | undefined, index: number, preferredId?: string) => {
    const parsed = parseFeatureLine(text);
    const id =
      preferredId ||
      (level && level > 1
        ? `${c.id}-lv${level}-feat-${index + 1}-${slugPart(parsed.name || text)}`
        : `${c.id}-feat-${index + 1}-${slugPart(parsed.name || text)}`);
    if (seen.has(id)) return;
    seen.add(id);
    out.push({
      id,
      name: parsed.name,
      description: parsed.description,
      source: "class",
      ...(level && level > 1 ? { level } : {}),
    });
  };

  // Preferir progression (incluye nv.1 con cls.features tras attachProgression).
  if (c.progression?.length) {
    for (const row of c.progression) {
      (row.features ?? []).forEach((text, i) => {
        const preferred =
          row.level === 1 ? c.featureIds?.[i] ?? row.featureIds?.[i] : row.featureIds?.[i];
        push(text, row.level, i, preferred);
      });
    }
  } else {
    (c.features ?? []).forEach((text, i) => push(text, undefined, i, c.featureIds?.[i]));
  }
  return out;
}

function featuresFromSpecies(_sys: GameSystemId, s: SpeciesDef): FeatureDef[] {
  const texts = [...(s.traits ?? []), ...(s.skillNotes ?? [])];
  return texts.map((text, i) => {
    const parsed = parseFeatureLine(text);
    return {
      id: s.featureIds?.[i] ?? `${s.id}-trait-${i + 1}-${slugPart(parsed.name || text)}`,
      name: parsed.name,
      description: parsed.description,
      source: "species" as const,
    };
  });
}

function itemRows(system: GameSystemId, items: CatalogItem[]) {
  return items.map((i) => {
    const kind = i.kind === "custom" ? "gear" : i.kind;
    const gameIcon = resolveCatalogIcon({ gameIcon: i.gameIcon, kind, name: i.name, tags: i.tags });
    const data = { ...i, kind, gameIcon };
    return {
      id: i.id,
      game_system: system,
      kind,
      name: i.name,
      cost: i.costGold ?? null,
      damage: i.damage ?? null,
      ac: null,
      ac_bonus: i.acBonus ?? null,
      ac_ame: i.acAme ?? null,
      ve: i.encumbrance ?? null,
      tags: i.tags ?? [],
      description: i.notes ?? null,
      game_icon: gameIcon,
      data,
      active: true,
      updated_at: new Date().toISOString(),
    };
  });
}

function spellRows(system: GameSystemId, spells: Spell[]) {
  return spells.map((s) => {
    const gameIcon = resolveCatalogIcon({ gameIcon: s.gameIcon, spell: true });
    const data = { ...s, gameIcon };
    return {
      id: s.id,
      game_system: system,
      name: s.name,
      level: s.level,
      lists: s.lists ?? [],
      range: s.range ?? null,
      duration: s.duration ?? null,
      description: s.description ?? null,
      game_icon: gameIcon,
      data,
      active: true,
      updated_at: new Date().toISOString(),
    };
  });
}

export type RulesSeedCatalog = {
  system: GameSystemId;
  classes: Record<string, unknown>[];
  species: Record<string, unknown>[];
  features: Record<string, unknown>[];
  items: Record<string, unknown>[];
  spells: Record<string, unknown>[];
};

/** Construye filas seed (sin tocar BD). */
export function buildRulesCatalog(system: GameSystemId): RulesSeedCatalog {
  const b = bundles[system];
  const preparedClasses = b.classes.map(prepareClass);
  const featureMap = new Map<string, FeatureDef>();
  for (const c of preparedClasses) {
    for (const f of featuresFromClass(system, c)) featureMap.set(f.id, f);
  }
  for (const s of b.species) {
    for (const f of featuresFromSpecies(system, s)) featureMap.set(f.id, f);
  }

  // PK es solo `id`: prefijamos sistema para no pisar AME ↔ Crónicas.
  const classes = preparedClasses.map((c) => {
    const id = c.id.startsWith(`${system}-`) ? c.id : `${system}-${c.id}`;
    return {
      id,
      game_system: system,
      name: c.name,
      data: { ...c, id: c.id },
      active: true,
      updated_at: new Date().toISOString(),
    };
  });
  const species = b.species.map((s) => {
    const texts = [...(s.traits ?? []), ...(s.skillNotes ?? [])];
    const featureIds = texts.map((t, i) => {
      const name = parseFeatureLine(t).name || t;
      return s.featureIds?.[i] ?? `${s.id}-trait-${i + 1}-${slugPart(name)}`;
    });
    const id = s.id.startsWith(`${system}-`) ? s.id : `${system}-${s.id}`;
    return {
      id,
      game_system: system,
      name: s.name,
      data: { ...s, featureIds },
      active: true,
      updated_at: new Date().toISOString(),
    };
  });
  const features = [...featureMap.values()].map((f) => {
    const id = f.id.startsWith(`${system}-`) ? f.id : `${system}-${f.id}`;
    return {
      id,
      game_system: system,
      name: f.name,
      description: f.description ?? null,
      source: f.source,
      data: { ...f, id: f.id },
      active: true,
      updated_at: new Date().toISOString(),
    };
  });
  const items = [
    ...itemRows(system, b.catalogs.weapons),
    ...itemRows(system, b.catalogs.armor),
    ...itemRows(system, b.catalogs.gear),
    ...itemRows(system, b.catalogs.magicItems),
  ];
  const spells = spellRows(system, b.catalogs.spells);
  return { system, classes, species, features, items, spells };
}

type IconExtra = { game_icon: string | null; image_url: string | null };

function applyIconExtras(
  catalog: RulesSeedCatalog,
  itemExtras: Map<string, IconExtra>,
  spellExtras: Map<string, IconExtra>,
) {
  for (const row of catalog.items as {
    id: string;
    kind: string;
    name: string;
    tags: string[];
    game_icon: string;
    data: Record<string, unknown>;
    image_url?: string;
  }[]) {
    const prev = itemExtras.get(row.id);
    if (prev?.game_icon) {
      const icon = resolveCatalogIcon({
        gameIcon: prev.game_icon,
        kind: row.kind,
        name: row.name,
        tags: row.tags,
      });
      row.game_icon = icon;
      row.data = { ...row.data, gameIcon: icon };
    }
    if (prev?.image_url) row.image_url = prev.image_url;
  }
  for (const row of catalog.spells as {
    id: string;
    game_icon: string;
    data: Record<string, unknown>;
    image_url?: string;
  }[]) {
    const prev = spellExtras.get(row.id);
    if (prev?.game_icon) {
      const icon = resolveCatalogIcon({ gameIcon: prev.game_icon, spell: true });
      row.game_icon = icon;
      row.data = { ...row.data, gameIcon: icon };
    }
    if (prev?.image_url) row.image_url = prev.image_url;
  }
}

/** Importa/actualiza catálogos seed → tablas rule_*. */
export async function syncRulesToDb(supabase: SupabaseClient, system?: GameSystemId) {
  const systems: GameSystemId[] = system ? [system] : ["aventuras", "cronicas"];
  let upserted = 0;

  for (const sys of systems) {
    const catalog = buildRulesCatalog(sys);

    // Conservar iconos/imagenes ya personalizados en BD al reimportar seed.
    const { data: existingItems } = await supabase
      .from("rule_items")
      .select("id, game_icon, image_url")
      .eq("game_system", sys);
    const { data: existingSpells } = await supabase
      .from("rule_spells")
      .select("id, game_icon, image_url")
      .eq("game_system", sys);
    const itemExtras = new Map(
      (existingItems ?? []).map((r) => [r.id as string, { game_icon: r.game_icon as string | null, image_url: r.image_url as string | null }]),
    );
    const spellExtras = new Map(
      (existingSpells ?? []).map((r) => [r.id as string, { game_icon: r.game_icon as string | null, image_url: r.image_url as string | null }]),
    );
    applyIconExtras(catalog, itemExtras, spellExtras);

    for (const chunk of chunked(catalog.classes, 100)) {
      const { error } = await supabase.from("rule_classes").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    for (const chunk of chunked(catalog.species, 100)) {
      const { error } = await supabase.from("rule_species").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    for (const chunk of chunked(catalog.features, 100)) {
      const { error } = await supabase.from("rule_features").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    for (const chunk of chunked(catalog.items, 80)) {
      const { error } = await supabase.from("rule_items").upsert(chunk, { onConflict: "id" });
      if (error) throw new Error(error.message);
      upserted += chunk.length;
    }
    for (const chunk of chunked(catalog.spells, 80)) {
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
