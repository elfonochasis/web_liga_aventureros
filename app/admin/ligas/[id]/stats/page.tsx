import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Empty, Panel } from "@/components/ui";
import { fmtDate, fmtNum } from "@/lib/format";

export const metadata: Metadata = { title: "Estadísticas de liga · Administrar" };

/** Barras SVG simples (sin dependencia de charts). */
function BarChart({ rows, label }: { rows: { name: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <Empty>Sin datos.</Empty>;
  return (
    <div className="flex flex-col gap-2" aria-label={label}>
      {rows.map((r) => (
        <div key={r.name} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-2 text-sm">
          <span className="line-clamp-2 text-muted" title={r.name}>{r.name}</span>
          <div className="h-3 bg-stone-light">
            <div className="h-full bg-gold" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          <span className="text-right text-gold">{fmtNum(r.value)}</span>
        </div>
      ))}
    </div>
  );
}

export default async function LeagueStatsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireRole(["admin"], `/admin/ligas/${id}/stats`);
  const { data: league } = await supabase.from("leagues").select("id, name, slug").eq("id", id).maybeSingle();
  if (!league) notFound();

  const [
    { count: enrolled },
    { data: adventures },
    { data: reports },
    { data: feedback },
    { data: deaths },
    { data: groupStats },
  ] = await Promise.all([
    supabase.from("league_entries").select("id", { count: "exact", head: true }).eq("league_id", id).eq("status", "aprobada"),
    supabase.from("adventures").select("id, title, order_index").eq("league_id", id).order("order_index"),
    supabase
      .from("mission_reports")
      .select("id, adventure_id, status, played_on, adventures(title)")
      .eq("league_id", id)
      .eq("status", "validado")
      .order("played_on", { ascending: true }),
    supabase
      .from("mission_feedback")
      .select("*, adventures(title), groups(name), profiles(display_name)")
      .eq("league_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("report_results").select("id, died, mission_reports!inner(league_id, adventure_id, status)").eq("mission_reports.league_id", id).eq("mission_reports.status", "validado").eq("died", true),
    supabase.from("group_league_stats").select("points").eq("league_id", id),
  ]);

  const advList = adventures ?? [];
  const repList = reports ?? [];
  const fbList = (feedback ?? []) as {
    id: string;
    report_id: string;
    rating: number;
    role?: string;
    difficulty_felt: number | null;
    duration_hours: number | null;
    body: string | null;
    created_at: string;
    adventures: { title: string } | null;
    groups: { name: string } | null;
    profiles: { display_name: string } | null;
  }[];
  const { data: leagueFb } = await supabase
    .from("league_feedback")
    .select("*, profiles(display_name)")
    .eq("league_id", id)
    .order("created_at", { ascending: false });
  const leagueFbList = (leagueFb ?? []) as {
    id: string;
    rating: number;
    role: string;
    body: string | null;
    profiles: { display_name: string } | null;
  }[];

  const byAdvReports = advList.map((a) => ({
    name: a.title.slice(0, 24),
    value: repList.filter((r) => r.adventure_id === a.id).length,
  }));
  const byAdvDeaths = advList.map((a) => ({
    name: a.title.slice(0, 24),
    value: (deaths ?? []).filter(
      (d) => (d.mission_reports as { adventure_id?: string } | null)?.adventure_id === a.id,
    ).length,
  }));

  // Multi-autor (report_id,author_id): media por gesta, luego media de gestas.
  // Así un informe con DJ + N jugadores no pesa N+1 veces en el rating de liga.
  const ratingsByReport = new Map<string, number[]>();
  const difficultyByReport = new Map<string, number[]>();
  const durationByReport = new Map<string, number[]>();
  for (const f of fbList) {
    const ratings = ratingsByReport.get(f.report_id) ?? [];
    ratings.push(f.rating);
    ratingsByReport.set(f.report_id, ratings);
    if (f.difficulty_felt != null) {
      const d = difficultyByReport.get(f.report_id) ?? [];
      d.push(f.difficulty_felt);
      difficultyByReport.set(f.report_id, d);
    }
    if (f.duration_hours != null) {
      const h = durationByReport.get(f.report_id) ?? [];
      h.push(f.duration_hours);
      durationByReport.set(f.report_id, h);
    }
  }
  const mean = (xs: number[]) => (xs.length ? xs.reduce((s, n) => s + n, 0) / xs.length : 0);
  const perReportAvgs = [...ratingsByReport.values()].map(mean);
  const avgRating = mean(perReportAvgs);
  const avgDifficulty = mean([...difficultyByReport.values()].map(mean));
  const avgDuration = mean([...durationByReport.values()].map(mean));
  // Distribución = un voto por autor (no colapsa multi-autor).
  const ratingDist = [1, 2, 3, 4, 5].map((n) => ({
    name: `${n}★`,
    value: fbList.filter((f) => f.rating === n).length,
  }));
  const directorFb = fbList.filter((f) => f.role === "director").length;
  const playerFb = fbList.filter((f) => f.role === "player").length;
  const totalPoints = (groupStats ?? []).reduce((s, g) => s + Number(g.points), 0);

  const roleLabel = (role?: string) =>
    role === "director" ? "DJ" : role === "player" ? "jugador" : role ?? "";

  return (
    <div className="page-shell mx-auto max-w-7xl px-4 py-6">
      <AdminNav current="/admin/ligas" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-epic text-3xl">Estadísticas · {league.name}</h1>
        <Link href={`/admin/ligas/${id}`} className="btn btn-ghost btn-sm">
          ← Editar liga
        </Link>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Panel>
          <p className="label">Compañías</p>
          <p className="text-3xl text-gold">{enrolled ?? 0}</p>
        </Panel>
        <Panel>
          <p className="label">Gestas validadas</p>
          <p className="text-3xl text-gold">{repList.length}</p>
        </Panel>
        <Panel>
          <p className="label">Caídos</p>
          <p className="text-3xl t-red">{deaths?.length ?? 0}</p>
        </Panel>
        <Panel>
          <p className="label">Rating medio / gesta</p>
          <p className="text-3xl text-gold">{perReportAvgs.length ? avgRating.toFixed(1) : "—"}</p>
          {fbList.length > 0 && (
            <p className="mt-1 text-sm text-muted">
              {fbList.length} sellos · {directorFb} DJ · {playerFb} jugadores · {perReportAvgs.length} gestas
              {difficultyByReport.size > 0 ? ` · dif. ${avgDifficulty.toFixed(1)}` : ""}
              {durationByReport.size > 0 ? ` · ${avgDuration.toFixed(1)} h` : ""}
            </p>
          )}
        </Panel>
      </div>

      <p className="mb-6 text-sm text-muted">Puntos acumulados en clasificación: {fmtNum(totalPoints, 1)}</p>

      <div className="grid gap-8 lg:grid-cols-2">
        <Panel title="Participación por misión">
          <BarChart rows={byAdvReports} label="Informes por aventura" />
        </Panel>
        <Panel title="Caídos por misión">
          <BarChart rows={byAdvDeaths} label="Muertes por aventura" />
        </Panel>
        <Panel title="Distribución de sellos (por autor)">
          <BarChart rows={ratingDist} label="Votos individuales de valoración" />
        </Panel>
        <Panel title="Timeline de gestas">
          {repList.length === 0 && <Empty>Aún no hay gestas.</Empty>}
          <ul className="flex flex-col gap-2 text-sm">
            {repList.map((r) => (
              <li key={r.id} className="flex justify-between gap-2 border-b border-stone-light pb-1">
                <span>{(r.adventures as { title?: string } | null)?.title ?? "Misión"}</span>
                <span className="text-muted">{fmtDate(r.played_on)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Valoraciones de misión" className="mt-8">
        {fbList.length === 0 && <Empty>Aún no hay sellos de valoración.</Empty>}
        <ul className="flex flex-col gap-4">
          {fbList.map((f) => (
            <li key={f.id} className="border-b border-stone-light pb-3">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-heading text-gold">
                  {f.adventures?.title} · {f.groups?.name}
                  {f.role ? ` · ${roleLabel(f.role)}` : ""}
                </span>
                <span className="text-sm text-muted tabular-nums">
                  {f.rating}/5
                  {f.difficulty_felt != null ? ` · dificultad ${f.difficulty_felt}` : ""}
                  {f.duration_hours != null ? ` · ${f.duration_hours} h` : ""}
                </span>
              </div>
              <p className="text-sm text-muted">
                {f.profiles?.display_name} · {fmtDate(f.created_at)}
              </p>
              {f.body && <p className="mt-1 text-bone/90">{f.body}</p>}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Encuesta de liga" className="mt-8">
        {leagueFbList.length === 0 && <Empty>Nadie ha valorado la liga aún.</Empty>}
        <ul className="flex flex-col gap-3">
          {leagueFbList.map((f) => (
            <li key={f.id} className="border-b border-stone-light pb-2">
              <span className="font-heading text-gold">{f.profiles?.display_name}</span>
              <span className="text-sm text-muted"> · {f.role} · {f.rating}/5</span>
              {f.body && <p className="mt-1 text-sm text-bone">{f.body}</p>}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
