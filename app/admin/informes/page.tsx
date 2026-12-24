import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import type { MissionReport, ReportStatus } from "@/lib/types";
import { Empty, Flash, PageHeading, Panel, ReportStatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AdminNav } from "@/components/AdminNav";
import { setReportStatus } from "../actions";
import { fmtDate, reportStatusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Informes · Administración" };

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; estado?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin/informes");
  const estado = (["pendiente", "validado", "rechazado"].includes(sp.estado ?? "") ? sp.estado : undefined) as ReportStatus | undefined;

  let q = supabase
    .from("mission_reports")
    .select("*, adventures(title), groups(name), leagues(name), report_results(count)")
    .order("played_on", { ascending: false })
    .limit(200);
  if (estado) q = q.eq("status", estado);
  const { data } = await q;
  const reports = (data ?? []) as (MissionReport & {
    adventures: { title: string } | null;
    groups: { name: string } | null;
    leagues: { name: string } | null;
    report_results: { count: number }[];
  })[];
  const back = `/admin/informes${estado ? `?estado=${estado}` : ""}`;

  return (
    <div className="page-shell mx-auto max-w-7xl px-4 py-6">
      <PageHeading title="Informes de misión" icon="tied-scroll" subtitle="El Gran Maestre puede validar, reabrir o anular cualquier informe. Anular revierte niveles, bajas, PX y oro." />
      <AdminNav current="/admin/informes" />
      <Flash ok={sp.ok} err={sp.err} />

      <nav className="status-filters quiet-tabs" aria-label="Filtrar informes por estado">
        <Link href="/admin/informes" className={`quiet-tab ${!estado ? "is-active" : ""}`} aria-current={!estado ? "page" : undefined}>Todos</Link>
        {(Object.keys(reportStatusLabel) as ReportStatus[]).map((s) => (
          <Link key={s} href={`/admin/informes?estado=${s}`} className={`quiet-tab ${estado === s ? "is-active" : ""}`} aria-current={estado === s ? "page" : undefined}>{reportStatusLabel[s]}</Link>
        ))}
      </nav>

      <Panel>
        {reports.length === 0 && <Empty>No hay informes con ese estado.</Empty>}
        <ul className="rows">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <Link href={`/director/informes/${r.id}`} className="min-w-0 text-lg font-semibold">{r.adventures?.title}</Link>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="text-sm text-muted">{fmtDate(r.played_on, { day: "numeric", month: "short", year: "numeric" })}</span>
                  <ReportStatusBadge status={r.status} />
                </span>
              </div>
              <p className="text-sm text-muted">
                {r.groups?.name} · {r.leagues?.name} · {r.report_results?.[0]?.count ?? 0} héroes
              </p>
              {/* Pendientes: la decisión a la vista. Ya decididos: reabrir o anular queda plegado
                  (anular revierte puntos, niveles y bajas, así que no debe estar a un toque). */}
              {r.status === "pendiente" ? (
                <form action={setReportStatus} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="report_id" value={r.id} />
                  <input type="hidden" name="back" value={back} />
                  <input className="input min-w-[12rem] flex-1 !py-1" name="review_notes" placeholder="Nota para el director (opcional)" defaultValue={r.review_notes ?? ""} />
                  <span className="flex flex-wrap gap-2">
                    {(r.status as string) !== "validado" && <SubmitButton className="btn-sm" name="status" value="validado">Validar</SubmitButton>}
                    {(r.status as string) !== "pendiente" && <SubmitButton variant="btn-ghost" className="btn-sm" name="status" value="pendiente">Reabrir</SubmitButton>}
                    {(r.status as string) !== "rechazado" && <SubmitButton variant="btn-blood" className="btn-sm" name="status" value="rechazado">Anular</SubmitButton>}
                  </span>
                </form>
              ) : (
                <details className="fold">
                  <summary className="fold__summary text-sm text-gold">Revisar decisión</summary>
                  <form action={setReportStatus} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="report_id" value={r.id} />
                    <input type="hidden" name="back" value={back} />
                    <input className="input min-w-[12rem] flex-1 !py-1" name="review_notes" placeholder="Nota para el director (opcional)" defaultValue={r.review_notes ?? ""} />
                    <span className="flex flex-wrap gap-2">
                      {(r.status as string) !== "validado" && <SubmitButton className="btn-sm" name="status" value="validado">Validar</SubmitButton>}
                      {(r.status as string) !== "pendiente" && <SubmitButton variant="btn-ghost" className="btn-sm" name="status" value="pendiente">Reabrir</SubmitButton>}
                      {(r.status as string) !== "rechazado" && <SubmitButton variant="btn-blood" className="btn-sm" name="status" value="rechazado">Anular</SubmitButton>}
                    </span>
                  </form>
                </details>
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
