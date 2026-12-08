/**
 * Elegibilidad de héroes respecto a las ligas aprobadas de una compañía.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  checkHeroLeagueEligibility,
  eligibleInAnyLeague,
  type Eligibility,
} from "@/lib/leagues/hero-eligibility";
import type { Hero, League } from "@/lib/types";

type HeroSnap = Parameters<typeof checkHeroLeagueEligibility>[0] & { id?: string };

/** Ligas con inscripción aprobada de la compañía. */
export async function loadApprovedLeaguesForGroup(
  supabase: SupabaseClient,
  groupId: string,
): Promise<League[]> {
  const { data } = await supabase
    .from("league_entries")
    .select("leagues(*)")
    .eq("group_id", groupId)
    .eq("status", "aprobada");
  return (data ?? [])
    .map((row) => row.leagues as unknown as League | null)
    .filter((L): L is League => !!L?.id);
}

/**
 * ¿El héroe tiene gestas validadas en ligas distintas de `leagueId`?
 */
export async function heroHasOtherLeagueHistory(
  supabase: SupabaseClient,
  heroId: string,
  leagueId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("report_results")
    .select("report_id, mission_reports!inner(league_id, status)")
    .eq("hero_id", heroId)
    .eq("mission_reports.status", "validado")
    .limit(20);
  for (const row of data ?? []) {
    const mr = row.mission_reports as unknown as { league_id?: string; status?: string } | null;
    if (mr?.league_id && mr.league_id !== leagueId) return true;
  }
  return false;
}

/** Mapa leagueId → tiene historial en otra liga. */
export async function buildOtherLeagueHistoryMap(
  supabase: SupabaseClient,
  heroId: string,
  leagueIds: string[],
): Promise<Map<string, boolean>> {
  const map = new Map<string, boolean>();
  if (!leagueIds.length) return map;
  await Promise.all(
    leagueIds.map(async (id) => {
      map.set(id, await heroHasOtherLeagueHistory(supabase, heroId, id));
    }),
  );
  return map;
}

/**
 * Al asignar a compañía inscrita: debe ser elegible en al menos una liga aprobada.
 * Sin ligas → OK (compañía aún no inscrita).
 */
export async function assertHeroEligibleForGroup(
  supabase: SupabaseClient,
  hero: HeroSnap,
  groupId: string,
): Promise<Eligibility> {
  const leagues = await loadApprovedLeaguesForGroup(supabase, groupId);
  if (!leagues.length) return { ok: true };

  let history: Map<string, boolean> | undefined;
  if (hero.id) {
    history = await buildOtherLeagueHistoryMap(
      supabase,
      hero.id,
      leagues.map((L) => L.id),
    );
  }
  return eligibleInAnyLeague(hero, leagues, history);
}

/**
 * Validación de director: si hay ligas con require_validated_heroes,
 * el héroe debe ser elegible en al menos una de ellas.
 */
export async function assertHeroEligibleToValidate(
  supabase: SupabaseClient,
  hero: HeroSnap & { id: string; group_id: string | null },
): Promise<Eligibility> {
  if (!hero.group_id) return { ok: true };
  const leagues = await loadApprovedLeaguesForGroup(supabase, hero.group_id);
  const gated = leagues.filter((L) => L.require_validated_heroes !== false);
  if (!gated.length) return { ok: true };
  const history = await buildOtherLeagueHistoryMap(
    supabase,
    hero.id,
    gated.map((L) => L.id),
  );
  return eligibleInAnyLeague(hero, gated, history);
}
