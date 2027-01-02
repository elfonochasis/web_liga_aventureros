import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import type { Adventure, AdventureAssignment, Group, MissionReport } from "@/lib/types";
import { Empty, Flash, PageHeading, PageShell, Panel, ReportStatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { AdminNav } from "@/components/AdminNav";
import { DecisionRow } from "@/components/DecisionRow";
import { IconSlot, type GameIconName } from "@/components/Icon";
import { decideDirectorRequest, decideEntry, deleteGroup } from "../actions";
import { decideAccountDeletion } from "@/app/cuenta/security-actions";
import { directorLabel, fmtDate, fmtNum } from "@/lib/format";
import { loadPendingDirectorRequests } from "@/lib/director-requests";
import { groupPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Administrar" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin");

  const count = (table: string) => supabase.from(table).select("id", { count: "exact", head: true });

  const [
    users,
    leagues,
    groups,
    heroes,
    fallen,
    pendingReports,
    heroesToValidate,
    { data: entries },
    { data: recent },
    { data: allGroups },
    pendingDirs,
    { count: openAssignments },
    { data: openMissionRows },
    { data: leagueRows },
    { data: deletionRows },
  ] = await Promise.all([
    count("profiles"),
    count("leagues"),
    count("groups"),
    count("heroes"),
    count("heroes").eq("status", "caido"),
    count("mission_reports").eq("status", "pendiente"),
    count("heroes").eq("status", "activo").eq("validated", false),
    supabase.from("league_entries").select("id, requested_at, leagues(name), groups(id, slug, name)").eq("status", "pendiente").order("requested_at"),
    supabase.from("mission_reports").select("*, adventures(title), groups(name)").order("created_at", { ascending: false }).limit(8),
    supabase.from("groups").select("*, profiles!groups_director_id_fkey(display_name)").order("name"),
    loadPendingDirectorRequests(supabase),
    supabase.from("adventure_assignments").select("id", { count: "exact", head: true }).in("status", ["enviada", "aceptada", "jugada"]),
    supabase
      .from("adventure_assignments")
      .select("*, adventures(title, available_until), groups(name)")
      .in("status", ["enviada", "aceptada", "jugada"])
      .order("assigned_at", { ascending: false })
      .limit(12),
    supabase.from("leagues").select("id, name, slug, format, status").order("name"),
    supabase
      .from("account_deletion_requests")
      .select("id, reason, created_at, user_id, profiles(display_name)")
      .eq("status", "pendiente")
      .order("created_at"),
  ]);

  const pendingEntries = (entries ?? []) as unknown as {
    id: string;
    requested_at: string;
    leagues: { name: string } | null;
    groups: { id: string; slug: string; name: string } | null;
  }[];
  const recentReports = (recent ?? []) as (MissionReport & { adventures: { title: string } | null; groups: { name: string } | null })[];
  const groupList = (allGroups ?? []) as (Group & { profiles: { display_name: string } | null })[];
  const openMissions = (openMissionRows ?? []) as (AdventureAssignment & {
    adventures: Pick<Adventure, "title" | "available_until"> | null;
    groups: { name: string } | null;
  })[];
  const pendingDeletions = (deletionRows ?? []) as unknown as {
    id: string;
    reason: string | null;
    created_at: string;
    user_id: string;
    profiles: { display_name: string } | null;
  }[];

  const tiles: { label: string; value: number; icon: GameIconName; href: string | null }[] = [
    { label: "Héroes por validar", value: heroesToValidate.count ?? 0, icon: "visored-helm", href: "/admin/heroes?estado=pendientes" },
    { label: "Informes pendientes", value: pendingReports.count ?? 0, icon: "tied-scroll", href: "/admin/informes" },
    { label: "Solicitudes de director", value: pendingDirs.requests.length, icon: "scroll-unfurled", href: "/admin/usuarios" },
    { label: "Misiones abiertas", value: openAssignments ?? 0, icon: "treasure-map", href: "/admin/ligas" },
    { label: "Usuarios", value: users.count ?? 0, icon: "three-friends", href: "/admin/usuarios" },
    { label: "Ligas", value: leagues.count ?? 0, icon: "knight-banner", href: "/admin/ligas" },
    { label: "Compañías", value: groups.count ?? 0, icon: "swords-emblem", href: "/admin/companias" },
    { label: "Héroes", value: heroes.count ?? 0, icon: "horned-helm", href: "/admin/heroes?estado=todos" },
    { label: "Caídos", value: fallen.count ?? 0, icon: "tombstone", href: "/admin/heroes?estado=caido" },
  ];


  return (
    <PageShell width="board">
      <PageHeading title="Administrar" subtitle="Ligas, usuarios, reglas, informes y crónicas de la Liga." icon="crown" />
      <AdminNav current="/admin" />
      <Flash ok={sp.ok} err={sp.err ?? pendingDirs.error ?? undefined} />

      <div className="mb-10 grid gap-10 lg:grid-cols-2">
        <Panel title="Solicitudes de Director" icon="scroll-unfurled">
          {pendingDirs.requests.length === 0 && <Empty>No hay solicitudes pendientes.</Empty>}
          <ul className="flex flex-col gap-4">
            {pendingDirs.requests.map((r) => (
              <DecisionRow
                key={r.id}
                actions={
                  <>
                    <form action={decideDirectorRequest}>
                      <input type="hidden" name="request_id" value={r.id} />
                      <input type="hidden" name="back" value="/admin" />
                      <input type="hidden" name="decision" value="aprobada" />
                      <SubmitButton className="btn-sm" variant="btn-mana">Aprobar</SubmitButton>
                    </form>
                    <form action={decideDirectorRequest}>
                      <input type="hidden" name="request_id" value={r.id} />
                      <input type="hidden" name="back" value="/admin" />
                      <input type="hidden" name="decision" value="rechazada" />
                      <SubmitButton variant="btn-ghost" className="btn-sm">Rechazar</SubmitButton>
                    </form>
                  </>
                }
              >
                <p className="font-heading">{r.display_name}</p>
                <p className="text-sm text-muted">{fmtDate(r.created_at)}</p>
                {r.motivation && <p className="mt-1 text-sm text-bone">«{r.motivation}»</p>}
              </DecisionRow>
            ))}
          </ul>
          <div className="mt-4 text-right">
            <Link href="/admin/usuarios" className="quiet-link">Ir a usuarios →</Link>
          </div>
        </Panel>

        <Panel title="Inscripciones por decidir" icon="wax-seal">
          {pendingEntries.length === 0 && <Empty>No hay solicitudes pendientes.</Empty>}
          <ul className="flex flex-col gap-4">
            {pendingEntries.map((e) => (
              <DecisionRow
                key={e.id}
                actions={
                  <>
                    <form action={decideEntry}>
                      <input type="hidden" name="entry_id" value={e.id} />
                      <SubmitButton className="btn-sm" name="decision" value="aprobada">Admitir</SubmitButton>
                    </form>
                    <form action={decideEntry}>
                      <input type="hidden" name="entry_id" value={e.id} />
                      <SubmitButton variant="btn-ghost" className="btn-sm" name="decision" value="rechazada">Rechazar</SubmitButton>
                    </form>
                  </>
                }
              >
                {e.groups?.slug ? (
                  <Link href={groupPublicPath(e.groups.slug)} className="font-heading">{e.groups.name}</Link>
                ) : (
                  <span className="font-heading">{e.groups?.name}</span>
                )}
                <p className="text-sm text-muted">→ {e.leagues?.name} · {fmtDate(e.requested_at)}</p>
              </DecisionRow>
            ))}
          </ul>
        </Panel>

        <Panel title="Borrado de cuentas" icon="tombstone">
          {pendingDeletions.length === 0 && <Empty>No hay solicitudes de borrado.</Empty>}
          <ul className="flex flex-col gap-4">
            {pendingDeletions.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 border-b border-stone-light pb-3 last:border-0">
                <div>
                  <p className="font-heading">{r.profiles?.display_name ?? r.user_id}</p>
                  <p className="text-sm text-muted">{fmtDate(r.created_at)}</p>
                  {r.reason && <p className="mt-1 text-sm text-bone">«{r.reason}»</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <form action={decideAccountDeletion} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="request_id" value={r.id} />
                    <input type="hidden" name="decision" value="aprobar" />
                    <label className="field mb-0">
                      <span className="sr-only">Nota</span>
                      <input className="input" name="admin_note" placeholder="Nota (opcional)" />
                    </label>
                    <SubmitButton className="btn-sm" variant="btn-blood">
                      Confirmar borrado
                    </SubmitButton>
                  </form>
                  <form action={decideAccountDeletion}>
                    <input type="hidden" name="request_id" value={r.id} />
                    <input type="hidden" name="decision" value="rechazar" />
                    <SubmitButton variant="btn-ghost" className="btn-sm">
                      Rechazar
                    </SubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Últimos informes" icon="tied-scroll">
          {recentReports.length === 0 && <Empty>Aún no hay informes.</Empty>}
          <ul className="flex flex-col gap-3">
            {recentReports.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3">
                <div>
                  <Link href={`/director/informes/${r.id}`} className="font-heading">{r.adventures?.title}</Link>
                  <p className="text-sm text-muted">{r.groups?.name} · {fmtDate(r.played_on)}</p>
                </div>
                <ReportStatusBadge status={r.status} />
              </li>
            ))}
          </ul>
          <div className="mt-4 text-right"><Link href="/admin/informes" className="quiet-link">Todos los informes →</Link></div>
        </Panel>

        <Panel title="Misiones sin reportar" icon="treasure-map">
          {openMissions.length === 0 && <Empty>Todas las misiones despachadas tienen informe o no hay despachos.</Empty>}
          <ul className="flex flex-col gap-3">
            {openMissions.map((m) => {
              const until = m.adventures?.available_until ?? null;
              const urgent = until
                ? (new Date(until).getTime() - Date.now()) / (1000 * 60 * 60 * 24) <= 7
                : false;
              return (
                <li key={m.id} className="flex flex-col gap-3 border-b border-stone-light pb-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-heading">{m.adventures?.title ?? "Misión"}</p>
                    <p className={`text-sm ${urgent ? "text-blood-bright" : "text-muted"}`}>
                      {m.groups?.name} · {m.status}
                      {until && <> · hasta {fmtDate(until)}{urgent ? " · ventana cerrando" : ""}</>}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="Compañías del reino" icon="swords-emblem">
          {groupList.length === 0 && <Empty>No hay compañías.</Empty>}
          <ul className="rows">
            {groupList.slice(0, 8).map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <Link href={groupPublicPath(g.slug)} className="font-semibold">{g.name}</Link>
                  <p className="text-sm text-muted">
                    {[g.city, g.province, g.region].filter(Boolean).join(" · ") || "Sin región"}
                    {g.is_online ? " · Online" : ""}
                    {" · "}{directorLabel(g.profiles?.display_name)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/director/grupos/${g.id}`} className="btn btn-ghost btn-sm">Gestionar</Link>
                  <form action={deleteGroup}>
                    <input type="hidden" name="group_id" value={g.id} />
                    <ConfirmSubmitButton variant="btn-blood" className="btn-sm" message={`¿Disolver «${g.name}»? Sus miembros quedarán sin compañía. No se puede deshacer.`}>Disolver</ConfirmSubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 text-right">
            <Link href="/admin/companias" className="quiet-link">Todas las compañías →</Link>
          </div>
        </Panel>

        <Panel title="Estadísticas por liga" icon="podium">
          {(leagueRows ?? []).length === 0 && <Empty>No hay ligas.</Empty>}
          <ul className="flex flex-col gap-3">
            {(leagueRows ?? []).map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Link href={`/admin/ligas/${l.id}`} className="font-heading">{l.name}</Link>
                  <p className="text-sm text-muted">
                    {l.format === "oneshot" ? "One-shot" : "Temporada"} · {l.status}
                  </p>
                </div>
                <Link href={`/admin/ligas/${l.id}/stats`} className="btn btn-ghost btn-sm">
                  Ver stats
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => {
          const href = t.href;
          const inner = (
            <>
              <IconSlot name={t.icon} size={48} tone={t.icon === "tombstone" ? "bone" : "gold"} />
              <span className="points text-2xl">{fmtNum(t.value)}</span>
              <span className="label">{t.label}</span>
            </>
          );
          return href ? (
            <Link key={t.label} href={href} className="panel flex flex-col items-center gap-2 !p-4 text-center hover:no-underline">
              {inner}
            </Link>
          ) : (
            <div key={t.label} className="panel flex flex-col items-center gap-2 !p-4 text-center">
              {inner}
            </div>
          );
        })}
      </div>

      <Panel title="Acciones" icon="crown" className="mb-10">
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/ligas#nueva" className="btn btn-blood btn-sm">
            Convocar liga
          </Link>
          <Link href="/admin/cronicas#nueva" className="btn btn-sm">
            Nueva crónica
          </Link>
          <Link href="/admin/reglas" className="btn btn-ghost btn-sm">
            Catálogos de reglas
          </Link>
        </div>
      </Panel>

    </PageShell>
  );
}
