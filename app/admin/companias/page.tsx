import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Empty, Flash, PageHeading, Panel } from "@/components/ui";
import { AdminNav } from "@/components/AdminNav";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { deleteGroup } from "../actions";
import { directorLabel, fmtDate } from "@/lib/format";
import { groupPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Compañías · Administración" };

type Row = {
  id: string;
  slug: string;
  name: string;
  created_at: string;
  city: string | null;
  region: string | null;
  profiles: { display_name: string } | null;
};

export default async function AdminCompaniesPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin/companias");
  const [{ data }, { data: members }, { data: heroes }, { data: entries }] = await Promise.all([
    supabase.from("groups").select("id, slug, name, created_at, city, region, profiles!groups_director_id_fkey(display_name)").order("name"),
    supabase.from("group_members").select("group_id"),
    supabase.from("heroes").select("group_id, validated, status").not("group_id", "is", null),
    supabase.from("league_entries").select("group_id, status"),
  ]);
  const groups = (data ?? []) as unknown as Row[];
  const count = <T extends { group_id: string | null }>(rows: T[] | null, pred: (r: T) => boolean = () => true) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) if (r.group_id && pred(r)) m.set(r.group_id, (m.get(r.group_id) ?? 0) + 1);
    return m;
  };
  const nMembers = count(members as { group_id: string }[] | null);
  const nHeroes = count(heroes as { group_id: string; status: string }[] | null, (h) => h.status === "activo");
  const nPending = count(heroes as { group_id: string; validated: boolean; status: string }[] | null, (h) => h.status === "activo" && !h.validated);
  const nLeagues = count(entries as { group_id: string; status: string }[] | null, (e) => e.status === "aprobada");

  return (
    <div className="page-shell mx-auto max-w-7xl px-4 py-6">
      <PageHeading title="Compañías" icon="swords-emblem" subtitle="Todas las compañías de la Liga: quién las dirige, cuántos jugadores y héroes tienen y en qué ligas juegan." />
      <AdminNav current="/admin/companias" />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel>
        {groups.length === 0 && <Empty>Aún no hay compañías.</Empty>}
        <ul className="rows">
          {groups.map((g) => (
            <li key={g.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <Link href={groupPublicPath(g.slug)} className="font-heading text-lg">{g.name}</Link>
                {(nPending.get(g.id) ?? 0) > 0 && <span className="badge badge-gold ml-2">{nPending.get(g.id)} por validar</span>}
                <p className="text-sm text-muted">
                  {directorLabel(g.profiles?.display_name)} · {[g.city, g.region].filter(Boolean).join(", ") || "sin lugar"} · desde {fmtDate(g.created_at)}
                </p>
                <p className="text-sm">
                  {nMembers.get(g.id) ?? 0} jugadores · {nHeroes.get(g.id) ?? 0} héroes en activo · {nLeagues.get(g.id) ?? 0} ligas
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Link href={`/director/grupos/${g.id}`} className="btn btn-sm">Gestionar</Link>
                <form action={deleteGroup}>
                  <input type="hidden" name="group_id" value={g.id} />
                  <input type="hidden" name="back" value="/admin/companias" />
                  <ConfirmSubmitButton variant="btn-blood" className="btn-sm" message={`¿Disolver «${g.name}»? Sus miembros quedarán sin compañía. No se puede deshacer.`}>
                    Disolver
                  </ConfirmSubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
