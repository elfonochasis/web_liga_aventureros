import type { MetadataRoute } from "next";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import { siteUrl } from "@/lib/site";

type Row = Record<string, string | null>;

/** Slugs públicos para el sitemap (caché compartida; se invalida al publicar cambios). */
const getSitemapData = cachedPublic("sitemap", async () => {
  const supabase = publicClient();
  const [{ data: leagues }, { data: chronicles }, { data: groups }, { data: reports }, { data: heroes }] =
    await Promise.all([
        supabase.from("leagues").select("slug, created_at").neq("status", "borrador"),
        supabase.from("chronicles").select("slug, published_at, created_at").eq("published", true),
        supabase.from("groups").select("slug, created_at"),
        supabase
          .from("mission_reports")
          .select("slug, validated_at, created_at")
          .eq("status", "validado")
          .order("validated_at", { ascending: false })
          .limit(200),
        supabase.from("heroes").select("slug, created_at").limit(500),
    ]);
  return {
    leagues: (leagues ?? []) as Row[],
    chronicles: (chronicles ?? []) as Row[],
    groups: (groups ?? []) as Row[],
    reports: (reports ?? []) as Row[],
    heroes: (heroes ?? []) as Row[],
  };
});

/** Sitemap de superficies públicas (listados + fichas indexables). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();

  const staticPaths: MetadataRoute.Sitemap = [
    "",
    "/ligas",
    "/fama",
    "/cronicas",
    "/mesas",
    "/gestas",
    "/tutorial",
    "/creditos",
  ].map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/ligas" ? "daily" : "weekly",
    priority: path === "" ? 1 : path === "/ligas" ? 0.9 : 0.7,
  }));

  try {
    const { leagues, chronicles, groups, reports, heroes } = await getSitemapData();

    const leagueEntries: MetadataRoute.Sitemap = (leagues ?? []).map((l) => ({
      url: `${base}/ligas/${l.slug}`,
      lastModified: l.created_at ? new Date(l.created_at) : now,
      changeFrequency: "daily",
      priority: 0.85,
    }));

    const chronicleEntries: MetadataRoute.Sitemap = (chronicles ?? []).map((c) => ({
      url: `${base}/cronicas/${c.slug}`,
      lastModified: new Date(c.published_at ?? c.created_at ?? now),
      changeFrequency: "monthly",
      priority: 0.75,
    }));

    const groupEntries: MetadataRoute.Sitemap = (groups ?? []).map((g) => ({
      url: `${base}/grupos/${g.slug}`,
      lastModified: g.created_at ? new Date(g.created_at) : now,
      changeFrequency: "weekly",
      priority: 0.55,
    }));

    const gestaEntries: MetadataRoute.Sitemap = (reports ?? []).map((r) => ({
      url: `${base}/gestas/${r.slug}`,
      lastModified: new Date(r.validated_at ?? r.created_at ?? now),
      changeFrequency: "monthly",
      priority: 0.5,
    }));

    const heroEntries: MetadataRoute.Sitemap = (heroes ?? []).map((h) => ({
      url: `${base}/heroes/${h.slug}`,
      lastModified: h.created_at ? new Date(h.created_at) : now,
      changeFrequency: "weekly",
      priority: 0.6,
    }));

    return [...staticPaths, ...leagueEntries, ...chronicleEntries, ...groupEntries, ...heroEntries, ...gestaEntries];
  } catch {
    // Sin Supabase (build local incompleto): devolver solo estáticas.
    return staticPaths;
  }
}
