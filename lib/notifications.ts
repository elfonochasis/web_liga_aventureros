/**
 * Notificaciones internas (sin realtime): inserts vía RPC notify_user + web push opcional.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendWebPushToUser } from "@/lib/push";

export type NotifyInput = {
  userId: string;
  kind: string;
  title: string;
  body?: string | null;
  href?: string | null;
  refType?: string | null;
  refId?: string | null;
};

/** Emite una notificación a un usuario. No tumba el flujo si falla la RPC. */
export async function notifyUser(supabase: SupabaseClient, input: NotifyInput) {
  const { error } = await supabase.rpc("notify_user", {
    p_user: input.userId,
    p_kind: input.kind,
    p_title: input.title,
    p_body: input.body ?? null,
    p_href: input.href ?? null,
    p_ref_type: input.refType ?? null,
    p_ref_id: input.refId ?? null,
  });
  if (error) console.warn("notify_user", error.message);
  void sendWebPushToUser(supabase, input.userId, {
    title: input.title,
    body: input.body,
    url: input.href,
  }).catch(() => {});
}

/** Emite la misma notificación a varios usuarios. */
export async function notifyUsers(supabase: SupabaseClient, userIds: string[], rest: Omit<NotifyInput, "userId">) {
  const unique = [...new Set(userIds.filter(Boolean))];
  await Promise.all(unique.map((userId) => notifyUser(supabase, { ...rest, userId })));
}

/** IDs de todos los perfiles con rol admin. */
export async function adminUserIds(supabase: SupabaseClient): Promise<string[]> {
  const { data } = await supabase.from("profiles").select("id").eq("role", "admin");
  return (data ?? []).map((r) => r.id as string);
}
