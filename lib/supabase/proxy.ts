import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safePath } from "@/lib/format";
import type { Role } from "@/lib/types";

/** Prefijos privados y roles que pueden entrar (admin siempre pasa). */
const ZONE_ROLES: { prefix: RegExp; roles: Role[] }[] = [
  { prefix: /^\/admin(\/|$)/, roles: ["admin"] },
  { prefix: /^\/director(\/|$)/, roles: ["director"] },
  { prefix: /^\/jugador(\/|$)/, roles: ["jugador", "director", "admin"] },
];

function homeForRole(role: Role | null): string {
  if (role === "admin") return "/admin";
  if (role === "director") return "/director";
  if (role === "jugador") return "/jugador";
  return "/";
}

/** Refresca la sesión de Supabase y protege las zonas privadas por rol. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const zone = ZONE_ROLES.find((z) => z.prefix.test(path));

  if (zone && !data?.claims) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = `?next=${encodeURIComponent(safePath(path, "/"))}`;
    return NextResponse.redirect(login);
  }

  if (zone && data?.claims) {
    const uid = typeof data.claims.sub === "string" ? data.claims.sub : null;
    let role: Role | null = null;
    if (uid) {
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", uid).maybeSingle();
      role = (profile?.role as Role | undefined) ?? null;
    }
    const allowed = role === "admin" || (role !== null && zone.roles.includes(role));
    if (!allowed) {
      const dest = request.nextUrl.clone();
      dest.pathname = homeForRole(role);
      dest.search = `?err=${encodeURIComponent("Tu rango no permite cruzar esa puerta.")}`;
      return NextResponse.redirect(dest);
    }
  }

  return response;
}
