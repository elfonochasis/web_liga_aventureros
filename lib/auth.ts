import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/lib/types";

/**
 * Usuario actual y su perfil (o null si es un visitante).
 * Deduplicado por request con React.cache (layout/Hud/páginas).
 */
export const getViewer = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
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
