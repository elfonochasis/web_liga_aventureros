import { aventurasBundle } from "./aventuras";
import { cronicasBundle } from "./cronicas";
import { getRuntimeBundle } from "./runtime";
import { matchKey } from "./foundry/names";
import type { CatalogItem, ClassDef, GameSystemId, Spell, SpeciesDef, SystemBundle } from "./types";

export * from "./types";
export * from "./mods";
export * from "./xp";
export * from "./progression";
export * from "./proficiency";
export * from "./combat";
export { aventurasBundle, cronicasBundle };
export {
  CRONICAS_COINS_PER_VE,
  cronicasCoinEncumbrance,
  cronicasLoadEffects,
  cronicasLoadLimitFor,
  cronicasLoadState,
  cronicasStartingGold,
} from "./cronicas";
export { aventurasStartingGold } from "./aventuras";

const bundles: Record<GameSystemId, SystemBundle> = {
  aventuras: aventurasBundle,
  cronicas: cronicasBundle,
};

export function resolveGameSystem(raw: string | null | undefined): GameSystemId {
  const v = (raw ?? "").toLowerCase();
  if (v.includes("cronic") || v === "cronicas") return "cronicas";
  return "aventuras";
}

export function getBundle(system: GameSystemId | string | null | undefined): SystemBundle {
  const id = resolveGameSystem(typeof system === "string" ? system : system ?? null);
  return getRuntimeBundle(id) ?? bundles[id];
}

export function systemLabel(system: GameSystemId | string | null | undefined): string {
  return getBundle(system).label;
}

export function systemShortLabel(system: GameSystemId | string | null | undefined): string {
  return getBundle(system).shortLabel;
}

export function getCatalogs(system: GameSystemId | string | null | undefined) {
  return getBundle(system).catalogs;
}

export function allItems(system: GameSystemId | string | null | undefined): CatalogItem[] {
  const c = getCatalogs(system);
  return [...c.weapons, ...c.armor, ...c.gear, ...c.magicItems];
}

export function findItem(system: GameSystemId | string | null | undefined, id: string): CatalogItem | undefined {
  return allItems(system).find((i) => i.id === id);
}

export function getClasses(system: GameSystemId | string | null | undefined): ClassDef[] {
  return getBundle(system).classes;
}

export function getSpecies(system: GameSystemId | string | null | undefined): SpeciesDef[] {
  return getBundle(system).species;
}

/** Normaliza para comparar nombres/ids: minúsculas y sin tildes. */
function fold(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Busca un conjuro por id (`ame-spell-…`) o, si no coincide, por nombre (sin tildes ni mayúsculas). */
export function findSpell(system: GameSystemId | string | null | undefined, idOrName: string): Spell | undefined {
  const spells = getCatalogs(system).spells;
  return spells.find((s) => s.id === idOrName) ?? spells.find((s) => fold(s.name) === fold(idOrName));
}

/**
 * Conjuros accesibles a una clase.
 * - `maxLevel`: nivel máximo de conjuro (usa el nivel propio de cada lista si el conjuro varía entre listas).
 * - `heroLevel`: nivel del personaje (por defecto 1); si es menor que `spellcastingStartLevel`
 *   de la clase (p. ej. paladín AME, nivel 9) no devuelve conjuros.
 */
export function spellsForClass(
  system: GameSystemId | string | null | undefined,
  classId: string,
  maxLevel = 9,
  heroLevel = 1,
): Spell[] {
  const bundle = getBundle(system);
  const cls = bundle.classes.find((c) => c.id === classId || matchKey(c.name) === matchKey(classId));
  const lists = cls?.spellLists ?? [];
  if (!lists.length || heroLevel < (cls?.spellcastingStartLevel ?? 1)) return [];
  return bundle.catalogs.spells.filter((s) =>
    lists.some((l) => (s.levels?.[l] ?? (s.lists.includes(l) ? s.level : Infinity)) <= maxLevel),
  );
}