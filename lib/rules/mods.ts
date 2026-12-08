/**
 * Modificadores de característica y utilidades de dados (Marca del Este).
 * Las tablas son datos puros; `attrMod` se mantiene como API histórica (tabla clásica).
 */
import type { AttrBlock, AttrKey, AttrModRow, AttrMods, GameSystemId } from "./types";

/** Tabla clásica OSR (AME): 3 → -3, 4-5 → -2, 6-8 → -1, 9-12 → 0, 13-15 → +1, 16-17 → +2, 18 → +3. */
export const CLASSIC_MOD_TABLE: readonly AttrModRow[] = [
  { min: 3, max: 3, mod: -3 },
  { min: 4, max: 5, mod: -2 },
  { min: 6, max: 8, mod: -1 },
  { min: 9, max: 12, mod: 0 },
  { min: 13, max: 15, mod: 1 },
  { min: 16, max: 17, mod: 2 },
  { min: 18, max: 18, mod: 3 },
];

/** Tabla de Crónicas: 1 → -4, 2-3 → -3, 4-5 → -2, 6-8 → -1, 9-12 → 0, 13-15 → +1, 16-17 → +2, 18-19 → +3. */
export const CRONICAS_MOD_TABLE: readonly AttrModRow[] = [
  { min: 1, max: 1, mod: -4 },
  { min: 2, max: 3, mod: -3 },
  { min: 4, max: 5, mod: -2 },
  { min: 6, max: 8, mod: -1 },
  { min: 9, max: 12, mod: 0 },
  { min: 13, max: 15, mod: 1 },
  { min: 16, max: 17, mod: 2 },
  { min: 18, max: 19, mod: 3 },
];

/** Busca la fila de la tabla; fuera de rango se extrapola (-1 por 2 puntos por debajo, +1 por 2 por encima). */
export function modFromTable(table: readonly AttrModRow[], score: number): number {
  const first = table[0];
  const last = table[table.length - 1];
  if (score < first.min) return first.mod - Math.ceil((first.min - score) / 2);
  if (score > last.max) return last.mod + Math.ceil((score - last.max) / 2);
  return table.find((r) => score >= r.min && score <= r.max)?.mod ?? 0;
}

/** Modificador de Crónicas de la Marca del Este. */
export function cronicasAttrMod(score: number): number {
  return modFromTable(CRONICAS_MOD_TABLE, score);
}

/** Modificador según el sistema de juego. */
export function attrModFor(system: GameSystemId, score: number): number {
  return system === "cronicas" ? cronicasAttrMod(score) : attrMod(score);
}

/** Resuelve los seis modificadores de un bloque de características. */
export function attrModsFor(system: GameSystemId, attrs: AttrBlock): AttrMods {
  const keys: AttrKey[] = ["str", "dex", "con", "int", "wis", "cha"];
  return Object.fromEntries(keys.map((k) => [k, attrModFor(system, attrs[k])])) as AttrMods;
}
/** Modificadores clásicos OSR / Marca del Este (tabla 3–18). */
export function attrMod(score: number): number {
  if (score <= 3) return -3;
  if (score <= 5) return -2;
  if (score <= 8) return -1;
  if (score <= 12) return 0;
  if (score <= 15) return 1;
  if (score <= 17) return 2;
  return 3 + Math.floor((score - 18) / 2);
}

/** Tirada NdS descartando los menores `drop`. */
export function rollDice(n: number, sides: number, dropLowest = 0): number {
  const rolls: number[] = [];
  for (let i = 0; i < n; i++) rolls.push(1 + Math.floor(Math.random() * sides));
  rolls.sort((a, b) => a - b);
  return rolls.slice(dropLowest).reduce((s, v) => s + v, 0);
}

/** 3d6 en orden; reroll si ≤5 (regla AME). */
export function roll3d6RerollLow(): number {
  let v = rollDice(3, 6);
  if (v <= 5) v = rollDice(3, 6);
  return v;
}

/** 4d6 descartando el menor. */
export function roll4d6DropLowest(): number {
  return rollDice(4, 6, 1);
}

export function parseDiceExpr(expr: string): number {
  // "3d8x10" | "2d4 x 10" | "1d10*10"
  const m = expr.replace(/\s+/g, "").toLowerCase().match(/^(\d+)d(\d+)(?:[x*](\d+))?$/);
  if (!m) return 0;
  const n = Number(m[1]);
  const sides = Number(m[2]);
  const mult = m[3] ? Number(m[3]) : 1;
  return rollDice(n, sides) * mult;
}

/** CA AME descendente a partir de base 9 + bonus DES (mod negativo en tabla DES = mejor CA). */
export function ameAcFromArmor(baseAc: number, dexMod: number): number {
  // En AME el mod de DES a CA es el de la tabla (3→+3 CA peor … 18→-3 CA mejor).
  // Usamos -dexMod si dexMod es el bonus de ataque a distancia (+1 en 13-15).
  return baseAc - dexMod;
}

/** Bonus de CA estilo Crónicas (suma). */
export function cronicasAcBonus(armorBonus: number, shieldBonus: number, dexMod: number): number {
  return armorBonus + shieldBonus + Math.max(0, dexMod);
}

/** Límite de carga Crónicas: FUE +3 si FUE primaria (+3 si CON también primaria). */
export function cronicasLoadLimit(str: number, strPrimary: boolean, conPrimary: boolean): number {
  let lc = str;
  if (strPrimary) lc += 3;
  if (strPrimary && conPrimary) lc += 3;
  return lc;
}
