import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safePath } from "@/lib/format";
import { VIEWER_EMAIL_HEADER, VIEWER_KEY, VIEWER_KEY_HEADER, VIEWER_UID_HEADER } from "@/lib/viewer-headers";

/** Prefijos privados: sin sesión se redirige a /login. El rol lo exige cada layout (requireRole). */
const PRIVATE_ZONES = [/^\/admin(\/|$)/, /^\/director(\/|$)/, /^\/jugador(\/|$)/, /^\/cuenta(\/|$)/];

/**
 * Refresca la sesión de Supabase y verifica sus claims UNA vez por petición.
 *
 * Rendimiento: el identificador del usuario verificado viaja a la app en una
 * cabecera interna (VIEWER_UID_HEADER), de modo que getViewer() no vuelve a
 * llamar a Supabase Auth. La cabecera que pudiera enviar el cliente se borra
 * siempre antes de fijar la nuestra, así que no se puede falsificar.
 * Los permisos sobre datos siguen en Postgres (RLS con el JWT real de la cookie).
 */
export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const pendingCookies: { name: string; value: string; options?: Parameters<NextResponse["cookies"]["set"]>[2] }[] = [];
  let pendingHeaders: Record<string, string> = {};
  let claims: Record<string, unknown> | null = null;

  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          pendingCookies.push(...cookiesToSet);
          pendingHeaders = { ...pendingHeaders, ...(headers ?? {}) };
        },
      },
    });
    // Sin cookie de sesión no hay llamada de red. Con claves JWT asimétricas
    // (Supabase → JWT Keys) la verificación es local; con el secreto HS256 legado
    // supone una ida a Supabase Auth, pero solo esta.
    const { data } = await supabase.auth.getClaims();
    claims = (data?.claims as Record<string, unknown> | undefined) ?? null;
  }

  const path = request.nextUrl.pathname;
  const uid = typeof claims?.sub === "string" ? claims.sub : null;

  if (!uid && PRIVATE_ZONES.some((z) => z.test(path))) {
    const login = request.nextUrl.clone();
    // Un enlace de invitación lo abre casi siempre alguien sin cuenta: mejor el registro que el login.
    login.pathname = path === "/jugador" && request.nextUrl.searchParams.has("codigo") ? "/registro" : "/login";
    login.search = `?next=${encodeURIComponent(safePath(path + request.nextUrl.search, "/"))}`;
    return NextResponse.redirect(login);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(VIEWER_UID_HEADER);
  requestHeaders.delete(VIEWER_EMAIL_HEADER);
  requestHeaders.delete(VIEWER_KEY_HEADER);
  if (uid) {
    requestHeaders.set(VIEWER_UID_HEADER, uid);
    if (VIEWER_KEY) requestHeaders.set(VIEWER_KEY_HEADER, VIEWER_KEY);
    if (typeof claims?.email === "string") requestHeaders.set(VIEWER_EMAIL_HEADER, claims.email);
  }
  // Cookies refrescadas visibles para los Server Components de esta misma petición.
  if (pendingCookies.length) requestHeaders.set("cookie", request.cookies.toString());

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  pendingCookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  Object.entries(pendingHeaders).forEach(([k, v]) => response.headers.set(k, v));
  return response;
}
