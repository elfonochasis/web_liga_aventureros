import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { loadLeagueRuleOptions } from "@/lib/rules/db";
import type { League } from "@/lib/types";
import { Empty, Flash, LeagueStatusBadge, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AdminNav } from "@/components/AdminNav";
import { LeagueCreateWithPresets, type LeaguePresetRow } from "@/components/LeagueCreateWithPresets";
import { createLeague } from "../actions";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Ligas · Administración" };

export default async function AdminLeaguesPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin/ligas");
  const [{ data }, { data: presetRows }, ruleOptions] = await Promise.all([
    supabase.from("leagues").select("*, adventures(count), league_entries(count)").order("created_at", { ascending: false }),
    supabase
      .from("league_presets")
      .select("id, name, description, game_system, payload")
      .eq("active", true)
      .order("sort_index")
      .order("name"),
    loadLeagueRuleOptions(),
  ]);
  const leagues = (data ?? []) as (League & { adventures: { count: number }[]; league_entries: { count: number }[] })[];
  const presets = (presetRows ?? []) as LeaguePresetRow[];

  return (
    <div className="page-shell mx-auto max-w-7xl px-4 py-6">
      <PageHeading
        title="Ligas y aventuras"
        subtitle="Crea convocatorias, parte de un preset, despacha misiones y revisa el pulso de cada temporada."
        icon="knight-banner"
        helpKey="admin_ligas"
      />
      <AdminNav current="/admin/ligas" />
      <Flash ok={sp.ok} err={sp.err} />
      <p className="mb-6 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <Link href="/admin/presets/ligas" className="text-gold">
          Plantillas de liga
        </Link>
        <Link href="/admin/presets/packs" className="text-gold">
          Kits de equipo
        </Link>
      </p>

      <Panel title="Ligas" icon="knight-banner" className="mb-10">
        {leagues.length === 0 && <Empty>No hay ligas. Convoca la primera.</Empty>}
        <ul className="rows">
          {leagues.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <Link href={`/admin/ligas/${l.id}`} className="text-lg font-semibold">{l.name}</Link>
                <p className="text-sm text-muted">
                  {fmtDate(l.starts_on, { day: "numeric", month: "short", year: "numeric" })} – {fmtDate(l.ends_on, { day: "numeric", month: "short", year: "numeric" })}
                  {" · "}{l.adventures?.[0]?.count ?? 0} aventuras · {l.league_entries?.[0]?.count ?? 0} compañías
                </p>
              </div>
              <div className="flex items-center gap-3">
                <LeagueStatusBadge status={l.status} />
                <Link href={`/admin/ligas/${l.id}`} className="btn btn-ghost btn-sm">Editar</Link>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Convocar una nueva liga" icon="scroll-unfurled" id="nueva">
        <form action={createLeague} className="flex flex-col gap-6">
          <LeagueCreateWithPresets presets={presets} ruleOptions={ruleOptions} />
          <div className="text-right"><SubmitButton variant="btn-blood" pendingText="Redactando el edicto…">Convocar liga</SubmitButton></div>
        </form>
      </Panel>
    </div>
  );
}
