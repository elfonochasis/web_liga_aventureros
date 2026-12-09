/**
 * Web Push: guardar suscripciones y enviar al notificar (si hay VAPID).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

type WebPushModule = {
  setVapidDetails: (subject: string, publicKey: string, privateKey: string) => void;
  sendNotification: (
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
    payload: string,
  ) => Promise<unknown>;
};

function vapidConfigured() {
  return !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);
}

export function getVapidPublicKey(): string | null {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || null;
}

async function loadWebPush(): Promise<WebPushModule | null> {
  if (!vapidConfigured()) return null;
  // web-push es CJS; import dinámico evita el fallo de export default en Turbopack.
  const mod = (await import("web-push")) as unknown as WebPushModule & { default?: WebPushModule };
  const webpush = (mod.default ?? mod) as WebPushModule;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  return webpush;
}

/** Envía push a todas las suscripciones del usuario (best-effort). */
export async function sendWebPushToUser(
  supabase: SupabaseClient,
  userId: string,
  payload: { title: string; body?: string | null; url?: string | null },
) {
  const webpush = await loadWebPush();
  if (!webpush) return;
  const { data } = await supabase.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", userId);
  if (!data?.length) return;
  const body = JSON.stringify({
    title: payload.title,
    body: payload.body || "",
    url: payload.url || "/cuenta/notificaciones",
  });
  await Promise.all(
    data.map(async (row) => {
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          body,
        );
      } catch (e: unknown) {
        const status = (e as { statusCode?: number })?.statusCode;
        if (status === 404 || status === 410) {
          await supabase.from("push_subscriptions").delete().eq("id", row.id);
        }
      }
    }),
  );
}
