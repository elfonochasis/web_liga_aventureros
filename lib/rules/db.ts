import { createClient } from "@/lib/supabase/server";
import type {
  CatalogItem,
  ClassDef,
  FeatureDef,
  GameSystemId,
  ItemKind,
  Spell,
  SpeciesDef,
  SystemBundle,
} from "./types";
import { aventurasBundle } from "./aventuras";
import { cronicasBundle } from "./cronicas";
import { inferProficiencyModes } from "./proficiency";
import { defaultXpTableFor } from "./xp";

const staticBundles: Record<GameSystemId, SystemBundle> = {
  aventuras: aventurasBundle,
  cronicas: cronicasBundle,
};

type CacheEntry = { at: number; bundle: SystemBundle };
const cache = new Map<GameSystemId, CacheEntry>();
const TTL_MS = 60_000;

function mapItem(row: {
  id: string;
  name: string;
  kind: string;
  cost: number | null;
  damage: string | null;
  ac: number | null;
  ac_bonus: number | null;
  ac_ame: number | null;
  ve: number | null;
  tags: string[] | null;
  description: string | null;
  game_icon?: string | null;
  data: Record<string, unknown> | null;
}): CatalogItem {
  const data = row.data ?? {};
  const gameIcon =
    row.game_icon ||
    (typeof data.gameIcon === "string" ? data.gameIcon : undefined) ||
    undefined;
  return {
    ...data,
    id: row.id,
    name: row.name,
    kind: row.kind as ItemKind,
    costGold: row.cost ?? (typeof data.costGold === "number" ? data.costGold : undefined),
    cost: typeof data.cost === "string" ? data.cost : undefined,
    damage: row.damage ?? undefined,
    acBonus: row.ac_bonus ?? (typeof data.acBonus === "number" ? data.acBonus : undefined),
    acAme: row.ac_ame ?? (typeof data.acAme === "number" ? data.acAme : undefined),
    encumbrance: row.ve ?? (typeof data.encumbrance === "number" ? data.encumbrance : undefined),
    tags: row.tags ?? undefined,
    notes: row.description ?? (typeof data.notes === "string" ? data.notes : undefined),
    gameIcon,
  } as CatalogItem;
}

function mapSpell(row: {
  id: string;
  name: string;
  level: number;
  lists: string[] | null;
  range: string | null;
  duration: string | null;
  description: string | null;
  game_icon?: string | null;
  data: Record<string, unknown> | null;
}): Spell {
  const data = row.data ?? {};
  const gameIcon =
    row.game_icon ||
    (typeof (data as { gameIcon?: string }).gameIcon === "string"
      ? (data as { gameIcon?: string }).gameIcon
      : undefined);
  return {
    ...(data as Partial<Spell>),
    id: row.id,
    name: row.name,
    level: row.level,
    lists: row.lists ?? [],
    range: row.range ?? undefined,
    duration: row.duration ?? undefined,
    description: row.description ?? undefined,
    gameIcon,
  } as Spell;
}

function normalizeClass(raw: ClassDef): ClassDef {
  const c = inferProficiencyModes(raw);
  return { ...c, xpTable: c.xpTable?.length ? c.xpTable : defaultXpTableFor(c) };
}

/**
 * Carga el bundle desde Supabase.
 * Si hay filas activas para el sistema → solo BD (sin mezclar seed).
 * Si el catálogo está vacío → seed estático (primer arranque).
 */
export async function getBundleAsync(system: GameSystemId): Promise<SystemBundle> {
  const hit = cache.get(system);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.bundle;

  const fallback = staticBundles[system];
  try {
    const supabase = await createClient();
    const [{ data: classes }, { data: species }, { data: items }, { data: spells }, { data: features }] =
      await Promise.all([
        supabase.from("rule_classes").select("*").eq("game_system", system).eq("active", true),
        supabase.from("rule_species").select("*").eq("game_system", system).eq("active", true),
        supabase.from("rule_items").select("*").eq("game_system", system).eq("active", true),
        supabase.from("rule_spells").select("*").eq("game_system", system).eq("active", true),
        supabase.from("rule_features").select("*").eq("game_system", system).eq("active", true),
      ]);

    const hasDb = !!(classes?.length || items?.length || spells?.length || species?.length);
    if (!hasDb) {
      cache.set(system, { at: Date.now(), bundle: fallback });
      return fallback;
    }

    const mappedItems = (items ?? []).map(mapItem);
    const mappedFeatures: FeatureDef[] = (features ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      description: f.description ?? undefined,
      source: (f.source as FeatureDef["source"]) ?? "general",
      ...((f.data as object) ?? {}),
    }));

    const bundle: SystemBundle = {
      ...fallback,
      classes: (classes ?? []).map((c) =>
        normalizeClass({ ...(c.data as ClassDef), id: c.id.replace(new RegExp(`^${system}-`), ""), name: c.name }),
      ),
      species: (species ?? []).map(
        (s) =>
          ({
            ...(s.data as SpeciesDef),
            id: s.id,
            name: s.name,
          }) as SpeciesDef,
      ),
      features: mappedFeatures,
      catalogs: {
        weapons: mappedItems.filter((i) => i.kind === "weapon"),
        armor: mappedItems.filter((i) => i.kind === "armor" || i.kind === "shield"),
        gear: mappedItems.filter((i) => i.kind === "gear"),
        magicItems: mappedItems.filter((i) => i.kind === "magic"),
        spells: (spells ?? []).map(mapSpell),
      },
    };
    cache.set(system, { at: Date.now(), bundle });
    return bundle;
  } catch {
    return fallback;
  }
}

export function invalidateRulesCache(system?: GameSystemId) {
  if (system) cache.delete(system);
  else cache.clear();
}

/** Serializa bundles para el asistente cliente. */
export async function loadWizardCatalogs(): Promise<Record<GameSystemId, SystemBundle>> {
  const [aventuras, cronicas] = await Promise.all([getBundleAsync("aventuras"), getBundleAsync("cronicas")]);
  return { aventuras, cronicas };
}
