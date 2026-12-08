/**
 * Otorga karma vía RPC idempotente award_karma.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const KARMA = {
  mission_feedback: 5,
  league_feedback: 10,
  mission_played: 3,
  league_join: 15,
} as const;

export async function awardKarma(
  supabase: SupabaseClient,
  userId: string,
  delta: number,
  reason: string,
  refType?: string | null,
  refId?: string | null,
) {
  const { error } = await supabase.rpc("award_karma", {
    p_user: userId,
    p_delta: delta,
    p_reason: reason,
    p_ref_type: refType ?? null,
    p_ref_id: refId ?? null,
  });
  if (error) {
    // No tumbar el flujo principal si falta la migración.
    console.warn("award_karma", error.message);
  }
}
