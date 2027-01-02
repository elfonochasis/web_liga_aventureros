import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { Adventure, EntryStatus, GroupStats, HeroStats, League, MissionReport } from "@/lib/types";

/** Liga pública por slug (caché compartida). Las ligas en borrador no son públicas → null. */
const getPublicLeague = cachedPublic("league-by-slug", async (slug: string) => {
  const { data } = await publicClient().from("leagues").select("*").eq("slug", slug).maybeSingle();
  return (data as League | null) ?? null;
});

/**
 * Liga por slug para layout, página y metadatos: una sola lectura por petición
 * (React.cache) y, normalmente, sin tocar la base de datos (caché pública).
 * Si no es pública (borrador), se consulta con la sesión: el Consejo puede previsualizarla.
 */
export const getLeagueBySlug = cache(async (slug: string): Promise<League | null> => {
  const pub = await getPublicLeague(slug);
  if (pub) return pub;
  const supabase = await createClient();
  const { data } = await supabase.from("leagues").select("*").eq("slug", slug).maybeSingle();
  return (data as League | null) ?? null;
});

/** Campos públicos de aventura (sin briefing/PDF/description). */
export const ADVENTURE_PUBLIC =
  "id, league_id, title, summary, difficulty, recommended_level, available_from, available_until, order_index, map_x, map_y, map_label, status";

export type EnrolledRow = { status: EntryStatus; groups: { id: string; slug: string; name: string; motto: string | null } | null };
export type DeedRow = MissionReport & { adventures: { title: string } | null; groups: { slug: string; name: string } | null };

export interface LeagueTabData {
  adventures: Adventure[];
  enrolled: EnrolledRow[];
  groupStats: GroupStats[];
  heroStats: HeroStats[];
  deeds: DeedRow[];
  resultsReady: string[];
}

/** Datos públicos de cada pestaña del hub de liga (caché compartida por liga y pestaña). */
export const getLeagueTabData = cachedPublic(
  "league-tab",
  async (leagueId: string, tab: string): Promise<LeagueTabData> => {
    const supabase = publicClient();
    const out: LeagueTabData = { adventures: [], enrolled: [], groupStats: [], heroStats: [], deeds: [], resultsReady: [] };
    if (tab === "resumen") {
      const [{ data: adv }, { data: entries }, { data: top }] = await Promise.all([
        supabase.from("adventures").select("id").eq("league_id", leagueId),
        supabase
          .from("league_entries")
          .select("status, groups(id, slug, name, motto)")
          .eq("league_id", leagueId)
          .neq("status", "rechazada"),
        // Cabeza de la clasificación para el resumen (podio en ligas terminadas).
        supabase.from("group_league_stats").select("*").eq("league_id", leagueId).order("points", { ascending: false }).limit(3),
      ]);
      out.adventures = (adv ?? []) as Adventure[];
      out.enrolled = (entries ?? []) as unknown as EnrolledRow[];
      out.groupStats = (top ?? []) as GroupStats[];
    } else if (tab === "aventuras") {
      const [{ data: adv }, readyRes] = await Promise.all([
        supabase.from("adventures").select(ADVENTURE_PUBLIC).eq("league_id", leagueId).order("order_index"),
        supabase.rpc("adventure_results_ready", { p_league_id: leagueId }),
      ]);
      out.adventures = (adv ?? []) as Adventure[];
      out.resultsReady = ((readyRes.data ?? []) as { adventure_id: string }[]).map((r) => r.adventure_id);
    } else if (tab === "clasificacion") {
      const [{ data: gs }, { data: hs }] = await Promise.all([
        supabase.from("group_league_stats").select("*").eq("league_id", leagueId).order("points", { ascending: false }),
        supabase.from("hero_league_stats").select("*").eq("league_id", leagueId).order("points", { ascending: false }).limit(50),
      ]);
      out.groupStats = (gs ?? []) as GroupStats[];
      out.heroStats = (hs ?? []) as HeroStats[];
    } else if (tab === "gestas") {
      const { data: reports } = await supabase
        .from("mission_reports")
        .select("*, adventures(title), groups(slug, name)")
        .eq("league_id", leagueId)
        .eq("status", "validado")
        .order("played_on", { ascending: false })
        .limit(30);
      out.deeds = (reports ?? []) as unknown as DeedRow[];
    }
    return out;
  },
);
