import type { SupabaseClient } from "@supabase/supabase-js";

export type SocialTargetType = "hero" | "gesta" | "cronica" | "liga" | "activity";

/** Registra un evento en el muro de gestas. */
export async function recordActivity(
  supabase: SupabaseClient,
  event: {
    kind: string;
    entity_type: string;
    entity_id: string;
    actor_id?: string | null;
    title: string;
    summary?: string | null;
    url_path: string;
  },
) {
  const { error } = await supabase.from("activity_events").insert({
    kind: event.kind,
    entity_type: event.entity_type,
    entity_id: event.entity_id,
    actor_id: event.actor_id ?? null,
    title: event.title,
    summary: event.summary ?? null,
    url_path: event.url_path,
  });
  if (error) console.error("activity_events insert", error.message);
}
