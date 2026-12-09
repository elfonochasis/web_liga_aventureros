/**
 * Edición de héroes por el dueño: siempre permitida (salvo caídos).
 * Al mutar la ficha, validated pasa a false (trigger + helpers).
 * DJ/admin y RPCs con privilegio siguen validando y aplicando recompensas.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const HERO_FALLEN_MSG = "Los héroes caídos solo admiten epitafio y memoria.";

/** @deprecated Preferir canOwnerEditHero / assertHeroEditableByOwner. */
export const HERO_LOCKED_MSG = HERO_FALLEN_MSG;

/** True si el jugador no debe mutar mecánica (caído). */
export function isHeroLocked(hero: { validated?: boolean | null; status?: string | null }): boolean {
  return hero.status === "caido";
}

/** El dueño puede editar ficha/equipo/nivel mientras no esté caído. */
export function canOwnerEditHero(hero: { status?: string | null }): boolean {
  return hero.status !== "caido";
}

/**
 * Carga el héroe del dueño y falla si está caído.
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
  if (!canOwnerEditHero(data)) throw new Error(HERO_FALLEN_MSG);
  return data as { id: string; validated: boolean; group_id: string | null; name: string; status: string };
}

/** Marca la hoja como pendiente de validación tras mutaciones de equipo/nivel/tienda. */
export async function invalidateHeroValidation(supabase: SupabaseClient, heroId: string): Promise<void> {
  await supabase.from("heroes").update({ validated: false }).eq("id", heroId).eq("validated", true);
}
