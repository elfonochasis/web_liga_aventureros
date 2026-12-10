/**
 * Resuelve rasgos de clase y especie para ficha, PDF y Foundry.
 * Preferencia: sheet del héroe; si vacío, catálogo (features / progression acumulada + traits).
 */
import {
  findHeroClass,
  getBundle,
  getSpecies,
  resolveGameSystem,
  type ClassDef,
  type FeatureDef,
  type GameSystemId,
} from "@/lib/rules";
import { parseFeatureLine } from "@/lib/rules/feature-text";
import type { Hero } from "@/lib/types";

/** Modelo de tarjeta de rasgo/habilidad (estilo hoja Foundry). */
export type FeatureCardModel = {
  id: string;
  title: string;
  description: string;
  source: FeatureDef["source"];
  level?: number;
};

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

function fold(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Convierte textos de rasgos en tarjetas con descripción (match a rule_features si existe). */
export function toFeatureCards(
  texts: string[],
  source: FeatureDef["source"],
  catalog: FeatureDef[] = [],
): FeatureCardModel[] {
  return texts.map((raw, i) => {
    const parsed = parseFeatureLine(raw);
    const keyName = fold(parsed.name);
    const keyDesc = fold(parsed.description);
    const hit =
      catalog.find((f) => fold(f.name) === keyName || fold(f.description ?? "") === keyDesc) ??
      catalog.find((f) => keyDesc.includes(fold(f.name)) && fold(f.name).length > 8);
    if (hit) {
      return {
        id: hit.id || `${source}-${i}`,
        title: hit.name,
        description: (hit.description ?? hit.name).trim() || hit.name,
        source: hit.source ?? source,
        level: hit.level,
      };
    }
    return {
      id: `${source}-${i}-${keyName.slice(0, 24)}`,
      title: parsed.name,
      description: parsed.description,
      source,
    };
  });
}

/** Catálogo de rasgos del sistema (BD vía bundle o sintetizado desde clases/especies). */
export function featureCatalogFor(system: GameSystemId | string): FeatureDef[] {
  const bundle = getBundle(system);
  if (bundle.features?.length) return bundle.features;
  const out: FeatureDef[] = [];
  for (const c of bundle.classes) {
    (c.features ?? []).forEach((text, i) => {
      const p = parseFeatureLine(text);
      out.push({
        id: `${c.id}-feat-${i + 1}`,
        name: p.name,
        description: p.description,
        source: "class",
      });
    });
    for (const row of c.progression ?? []) {
      (row.features ?? []).forEach((text, i) => {
        const p = parseFeatureLine(text);
        out.push({
          id: `${c.id}-lv${row.level}-feat-${i + 1}`,
          name: p.name,
          description: p.description,
          source: "class",
          level: row.level,
        });
      });
    }
  }
  for (const s of bundle.species) {
    [...(s.traits ?? []), ...(s.skillNotes ?? [])].forEach((text, i) => {
      const p = parseFeatureLine(text);
      out.push({
        id: `${s.id}-trait-${i + 1}`,
        name: p.name,
        description: p.description,
        source: "species",
      });
    });
  }
  return out;
}

/** Tarjetas de rasgos del héroe listas para UI. */
export function resolveHeroFeatureCards(
  hero: Pick<Hero, "game_system" | "class" | "ancestry" | "level" | "sheet">,
  catalog?: FeatureDef[],
): { classCards: FeatureCardModel[]; speciesCards: FeatureCardModel[]; system: GameSystemId } {
  const resolved = resolveHeroAbilities(hero);
  const cat = catalog ?? featureCatalogFor(resolved.system);
  return {
    system: resolved.system,
    classCards: toFeatureCards(resolved.classFeatures, "class", cat),
    speciesCards: toFeatureCards(resolved.speciesAll, "species", cat),
  };
}
