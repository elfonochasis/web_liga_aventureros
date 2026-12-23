/**
 * Combate derivado para fichas AME / Crónicas: salvaciones, THAC0/BA, líneas de arma.
 * Tablas B/X-OSE simplificadas por arquetipo de clase (no sustituyen el manual).
 */
import type { HeroInventoryItem } from "@/lib/types";
import { aventurasBundle } from "./aventuras";
import { cronicasBundle } from "./cronicas";
import { getRuntimeBundle } from "./runtime";
import type { CatalogItem, ClassDef, ClassProgressionRow, GameSystemId, SystemBundle } from "./types";
import { attrModFor } from "./mods";
import { matchKey } from "./foundry/names";

const bundles: Record<GameSystemId, SystemBundle> = {
  aventuras: aventurasBundle,
  cronicas: cronicasBundle,
};

function resolveGameSystem(raw: string | null | undefined): GameSystemId {
  const v = (raw ?? "").toLowerCase();
  if (v.includes("cronic") || v === "cronicas") return "cronicas";
  return "aventuras";
}

function bundleOf(system: GameSystemId | string | null | undefined): SystemBundle {
  const id = resolveGameSystem(typeof system === "string" ? system : system ?? null);
  return getRuntimeBundle(id) ?? bundles[id];
}

function progressionAt(cls: ClassDef | undefined, level: number): ClassProgressionRow | undefined {
  const rows = cls?.progression;
  if (!rows?.length) return undefined;
  const lv = Math.max(1, level);
  return rows.find((r) => r.level === lv) ?? [...rows].reverse().find((r) => r.level <= lv);
}

function catalogItems(system: GameSystemId | string | null | undefined): CatalogItem[] {
  const c = bundleOf(system).catalogs;
  return [...c.weapons, ...c.armor, ...c.gear, ...c.magicItems];
}
function findItem(system: GameSystemId | string | null | undefined, id: string): CatalogItem | undefined {
  return catalogItems(system).find((i) => i.id === id);
}

function getClasses(system: GameSystemId | string | null | undefined): ClassDef[] {
  return bundleOf(system).classes;
}

function getSpecies(system: GameSystemId | string | null | undefined) {
  return bundleOf(system).species;
}

export type SaveKey = "poison" | "wands" | "paralysis" | "breath" | "spells";

export const SAVE_LABELS: Record<SaveKey, string> = {
  poison: "Veneno / Muerte",
  wands: "Varitas mágicas",
  paralysis: "Petrificación / Parálisis",
  breath: "Armas de aliento",
  spells: "Conjuros / Armas mágicas",
};

export const SAVE_ORDER: SaveKey[] = ["poison", "wands", "paralysis", "breath", "spells"];

type SaveRow = Record<SaveKey, number>;

/** Bandas [nivelMáx, valores]. */
type SaveBand = { maxLevel: number; saves: SaveRow };

const FIGHTER_SAVES: SaveBand[] = [
  { maxLevel: 3, saves: { poison: 12, wands: 13, paralysis: 14, breath: 15, spells: 16 } },
  { maxLevel: 6, saves: { poison: 10, wands: 11, paralysis: 12, breath: 13, spells: 14 } },
  { maxLevel: 9, saves: { poison: 8, wands: 9, paralysis: 10, breath: 10, spells: 12 } },
  { maxLevel: 12, saves: { poison: 6, wands: 7, paralysis: 8, breath: 8, spells: 10 } },
  { maxLevel: 99, saves: { poison: 4, wands: 5, paralysis: 6, breath: 5, spells: 8 } },
];

const CLERIC_SAVES: SaveBand[] = [
  { maxLevel: 4, saves: { poison: 11, wands: 12, paralysis: 14, breath: 16, spells: 15 } },
  { maxLevel: 8, saves: { poison: 9, wands: 10, paralysis: 12, breath: 14, spells: 12 } },
  { maxLevel: 12, saves: { poison: 7, wands: 8, paralysis: 10, breath: 12, spells: 10 } },
  { maxLevel: 99, saves: { poison: 5, wands: 6, paralysis: 8, breath: 10, spells: 8 } },
];

const MAGE_SAVES: SaveBand[] = [
  { maxLevel: 5, saves: { poison: 13, wands: 14, paralysis: 13, breath: 16, spells: 15 } },
  { maxLevel: 10, saves: { poison: 11, wands: 12, paralysis: 11, breath: 14, spells: 12 } },
  { maxLevel: 15, saves: { poison: 8, wands: 9, paralysis: 8, breath: 11, spells: 8 } },
  { maxLevel: 99, saves: { poison: 5, wands: 6, paralysis: 5, breath: 8, spells: 5 } },
];

const THIEF_SAVES: SaveBand[] = [
  { maxLevel: 4, saves: { poison: 13, wands: 14, paralysis: 13, breath: 16, spells: 15 } },
  { maxLevel: 8, saves: { poison: 12, wands: 13, paralysis: 11, breath: 14, spells: 13 } },
  { maxLevel: 12, saves: { poison: 10, wands: 11, paralysis: 9, breath: 12, spells: 10 } },
  { maxLevel: 99, saves: { poison: 8, wands: 9, paralysis: 7, breath: 10, spells: 8 } },
];

export type CombatArchetype = "fighter" | "cleric" | "mage" | "thief";

/** Arquetipo de salvación / progresión de ataque. */
export function combatArchetype(cls: ClassDef | undefined): CombatArchetype {
  if (!cls) return "fighter";
  const id = `${cls.id} ${cls.name}`.toLowerCase();
  if (/ladron|asesino/.test(id)) return "thief";
  if (cls.spellLists?.some((l) => ["mago", "ilusionista"].includes(l)) || /mago|ilusionista/.test(id) || cls.hitDie <= 4) {
    return "mage";
  }
  if (cls.spellLists?.some((l) => ["clerigo", "druida"].includes(l)) || /clerigo|druida/.test(id)) {
    return "cleric";
  }
  if (/elfo/.test(id) && cls.spellLists?.includes("mago")) return "mage";
  return "fighter";
}

function pickBand(bands: SaveBand[], level: number): SaveRow {
  const lv = Math.max(1, level);
  return (bands.find((b) => lv <= b.maxLevel) ?? bands[bands.length - 1]).saves;
}

/** Tiradas de salvación (umbral en d20; menor o igual = éxito en AME). */
export function savesForClass(cls: ClassDef | undefined, level: number): SaveRow {
  const imported = progressionAt(cls, level)?.saves;
  if (imported && imported.length >= 5) {
    return {
      poison: imported[0],
      wands: imported[1],
      paralysis: imported[2],
      breath: imported[3],
      spells: imported[4],
    };
  }
  const arch = combatArchetype(cls);
  if (arch === "cleric") return pickBand(CLERIC_SAVES, level);
  if (arch === "mage") return pickBand(MAGE_SAVES, level);
  if (arch === "thief") return pickBand(THIEF_SAVES, level);
  return pickBand(FIGHTER_SAVES, level);
}

/**
 * THAC0 AME (d20): fighter mejora cada 3 niveles; clérigo/ladrón cada 4; mago cada 5.
 * shortcut: tablas OSE resumidas, no cubre reglas opcionales de maestría.
 */
export function thac0ForClass(cls: ClassDef | undefined, level: number): number {
  const imported = progressionAt(cls, level)?.thac0;
  if (imported != null) return imported;
  const lv = Math.max(1, level);
  const arch = combatArchetype(cls);
  if (arch === "fighter") return Math.max(5, 19 - Math.floor((lv - 1) / 3) * 2);
  if (arch === "cleric" || arch === "thief") return Math.max(7, 19 - Math.floor((lv - 1) / 4) * 2);
  return Math.max(9, 19 - Math.floor((lv - 1) / 5) * 2);
}

/** Bono de ataque de clase (20 − THAC0), sin mod de característica. */
export function classAttackBonus(cls: ClassDef | undefined, level: number): number {
  const imported = progressionAt(cls, level)?.ba;
  if (imported != null) return imported;
  return 20 - thac0ForClass(cls, level);
}

/** Tirada mínima para golpear una CA descendente (AME). */
export function rollToHitAc(thac0: number, ac: number): number {
  return Math.min(20, Math.max(1, thac0 - ac));
}

export type WeaponCombatLine = {
  name: string;
  attack: string;
  damage: string;
  range: string;
  isRanged: boolean;
};

function fmtBonus(n: number): string {
  return n >= 0 ? `+${n}` : String(n);
}

function resolveCatalog(
  system: GameSystemId,
  item: HeroInventoryItem,
): CatalogItem | undefined {
  if (item.catalog_id) {
    const byId = findItem(system, item.catalog_id);
    if (byId) return byId;
  }
  // IDs viejos o de seed: resolver por nombre del inventario.
  if (item.name) {
    const key = matchKey(item.name);
    return catalogItems(system).find((c) => matchKey(c.name) === key);
  }
  return undefined;
}

/** Línea de combate de un arma (ataque / daño / alcance). */
export function weaponCombatLine(
  system: GameSystemId | string | null | undefined,
  hero: {
    level: number;
    class: string | null;
    attr_str: number;
    attr_dex: number;
  },
  item: HeroInventoryItem,
): WeaponCombatLine {
  const sys = resolveGameSystem(system);
  const cls = findHeroClass(sys, hero.class);
  const catalog = resolveCatalog(sys, item);
  const stats = (item.stats ?? {}) as { damage?: string; rangeM?: number };
  const tags = catalog?.tags ?? [];
  const isRanged =
    catalog?.category === "distancia" ||
    tags.includes("distancia") ||
    tags.includes("proyectil") ||
    tags.includes("thrown");

  const bab = classAttackBonus(cls, hero.level);
  const attrMod = attrModFor(sys, isRanged ? hero.attr_dex : hero.attr_str);
  const attack = fmtBonus(bab + attrMod);

  const damage =
    stats.damage ||
    catalog?.damage ||
    catalog?.damageTwoHands ||
    (item.notes && /\d*d\d/.test(item.notes) ? item.notes : "") ||
    "—";

  let range = "CaC";
  if (isRanged) {
    const m = stats.rangeM ?? catalog?.rangeM;
    range = m != null ? `${m} m` : "Dist.";
  }

  return { name: item.name, attack, damage, range, isRanged };
}

/** Movimiento base (m) desde especie o valor por defecto. */
export function movementForHero(
  system: GameSystemId | string | null | undefined,
  ancestry: string | null,
  sheetMovement?: string | number | null,
): string {
  if (sheetMovement != null && String(sheetMovement).trim()) return String(sheetMovement);
  const sys = resolveGameSystem(system);
  const sp = ancestry
    ? getSpecies(sys).find((s) => s.id === ancestry || matchKey(s.name) === matchKey(ancestry))
    : undefined;
  if (sp?.movement != null) return String(sp.movement);
  return sys === "cronicas" ? "9" : "12";
}

/** Iniciativa: mod DES (o valor guardado en sheet). */
export function initiativeForHero(
  system: GameSystemId | string | null | undefined,
  attrDex: number,
  sheetIni?: string | number | null,
): string {
  if (sheetIni != null && String(sheetIni).trim()) return String(sheetIni);
  return fmtBonus(attrModFor(resolveGameSystem(system), attrDex));
}

/** Resuelve clase de reglas por nombre/id de héroe. */
export function findHeroClass(
  system: GameSystemId | string | null | undefined,
  className: string | null,
): ClassDef | undefined {
  if (!className) return undefined;
  return getClasses(resolveGameSystem(system)).find(
    (c) => c.id === className || matchKey(c.name) === matchKey(className),
  );
}

/**
 * CA derivada del equipo importado. Si no hay armadura/escudo con dato, null
 * (la hoja sigue mostrando `hero.ac`).
 */
export function armorClassForHero(
  system: GameSystemId | string | null | undefined,
  hero: { attr_dex: number; ac?: number | null },
  inventory: HeroInventoryItem[],
  loseDexAc = false,
): number | null {
  const sys = resolveGameSystem(system);
  const equipped = inventory.filter((i) => i.equipped);
  const pieces = equipped
    .map((it) => resolveCatalog(sys, it))
    .filter((c): c is CatalogItem => !!c && (c.kind === "armor" || c.kind === "shield"));
  if (!pieces.length) return null;

  const armor = pieces.find((c) => c.kind === "armor");
  const shield = pieces.find((c) => c.kind === "shield");
  const dex = attrModFor(sys, hero.attr_dex);

  if (sys === "aventuras") {
    const base = armor?.acAme;
    if (base == null && shield?.acAme == null && shield?.acBonus == null) return null;
    let ac = base ?? 9;
    if (shield) ac -= shield.acBonus != null ? shield.acBonus : 1;
    return ac;
  }

  const bonus = (armor?.acBonus ?? 0) + (shield?.acBonus ?? 0);
  const cap = armor?.maxDex;
  const dexUse = cap != null && cap < 99 ? Math.min(dex, cap) : dex;
  // Sobrecarga: se pierde el bono de DES, no el penalizador.
  return 10 + bonus + (loseDexAc ? Math.min(0, dexUse) : dexUse);
}
