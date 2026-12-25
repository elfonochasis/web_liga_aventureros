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
import { clearRuntimeBundles, setRuntimeBundle } from "./runtime";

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
  image_url?: string | null;
  data: Record<string, unknown> | null;
}): CatalogItem {
  const data = row.data ?? {};
  const gameIcon =
    row.game_icon ||
    (typeof data.gameIcon === "string" ? data.gameIcon : undefined) ||
    undefined;
  const imageUrl =
    row.image_url ||
    (typeof data.imageUrl === "string" ? data.imageUrl : undefined) ||
    undefined;
  return {
    ...data,
    id: row.id,
    name: row.name,
    kind: row.kind as ItemKind,
    costGold:
      row.cost != null && Number.isFinite(Number(row.cost))
        ? Number(row.cost)
        : typeof data.costGold === "number"
          ? data.costGold
          : undefined,
    cost: typeof data.cost === "string" ? data.cost : undefined,
    damage: row.damage ?? undefined,
    acBonus: row.ac_bonus ?? (typeof data.acBonus === "number" ? data.acBonus : undefined),
    acAme: row.ac_ame ?? (typeof data.acAme === "number" ? data.acAme : undefined),
    encumbrance: row.ve ?? (typeof data.encumbrance === "number" ? data.encumbrance : undefined),
    tags: row.tags ?? undefined,
    notes: row.description ?? (typeof data.notes === "string" ? data.notes : undefined),
    gameIcon,
    imageUrl,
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
  image_url?: string | null;
  data: Record<string, unknown> | null;
}): Spell {
  const data = row.data ?? {};
  const gameIcon =
    row.game_icon ||
    (typeof (data as { gameIcon?: string }).gameIcon === "string"
      ? (data as { gameIcon?: string }).gameIcon
      : undefined);
  const imageUrl =
    row.image_url ||
    (typeof (data as { imageUrl?: string }).imageUrl === "string"
      ? (data as { imageUrl?: string }).imageUrl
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
    imageUrl,
  } as Spell;
}

function normalizeClass(raw: ClassDef): ClassDef {
  const c = inferProficiencyModes(raw);
  return { ...c, xpTable: c.xpTable?.length ? c.xpTable : defaultXpTableFor(c) };
}

type RuleCatalogTable = "rule_classes" | "rule_species" | "rule_items" | "rule_spells" | "rule_features";

/**
 * PostgREST corta en 1000 filas; el catálogo de conjuros ya se acerca a ese tope.
 * Pagina con orden estable para no recortar el bundle de reglas.
 */
async function fetchActiveCatalogRows(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: RuleCatalogTable,
  system: GameSystemId,
): Promise<Record<string, unknown>[]> {
  const page = 1000;
  const out: Record<string, unknown>[] = [];
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("game_system", system)
      .eq("active", true)
      .order("id")
      .range(from, from + page - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as unknown as Record<string, unknown>[];
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
}

/**
 * Carga el bundle desde Supabase.
 * Si hay filas activas para el sistema → solo BD (sin mezclar seed).
 * Si el catálogo está vacío → seed estático (primer arranque).
 */
export async function getBundleAsync(system: GameSystemId): Promise<SystemBundle> {
  const hit = cache.get(system);
  if (hit && Date.now() - hit.at < TTL_MS) {
    setRuntimeBundle(system, hit.bundle);
    return hit.bundle;
  }

  const fallback = staticBundles[system];
  try {
    const supabase = await createClient();
    const [classes, species, items, spells, features] = await Promise.all([
      fetchActiveCatalogRows(supabase, "rule_classes", system),
      fetchActiveCatalogRows(supabase, "rule_species", system),
      fetchActiveCatalogRows(supabase, "rule_items", system),
      fetchActiveCatalogRows(supabase, "rule_spells", system),
      fetchActiveCatalogRows(supabase, "rule_features", system),
    ]);

    const hasDb = !!(classes.length || items.length || spells.length || species.length);
    if (!hasDb) {
      cache.set(system, { at: Date.now(), bundle: fallback });
      setRuntimeBundle(system, fallback);
      return fallback;
    }

    const mappedItems = items.map((row) => mapItem(row as Parameters<typeof mapItem>[0]));
    const mappedFeatures: FeatureDef[] = features.map((f) => {
      const data = (f.data ?? {}) as Record<string, unknown>;
      return {
        id: String(f.id),
        name: String(f.name),
        description: typeof f.description === "string" ? f.description : undefined,
        source: (f.source as FeatureDef["source"]) ?? "general",
        ...data,
        gameIcon: (f.game_icon as string | null) || (typeof data.gameIcon === "string" ? data.gameIcon : undefined),
        imageUrl: (f.image_url as string | null) || (typeof data.imageUrl === "string" ? data.imageUrl : undefined),
      };
    });

    const bundle: SystemBundle = {
      ...fallback,
      classes: classes.map((c) =>
        normalizeClass({
          ...(c.data as ClassDef),
          id: String(c.id).replace(new RegExp(`^${system}-`), ""),
          name: String(c.name),
          imageUrl: (c.image_url as string | null) || (c.data as ClassDef)?.imageUrl,
        }),
      ),
      species: species.map(
        (s) =>
          ({
            ...(s.data as SpeciesDef),
            id: String(s.id),
            name: String(s.name),
            imageUrl: (s.image_url as string | null) || (s.data as SpeciesDef)?.imageUrl,
          }) as SpeciesDef,
      ),
      features: mappedFeatures,
      catalogs: {
        weapons: mappedItems.filter((i) => i.kind === "weapon"),
        armor: mappedItems.filter((i) => i.kind === "armor" || i.kind === "shield"),
        gear: mappedItems.filter((i) => i.kind === "gear"),
        magicItems: mappedItems.filter((i) => i.kind === "magic"),
        spells: spells.map((row) => mapSpell(row as Parameters<typeof mapSpell>[0])),
      },
    };
    cache.set(system, { at: Date.now(), bundle });
    setRuntimeBundle(system, bundle);
    return bundle;
  } catch {
    return fallback;
  }
}

export function invalidateRulesCache(system?: GameSystemId) {
  if (system) cache.delete(system);
  else cache.clear();
  clearRuntimeBundles(system);
}

/** Hidrata ambos sistemas para lookups síncronos (findItem, combate, PDF). */
export async function hydrateRules() {
  await Promise.all([getBundleAsync("aventuras"), getBundleAsync("cronicas")]);
}

/** Serializa bundles para el asistente cliente. */
export async function loadWizardCatalogs(): Promise<Record<GameSystemId, SystemBundle>> {
  const [aventuras, cronicas] = await Promise.all([getBundleAsync("aventuras"), getBundleAsync("cronicas")]);
  return { aventuras, cronicas };
}

export type LeagueRuleOptions = Record<
  GameSystemId,
  { classes: { id: string; label: string }[]; species: { id: string; label: string }[]; alignments: string[] }
>;

/** Opciones de clase/especie/alineamiento para el formulario de liga, desde la BD (solo lo que el formulario lee). */
export async function loadLeagueRuleOptions(): Promise<LeagueRuleOptions> {
  const all = await loadWizardCatalogs();
  const slim = (b: SystemBundle) => ({
    classes: b.classes.map((c) => ({ id: c.id, label: c.name })),
    species: b.species.map((x) => ({ id: x.id, label: x.name })),
    alignments: b.alignments,
  });
  return { aventuras: slim(all.aventuras), cronicas: slim(all.cronicas) };
}
