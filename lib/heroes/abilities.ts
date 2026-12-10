/**
 * Resuelve rasgos de clase y especie para ficha, PDF y Foundry.
 * Preferencia: sheet del héroe; si vacío, catálogo (features / progression acumulada + traits).
 */
import {
  findHeroClass,
  getSpecies,
  resolveGameSystem,
  type ClassDef,
  type GameSystemId,
} from "@/lib/rules";
import type { Hero } from "@/lib/types";

export type HeroAbilitySheet = {
  class_features?: string[];
  species_traits?: string[];
  species_skill_notes?: string[];
};

export type ResolvedHeroAbilities = {
  classFeatures: string[];
  speciesTraits: string[];
  /** Traits + skill notes para listados. */
  speciesAll: string[];
  system: GameSystemId;
  classDef: ClassDef | undefined;
};

function uniqPreserve(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const t = String(raw ?? "").trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

/** Rasgos de clase hasta `level` (nv1 = features base + progression ≤ level). */
export function classFeaturesUpToLevel(cls: ClassDef | undefined, level: number): string[] {
  if (!cls) return [];
  const fromProgression =
    cls.progression
      ?.filter((row) => row.level <= level)
      .flatMap((row) => row.features ?? []) ?? [];
  if (fromProgression.length) {
    // Si hay progression, nv1 suele repetir features base; unificar.
    const base = level >= 1 ? (cls.features ?? []) : [];
    return uniqPreserve([...base, ...fromProgression]);
  }
  return uniqPreserve(cls.features ?? []);
}

/** Rasgos otorgados exactamente al alcanzar `level` (para UI de subida). */
export function classFeaturesGainedAtLevel(cls: ClassDef | undefined, level: number): string[] {
  if (!cls || level < 1) return [];
  const row = cls.progression?.find((r) => r.level === level);
  if (row?.features?.length) return uniqPreserve(row.features);
  if (level === 1) return uniqPreserve(cls.features ?? []);
  return [];
}

export function resolveHeroAbilities(
  hero: Pick<Hero, "game_system" | "class" | "ancestry" | "level" | "sheet">,
): ResolvedHeroAbilities {
  const system = resolveGameSystem(hero.game_system);
  const sheet = (hero.sheet ?? {}) as HeroAbilitySheet;
  const classDef = findHeroClass(system, hero.class);

  const sheetClass = uniqPreserve(sheet.class_features ?? []);
  const classFeatures =
    sheetClass.length > 0 ? sheetClass : classFeaturesUpToLevel(classDef, hero.level ?? 1);

  const speciesDef = getSpecies(system).find(
    (s) =>
      s.id === hero.ancestry ||
      s.name.toLowerCase() === String(hero.ancestry ?? "").toLowerCase(),
  );
  const sheetTraits = uniqPreserve(sheet.species_traits ?? []);
  const speciesTraits =
    sheetTraits.length > 0 ? sheetTraits : uniqPreserve(speciesDef?.traits ?? []);
  const skillNotes = uniqPreserve(sheet.species_skill_notes ?? speciesDef?.skillNotes ?? []);
  const speciesAll = uniqPreserve([...speciesTraits, ...skillNotes]);

  return { classFeatures, speciesTraits, speciesAll, system, classDef };
}
