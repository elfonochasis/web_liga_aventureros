/**
 * Un director no puede participar como jugador en una compañía que dirige.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const DIRECTOR_PLAYER_MSG =
  "No puedes jugar en una compañía de la que eres Director. Crea o únete a otra mesa como jugador.";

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
}
