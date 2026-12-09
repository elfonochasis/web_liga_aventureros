/**
 * Bloqueo de edición de héroes validados (jugador).
 * DJ/admin y RPCs con privilegio siguen pudiendo cambiar la ficha.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const HERO_LOCKED_MSG =
  "Este héroe está validado. Solicita cambios a tu Director o espera a que se selle el informe de la misión.";

/** True si el héroe no puede editarse por el jugador. */
export function isHeroLocked(hero: { validated?: boolean | null; status?: string | null }): boolean {
  return !!hero.validated && hero.status !== "caido";
}

/**
 * Carga el héroe y falla con mensaje si está validado (bloqueo jugador).
 * Devuelve la fila mínima para reutilizar en actions.
 */
export async function assertHeroEditableByOwner(
  supabase: SupabaseClient,
  heroId: string,
  ownerId: string,
): Promise<{ id: string; validated: boolean; group_id: string | null; name: string; status: string }> {
  const { data } = await supabase
    .from("heroes")
    .select("id, validated, group_id, name, status, owner_id")
    .eq("id", heroId)
    .eq("owner_id", ownerId)
    .maybeSingle();
  if (!data) throw new Error("Héroe no encontrado.");
  if (isHeroLocked(data)) throw new Error(HERO_LOCKED_MSG);
  return data as { id: string; validated: boolean; group_id: string | null; name: string; status: string };
}
