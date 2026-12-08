/**
 * Progresión de experiencia y helpers de subida de nivel.
 * Las tablas viven en ClassDef.xpTable / progression (BD); aquí hay defaults de seed.
 */
import type { ClassDef } from "./types";

/** Tabla B/X típica (guerrero); se usa como fallback de seed si la clase no trae xpTable. */
export const DEFAULT_XP_TABLE: number[] = [
  0, 2_000, 4_000, 8_000, 16_000, 32_000, 64_000, 120_000, 240_000, 360_000, 480_000, 600_000, 720_000, 840_000,
  960_000, 1_080_000, 1_200_000, 1_320_000, 1_440_000, 1_560_000,
];

/** Magos / ladrones (más lenta al principio). */
export const MAGIC_XP_TABLE: number[] = [
  0, 2_500, 5_000, 10_000, 20_000, 40_000, 80_000, 150_000, 300_000, 450_000, 600_000, 750_000, 900_000, 1_050_000,
  1_200_000, 1_350_000, 1_500_000, 1_650_000, 1_800_000, 1_950_000,
];

/** Clérigo / similar. */
export const CLERIC_XP_TABLE: number[] = [
  0, 1_500, 3_000, 6_000, 12_000, 25_000, 50_000, 100_000, 200_000, 300_000, 400_000, 500_000, 600_000, 700_000,
  800_000, 900_000, 1_000_000, 1_100_000, 1_200_000, 1_300_000,
];

/** Elige tabla por hitDie / spellLists para el seed. */
export function defaultXpTableFor(cls: ClassDef): number[] {
  if (cls.xpTable?.length) return cls.xpTable;
  if (cls.spellLists?.includes("mago") || cls.spellLists?.includes("ilusionista") || cls.hitDie <= 4) {
    return MAGIC_XP_TABLE;
  }
  if (cls.spellLists?.includes("clerigo") || cls.spellLists?.includes("druida")) {
    return CLERIC_XP_TABLE;
  }
  return DEFAULT_XP_TABLE;
}

/** PX acumulados necesarios para alcanzar `level` (1-indexado). */
export function xpForLevel(cls: ClassDef, level: number): number {
  const table = cls.xpTable?.length ? cls.xpTable : defaultXpTableFor(cls);
  if (level <= 1) return 0;
  const idx = Math.min(level - 1, table.length - 1);
  return table[idx] ?? table[table.length - 1] ?? 0;
}

/** Siguiente umbral de PX (o null si está al máximo). */
export function xpToNextLevel(cls: ClassDef, currentLevel: number): number | null {
  const max = cls.maxLevel ?? 20;
  if (currentLevel >= max) return null;
  return xpForLevel(cls, currentLevel + 1);
}

/** True si el héroe puede intentar subir de nivel. */
export function canLevelUp(cls: ClassDef, level: number, xp: number, leagueMax?: number | null): boolean {
  const cap = Math.min(cls.maxLevel ?? 99, leagueMax ?? 99);
  if (level >= cap) return false;
  const need = xpToNextLevel(cls, level);
  return need != null && xp >= need;
}
