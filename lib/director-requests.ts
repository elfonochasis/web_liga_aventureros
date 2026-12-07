import type { DirectorRequest, Profile } from "@/lib/types";
import type { SupabaseClient } from "@supabase/supabase-js";

export type PendingDirectorRequest = DirectorRequest & { display_name: string };

/**
 * Carga solicitudes de Director pendientes con nombre de perfil
 * (join manual: evita fallos silenciosos del embed PostgREST).
 */
export async function loadPendingDirectorRequests(supabase: SupabaseClient): Promise<{
  requests: PendingDirectorRequest[];
  error: string | null;
}> {
  const { data: rows, error } = await supabase
    .from("director_requests")
    .select("id, user_id, motivation, status, created_at, decided_at, decided_by, decision_note")
    .eq("status", "pendiente")
    .order("created_at", { ascending: true });

  if (error) {
    const msg = /relation|does not exist|schema cache/i.test(error.message)
      ? "No se pueden leer las solicitudes de Director. ¿Está aplicada la migración director_requests?"
      : error.message;
    return { requests: [], error: msg };
  }

  const list = (rows ?? []) as DirectorRequest[];
  if (!list.length) return { requests: [], error: null };

  const ids = [...new Set(list.map((r) => r.user_id))];
  const { data: profiles } = await supabase.from("profiles").select("id, display_name").in("id", ids);
  const byId = new Map(((profiles ?? []) as Pick<Profile, "id" | "display_name">[]).map((p) => [p.id, p.display_name]));

  return {
    requests: list.map((r) => ({
      ...r,
      display_name: byId.get(r.user_id) ?? "Aventurero",
    })),
    error: null,
  };
}
