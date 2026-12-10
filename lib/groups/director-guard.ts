/**
 * Un director no puede participar como jugador en una compañía que dirige,
 * ni ser a la vez director y jugador en la misma liga.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const DIRECTOR_PLAYER_MSG =
  "No puedes jugar en una compañía de la que eres Director. Crea o únete a otra mesa como jugador.";

export const DIRECTOR_LEAGUE_PLAYER_MSG =
  "En esta liga ya eres Director de una compañía: no puedes participar también como jugador.";

export const PLAYER_LEAGUE_DIRECTOR_MSG =
  "En esta liga ya participas como jugador: no puedes inscribir otra compañía como Director.";

export async function assertNotDirectorOfGroup(
  supabase: SupabaseClient,
  userId: string,
  groupId: string | null | undefined,
): Promise<void> {
  if (!groupId) return;
  const { data } = await supabase.from("groups").select("director_id").eq("id", groupId).maybeSingle();
  if (data?.director_id === userId) throw new Error(DIRECTOR_PLAYER_MSG);
}

/** Código de invitación vive en group_invites, no en groups. */
export async function assertNotDirectorOfInvite(
  supabase: SupabaseClient,
  userId: string,
  inviteCode: string,
): Promise<void> {
  const code = inviteCode.trim().toUpperCase();
  const { data: invite } = await supabase
    .from("group_invites")
    .select("group_id")
    .eq("code", code)
    .maybeSingle();
  if (!invite?.group_id) return;
  await assertNotDirectorOfGroup(supabase, userId, invite.group_id as string);
  await assertNotDirectorPlayerConflictForGroup(supabase, userId, invite.group_id as string);
}

/**
 * Ligas (pendiente/aprobada) donde el usuario dirige alguna compañía.
 */
export async function leagueIdsDirectedBy(
  supabase: SupabaseClient,
  userId: string,
): Promise<string[]> {
  const { data: groups } = await supabase.from("groups").select("id").eq("director_id", userId);
  const gids = (groups ?? []).map((g) => g.id as string);
  if (!gids.length) return [];
  const { data: entries } = await supabase
    .from("league_entries")
    .select("league_id")
    .in("group_id", gids)
    .neq("status", "rechazada");
  return [...new Set((entries ?? []).map((e) => e.league_id as string))];
}

/**
 * Ligas (pendiente/aprobada) donde el usuario es miembro o tiene héroe
 * en una compañía que no dirige (jugar en tu propia mesa no cuenta).
 */
export async function leagueIdsPlayedBy(
  supabase: SupabaseClient,
  userId: string,
): Promise<string[]> {
  const { data: directed } = await supabase.from("groups").select("id").eq("director_id", userId);
  const directedSet = new Set((directed ?? []).map((g) => g.id as string));

  const { data: memberships } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("player_id", userId);
  const { data: heroes } = await supabase
    .from("heroes")
    .select("group_id")
    .eq("owner_id", userId)
    .not("group_id", "is", null);
  const gids = [
    ...new Set([
      ...(memberships ?? []).map((m) => m.group_id as string),
      ...(heroes ?? []).map((h) => h.group_id as string).filter(Boolean),
    ]),
  ].filter((gid) => !directedSet.has(gid));
  if (!gids.length) return [];
  const { data: entries } = await supabase
    .from("league_entries")
    .select("league_id")
    .in("group_id", gids)
    .neq("status", "rechazada");
  return [...new Set((entries ?? []).map((e) => e.league_id as string))];
}

/** Impide unirse/asignar héroe a un grupo si el usuario dirige otra compañía en alguna liga de ese grupo. */
export async function assertNotDirectorPlayerConflictForGroup(
  supabase: SupabaseClient,
  userId: string,
  groupId: string,
): Promise<void> {
  const { data: targetGroup } = await supabase
    .from("groups")
    .select("director_id")
    .eq("id", groupId)
    .maybeSingle();
  // Entrar en tu propia compañía ya lo cubre assertNotDirectorOfGroup.
  if (targetGroup?.director_id === userId) return;

  const { data: targetEntries } = await supabase
    .from("league_entries")
    .select("league_id")
    .eq("group_id", groupId)
    .neq("status", "rechazada");
  const targetLeagues = new Set((targetEntries ?? []).map((e) => e.league_id as string));
  if (!targetLeagues.size) return;

  const directed = await leagueIdsDirectedBy(supabase, userId);
  for (const lid of directed) {
    if (targetLeagues.has(lid)) throw new Error(DIRECTOR_LEAGUE_PLAYER_MSG);
  }
}

/** Impide inscribir una compañía dirigida si el usuario ya juega en esa liga. */
export async function assertNotPlayerWhenEnrollingAsDirector(
  supabase: SupabaseClient,
  userId: string,
  leagueId: string,
): Promise<void> {
  const played = await leagueIdsPlayedBy(supabase, userId);
  if (played.includes(leagueId)) throw new Error(PLAYER_LEAGUE_DIRECTOR_MSG);
}

/** Al asignar héroe a un grupo: no director del grupo ni conflicto de liga. */
export async function assertCanPlayInGroup(
  supabase: SupabaseClient,
  userId: string,
  groupId: string | null | undefined,
): Promise<void> {
  if (!groupId) return;
  await assertNotDirectorOfGroup(supabase, userId, groupId);
  await assertNotDirectorPlayerConflictForGroup(supabase, userId, groupId);
}
