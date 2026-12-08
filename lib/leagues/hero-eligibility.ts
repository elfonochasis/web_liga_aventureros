/**
 * Elegibilidad de un héroe respecto a las reglas de forja de una liga.
 */
import { resolveGameSystem } from "@/lib/rules";
import type { Hero, League } from "@/lib/types";

export type EligibilityFail = { ok: false; reason: string };
export type EligibilityOk = { ok: true };
export type Eligibility = EligibilityFail | EligibilityOk;

function fold(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function classMatches(allowed: string[] | null, heroClass: string | null): boolean {
  if (!allowed?.length) return true;
  if (!heroClass) return false;
  const f = fold(heroClass);
  return allowed.some((id) => fold(id) === f || fold(id).endsWith("-" + f) || f.includes(fold(id)));
}

function speciesMatches(allowed: string[] | null, ancestry: string | null, system: string): boolean {
  if (resolveGameSystem(system) !== "cronicas") return true;
  if (!allowed?.length) return true;
  if (!ancestry) return false;
  const f = fold(ancestry);
  return allowed.some((id) => fold(id) === f || f.includes(fold(id)));
}

/** ¿El héroe fue forjado para esta liga? */
export function isOriginLeague(hero: Pick<Hero, "sheet">, leagueId: string): boolean {
  const sheet = (hero.sheet ?? {}) as { origin_league_id?: string };
  return sheet.origin_league_id === leagueId;
}

/**
 * Comprueba si el héroe puede participar / ser validado en la liga.
 * `hasOtherLeagueHistory`: gestas validadas en otra liga o sin origin_league_id.
 */
export function checkHeroLeagueEligibility(
  hero: Pick<Hero, "class" | "ancestry" | "alignment" | "level" | "game_system" | "sheet" | "status">,
  league: Pick<
    League,
    | "id"
    | "game_system"
    | "starting_level"
    | "max_level"
    | "allowed_class_ids"
    | "allowed_species_ids"
    | "allowed_alignments"
    | "allow_external_heroes"
  >,
  opts?: { hasOtherLeagueHistory?: boolean },
): Eligibility {
  if (hero.status === "caido") return { ok: false, reason: "Un caído no puede entrar en la liga." };

  if (resolveGameSystem(hero.game_system) !== resolveGameSystem(league.game_system)) {
    return { ok: false, reason: "El sistema de juego del héroe no coincide con el de la liga." };
  }

  const start = league.starting_level ?? 1;
  const max = league.max_level ?? 99;
  if (hero.level < start) {
    return { ok: false, reason: `Esta liga exige nivel mínimo ${start} (tiene ${hero.level}).` };
  }
  if (hero.level > max) {
    return { ok: false, reason: `El nivel máximo de la liga es ${max} (tiene ${hero.level}).` };
  }

  if (!classMatches(league.allowed_class_ids, hero.class)) {
    return { ok: false, reason: "La clase del héroe no está permitida en esta liga." };
  }
  if (!speciesMatches(league.allowed_species_ids, hero.ancestry, hero.game_system)) {
    return { ok: false, reason: "La especie del héroe no está permitida en esta liga." };
  }
  if (league.allowed_alignments?.length && hero.alignment) {
    const ok = league.allowed_alignments.some((a) => fold(a) === fold(hero.alignment!));
    if (!ok) return { ok: false, reason: "El alineamiento no está permitido en esta liga." };
  } else if (league.allowed_alignments?.length && !hero.alignment) {
    return { ok: false, reason: "La liga exige un alineamiento permitido." };
  }

  const origin = isOriginLeague(hero, league.id);
  const external = !origin || !!opts?.hasOtherLeagueHistory;
  if (external && !league.allow_external_heroes) {
    return {
      ok: false,
      reason: "Esta liga no admite héroes forjados fuera de ella ni con historial en otras ligas.",
    };
  }

  return { ok: true };
}

/** El héroe es elegible si cumple en al menos una de las ligas. */
export function eligibleInAnyLeague(
  hero: Parameters<typeof checkHeroLeagueEligibility>[0],
  leagues: Parameters<typeof checkHeroLeagueEligibility>[1][],
  historyByLeague?: Map<string, boolean>,
): Eligibility {
  if (!leagues.length) return { ok: true };
  const fails: string[] = [];
  for (const L of leagues) {
    const r = checkHeroLeagueEligibility(hero, L, {
      hasOtherLeagueHistory: historyByLeague?.get(L.id),
    });
    if (r.ok) return r;
    fails.push(r.reason);
  }
  return { ok: false, reason: fails[0] ?? "No cumple las reglas de ninguna liga de la compañía." };
}
