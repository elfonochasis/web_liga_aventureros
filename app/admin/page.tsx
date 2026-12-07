import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import type { Group, MissionReport } from "@/lib/types";
import { Empty, Flash, PageHeading, Panel, ReportStatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AdminNav } from "@/components/AdminNav";
import { IconSlot, type GameIconName } from "@/components/Icon";
import { decideEntry, deleteGroup } from "./actions";
import { fmtDate, fmtNum } from "@/lib/format";

export const metadata: Metadata = { title: "Administración" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin");

  const count = (table: string) => supabase.from(table).select("id", { count: "exact", head: true });

  const [users, leagues, groups, heroes, fallen, pendingReports, { data: entries }, { data: recent }, { data: allGroups }] = await Promise.all([
    count("profiles"),
    count("leagues"),
    count("groups"),
    count("heroes"),
    count("heroes").eq("status", "caido"),
    count("mission_reports").eq("status", "pendiente"),
    supabase.from("league_entries").select("id, requested_at, leagues(name), groups(id, name)").eq("status", "pendiente").order("requested_at"),
    supabase.from("mission_reports").select("*, adventures(title), groups(name)").order("created_at", { ascending: false }).limit(8),
    supabase.from("groups").select("*, profiles(display_name)").order("name"),
  ]);

  const pendingEntries = (entries ?? []) as unknown as { id: string; requested_at: string; leagues: { name: string } | null; groups: { id: string; name: string } | null }[];
  const recentReports = (recent ?? []) as (MissionReport & { adventures: { title: string } | null; groups: { name: string } | null })[];
  const groupList = (allGroups ?? []) as (Group & { profiles: { display_name: string } | null })[];

  const tiles: { label: string; value: number; icon: GameIconName }[] = [
    { label: "Usuarios", value: users.count ?? 0, icon: "three-friends" },
    { label: "Ligas", value: leagues.count ?? 0, icon: "knight-banner" },
    { label: "Compañías", value: groups.count ?? 0, icon: "swords-emblem" },
    { label: "Héroes", value: heroes.count ?? 0, icon: "horned-helm" },
    { label: "Caídos", value: fallen.count ?? 0, icon: "tombstone" },
    { label: "Informes en borrador", value: pendingReports.count ?? 0, icon: "tied-scroll" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <PageHeading title="Salón del Consejo" subtitle="Desde aquí el Gran Maestre gobierna la Liga." icon="crown" />
      <AdminNav current="/admin" />
      <Flash ok={sp.ok} err={sp.err} />

      <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {tiles.map((t) => (
          <div key={t.label} className="panel flex flex-col items-center gap-2 !p-4 text-center">
            <IconSlot name={t.icon} size={48} tone={t.icon === "tombstone" ? "bone" : "gold"} />
            <span className="points text-2xl">{fmtNum(t.value)}</span>
            <span className="label">{t.label}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        <Panel title="Inscripciones por decidir" icon="wax-seal">
          {pendingEntries.length === 0 && <Empty>No hay solicitudes pendientes.</Empty>}
          <ul className="flex flex-col gap-4">
            {pendingEntries.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-light pb-3 last:border-0">
                <div>
                  <Link href={`/grupos/${e.groups?.id}`} className="font-heading">{e.groups?.name}</Link>
                  <p className="text-sm text-muted">→ {e.leagues?.name} · {fmtDate(e.requested_at)}</p>
                </div>
                <div className="flex gap-2">
                  <form action={decideEntry}>
                    <input type="hidden" name="entry_id" value={e.id} />
                    <SubmitButton className="btn-sm" name="decision" value="aprobada">Admitir</SubmitButton>
                  </form>
                  <form action={decideEntry}>
                    <input type="hidden" name="entry_id" value={e.id} />
                    <SubmitButton variant="btn-ghost" className="btn-sm" name="decision" value="rechazada">Rechazar</SubmitButton>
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
          <div className="mt-4 text-right"><Link href="/admin/informes" className="btn btn-ghost btn-sm">Todos los informes →</Link></div>
        </Panel>

        <Panel title="Compañías del reino" icon="swords-emblem" className="lg:col-span-2">
          {groupList.length === 0 && <Empty>No hay compañías.</Empty>}
          <ul className="rows">
            {groupList.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <Link href={`/grupos/${g.id}`} className="font-semibold">{g.name}</Link>
                  <p className="text-sm text-muted">Dirigida por {g.profiles?.display_name} · fundada el {fmtDate(g.created_at)}</p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/director/grupos/${g.id}`} className="btn btn-ghost btn-sm">Gestionar</Link>
                  <form action={deleteGroup}>
                    <input type="hidden" name="group_id" value={g.id} />
                    <SubmitButton variant="btn-blood" className="btn-sm">Disolver</SubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
