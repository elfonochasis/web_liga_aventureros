/**
 * Packs jugables de Aventuras y Crónicas (incluye suplementos).
 * Fuera: Estelar, bestiario, macros, tablas, diarios, escenas, poderes y maestría.
 */
import type { GameSystemId } from "../types";

export type FoundryPackKind =
  | "weapon"
  | "armor"
  | "gear"
  | "magic"
  | "spell"
  | "class"
  | "species"
  | "feature";

const KIND_BY_SUFFIX: Record<string, FoundryPackKind> = {
  armas: "weapon",
  armaduras: "armor",
  equipo: "gear",
  transporte: "gear",
  "objetos-magicos": "magic",
  conjuros: "spell",
  clases: "class",
  especies: "species",
  rasgos: "feature",
};

export type PlayablePack = {
  folder: string;
  system: GameSystemId;
  kind: FoundryPackKind;
};

/** Clasifica una carpeta `src/packs/<nombre>` o null si no es jugable. */
export function classifyPackFolder(folder: string): PlayablePack | null {
  const name = folder.replace(/\\/g, "/").split("/").filter(Boolean).pop() ?? "";
  const m = /^(aventuras|cronicas)(?:-suplemento)?-(.+)$/.exec(name);
  if (!m) return null;
  const kind = KIND_BY_SUFFIX[m[2]];
  if (!kind) return null;
  return { folder: name, system: m[1] as GameSystemId, kind };
}

export const PLAYABLE_PACK_HINT =
  "armas, armaduras, equipo, transporte, objetos mágicos, conjuros, clases, especies y rasgos";
