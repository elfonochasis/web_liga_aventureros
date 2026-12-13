import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VIEWER_EMAIL_HEADER, VIEWER_KEY, VIEWER_KEY_HEADER, VIEWER_UID_HEADER } from "@/lib/viewer-headers";
import type { Profile, Role } from "@/lib/types";

/** Identidad mínima del visitante autenticado (lo que la app usa de verdad). */
export interface ViewerUser {
  id: string;
  email: string | null;
}

/**
 * Usuario actual y su perfil (o null si es un visitante).
 * Deduplicado por request con React.cache (layout/Hud/páginas).
 *
 * Rendimiento: el proxy ya verificó la sesión y nos pasa el id en una cabecera
 * interna, así que aquí no se repite la llamada a Supabase Auth (antes eran dos
 * idas por petición). Si la cabecera faltara, se verifican los claims aquí.
 */
export const getViewer = cache(async () => {
  const supabase = await createClient();
  const h = await headers();
  let user: ViewerUser | null = null;

  // Solo si la cabecera viene firmada con la clave de este build (la fija el proxy).
  const trustedUid = VIEWER_KEY && h.get(VIEWER_KEY_HEADER) === VIEWER_KEY ? h.get(VIEWER_UID_HEADER) : null;
  if (trustedUid) {
    user = { id: trustedUid, email: h.get(VIEWER_EMAIL_HEADER) };
  } else {
    const { data } = await supabase.auth.getClaims();
    const sub = data?.claims?.sub;
    if (typeof sub === "string") {
      const email = data?.claims?.email;
      user = { id: sub, email: typeof email === "string" ? email : null };
    }
  }

  if (!user) return { supabase, user: null, profile: null as Profile | null };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return { supabase, user, profile: (profile as Profile | null) ?? null };
});

/** Exige sesión y uno de los roles indicados. El administrador pasa siempre. */
export async function requireRole(roles: Role[] | "any", next = "/") {
  const viewer = await getViewer();
  if (!viewer.user || !viewer.profile) redirect(`/login?next=${encodeURIComponent(next)}`);
  const role = viewer.profile.role;
  if (roles !== "any" && role !== "admin" && !roles.includes(role)) {
    redirect(`/?err=${encodeURIComponent("Tu rango no permite cruzar esa puerta.")}`);
  }
  return { supabase: viewer.supabase, user: viewer.user, profile: viewer.profile };
}
