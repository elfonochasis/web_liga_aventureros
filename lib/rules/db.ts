import { createClient } from "@/lib/supabase/server";
import type {
  CatalogItem,
  ClassDef,
  GameSystemId,
  ItemKind,
  Spell,
  SpeciesDef,
  SystemBundle,
} from "./types";
import { aventurasBundle } from "./aventuras";
import { cronicasBundle } from "./cronicas";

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
  data: Record<string, unknown> | null;
}): CatalogItem {
  const data = row.data ?? {};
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
  data: Record<string, unknown> | null;
}): Spell {
  const data = row.data ?? {};
  return {
    ...(data as Partial<Spell>),
    id: row.id,
    name: row.name,
    level: row.level,
    lists: row.lists ?? [],
    range: row.range ?? undefined,
    duration: row.duration ?? undefined,
    description: row.description ?? undefined,
  } as Spell;
}

/** Carga el bundle desde Supabase; si no hay filas, usa JSON estático. Cache 60s. */
export async function getBundleAsync(system: GameSystemId): Promise<SystemBundle> {
  const hit = cache.get(system);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.bundle;

  const fallback = staticBundles[system];
  try {
    const supabase = await createClient();
    const [{ data: classes }, { data: species }, { data: items }, { data: spells }] = await Promise.all([
      supabase.from("rule_classes").select("*").eq("game_system", system).eq("active", true),
      supabase.from("rule_species").select("*").eq("game_system", system).eq("active", true),
      supabase.from("rule_items").select("*").eq("game_system", system).eq("active", true),
      supabase.from("rule_spells").select("*").eq("game_system", system).eq("active", true),
    ]);

    if (!classes?.length && !items?.length && !spells?.length) {
      cache.set(system, { at: Date.now(), bundle: fallback });
      return fallback;
    }

    const mappedItems = (items ?? []).map(mapItem);
    const bundle: SystemBundle = {
      ...fallback,
      classes: (classes ?? []).map(
        (c) =>
          ({
            ...(c.data as ClassDef),
            id: c.id,
            name: c.name,
          }) as ClassDef,
      ),
      species: (species ?? []).map(
        (s) =>
          ({
            ...(s.data as SpeciesDef),
            id: s.id,
            name: s.name,
          }) as SpeciesDef,
      ),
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
