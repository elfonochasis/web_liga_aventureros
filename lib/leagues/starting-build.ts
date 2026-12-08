/**
 * Construcción de ficha al nivel de entrada de una liga (PG, XP, rasgos).
 */
import {
  attrModFor,
  parseDiceExpr,
  xpForLevel,
  type ClassDef,
  type GameSystemId,
} from "@/lib/rules";

export type StartingBuildResult = {
  level: number;
  xp: number;
  hp: number;
  hp_max: number;
  features: string[];
  hpRolls: { level: number; roll: number; conMod: number; gained: number }[];
};

/**
 * Genera PG y rasgos para crear un héroe en `targetLevel`.
 * Nv 1: máximo del dado de golpe + CON (convención forja).
 * Nv 2…N: 1dDG + CON (mín. 1) por nivel.
 */
export function buildStartingHeroStats(
  system: GameSystemId,
  cls: ClassDef,
  con: number,
  targetLevel: number,
): StartingBuildResult {
  const level = Math.max(1, targetLevel);
  const conMod = attrModFor(system, con);
  const features = [...(cls.features ?? [])];
  const hpRolls: StartingBuildResult["hpRolls"] = [];

  const first = Math.max(1, cls.hitDie + conMod);
  hpRolls.push({ level: 1, roll: cls.hitDie, conMod, gained: first });
  let hpMax = first;

  for (let lv = 2; lv <= level; lv++) {
    const roll = parseDiceExpr(`1d${cls.hitDie}`);
    const gained = Math.max(1, roll + conMod);
    hpMax += gained;
    hpRolls.push({ level: lv, roll, conMod, gained });
    const prog = cls.progression?.find((p) => p.level === lv);
    if (prog?.features?.length) {
      for (const f of prog.features) {
        if (!features.includes(f)) features.push(f);
      }
    }
  }

  return {
    level,
    xp: xpForLevel(cls, level),
    hp: hpMax,
    hp_max: hpMax,
    features,
    hpRolls,
  };
}
