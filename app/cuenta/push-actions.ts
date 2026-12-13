"use server";

import { revalidatePath } from "@/lib/revalidate";
import { requireRole } from "@/lib/auth";

/** Guarda o actualiza la suscripción Web Push del usuario. */
export async function savePushSubscription(fd: FormData) {
  const { supabase, user } = await requireRole("any", "/cuenta");
  const endpoint = String(fd.get("endpoint") ?? "");
  const p256dh = String(fd.get("p256dh") ?? "");
  const auth = String(fd.get("auth") ?? "");
  if (!endpoint || !p256dh || !auth) return { ok: false as const, err: "Suscripción incompleta." };
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint,
      p256dh,
      auth,
      user_agent: String(fd.get("ua") ?? "").slice(0, 300) || null,
    },
    { onConflict: "user_id,endpoint" },
  );
  if (error) return { ok: false as const, err: error.message };
  revalidatePath("/cuenta");
  return { ok: true as const };
}

/** Elimina suscripciones del usuario (este endpoint o todas). */
export async function clearPushSubscription(fd: FormData) {
  const { supabase, user } = await requireRole("any", "/cuenta");
  const endpoint = String(fd.get("endpoint") ?? "");
  let q = supabase.from("push_subscriptions").delete().eq("user_id", user.id);
  if (endpoint) q = q.eq("endpoint", endpoint);
  await q;
  revalidatePath("/cuenta");
  return { ok: true as const };
}
