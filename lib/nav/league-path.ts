/**
 * Detecta si la ruta está «dentro» de una liga (hub o tienda).
 * /ligas (listado) es recibidor; /ligas/[slug]… es hub.
 */
export function parseLeagueSlugFromPath(pathname: string): string | null {
  const m = pathname.match(/^\/ligas\/([^/]+)(?:\/|$)/);
  if (!m) return null;
  const slug = m[1];
  if (!slug || slug === "nuevo") return null;
  return decodeURIComponent(slug);
}

export function isLeagueHubPath(pathname: string): boolean {
  return !!parseLeagueSlugFromPath(pathname);
}
