/**
 * Detecta héroes con PX suficientes para subir de nivel (panel jugador).
 */
import { canLevelUp, type ClassDef, type GameSystemId, type SystemBundle } from "@/lib/rules";
import type { Hero } from "@/lib/types";

type LeagueMaxRow = { group_id: string; max_level: number | null };

function findClass(bundle: SystemBundle, klass: string | null): ClassDef | undefined {
  if (!klass) return undefined;
  return (
    bundle.classes.find((c) => c.id === klass || c.name === klass) ??
    bundle.classes.find((c) => c.name.toLowerCase() === klass.toLowerCase())
  );
}

/** Devuelve el set de hero ids que pueden intentar subida de nivel. */
export function heroesReadyToLevelUp(
  heroes: Pick<Hero, "id" | "class" | "level" | "xp" | "status" | "game_system" | "group_id">[],
  bundles: Partial<Record<GameSystemId, SystemBundle>>,
  leagueMaxByGroup: LeagueMaxRow[],
): Set<string> {
  const maxByGroup = new Map(leagueMaxByGroup.map((r) => [r.group_id, r.max_level]));
  const ready = new Set<string>();
  for (const h of heroes) {
    if (h.status !== "activo") continue;
    const bundle = bundles[h.game_system as GameSystemId];
    if (!bundle) continue;
    const cls = findClass(bundle, h.class);
    if (!cls) continue;
    const leagueMax = h.group_id ? (maxByGroup.get(h.group_id) ?? null) : null;
    if (canLevelUp(cls, h.level, h.xp, leagueMax)) ready.add(h.id);
  }
  return ready;
}
