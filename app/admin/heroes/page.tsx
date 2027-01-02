import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Empty, PageHeading, Panel } from "@/components/ui";
import { AdminNav } from "@/components/AdminNav";
import { FilterBar } from "@/components/FilterBar";
import { heroStatusLabel } from "@/lib/format";
import { heroPublicPath } from "@/lib/slugs";
import type { HeroStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Héroes · Administración" };

const FILTERS = [
  { id: "pendientes", label: "Por validar" },
  { id: "activo", label: "En activo" },
  { id: "caido", label: "Caídos" },
  { id: "retirado", label: "Retirados" },
  { id: "todos", label: "Todos" },
] as const;

type Row = {
  id: string;
  name: string;
  slug: string;
  level: number;
  class: string | null;
  status: HeroStatus;
  validated: boolean;
  group_id: string | null;
  groups: { name: string } | null;
  profiles: { display_name: string } | null;
};

export default async function AdminHeroesPage({ searchParams }: { searchParams: Promise<{ estado?: string; q?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin/heroes");
  const estado = FILTERS.find((f) => f.id === sp.estado)?.id ?? "pendientes";
  const q = (sp.q ?? "").trim().replace(/[%_]/g, "").slice(0, 60);

  let query = supabase
    .from("heroes")
    .select("id, name, slug, level, class, status, validated, group_id, groups(name), profiles!heroes_owner_id_fkey(display_name)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (estado === "pendientes") query = query.eq("validated", false).eq("status", "activo");
  else if (estado !== "todos") query = query.eq("status", estado);
  if (q) query = query.ilike("name", `%${q}%`);
  const { data, error } = await query;
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="page-shell mx-auto max-w-7xl px-4 py-6">
      <PageHeading title="Héroes" icon="visored-helm" subtitle="Todas las fichas de la Liga. Valídalas o corrígelas desde la compañía a la que pertenecen." />
      <AdminNav current="/admin/heroes" />
      <nav className="quiet-tabs mb-4" aria-label="Estado">
        {FILTERS.map((f) => (
          <Link key={f.id} href={`/admin/heroes?estado=${f.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={`quiet-tab ${f.id === estado ? "is-active" : ""}`} aria-current={f.id === estado ? "page" : undefined}>
            {f.label}
          </Link>
        ))}
      </nav>
      <FilterBar action="/admin/heroes" className="sm:grid-cols-[1fr_auto]" hidden={<input type="hidden" name="estado" value={estado} />}>
        <label className="field">
          <span>Buscar por nombre</span>
          <input className="input" name="q" defaultValue={q} />
        </label>
      </FilterBar>
      <Panel>
        {error && <p className="dialog-box err">No se han podido cargar los héroes.</p>}
        {!error && rows.length === 0 && <Empty>{estado === "pendientes" ? "No hay fichas esperando validación." : "Ningún héroe coincide."}</Empty>}
        <ul className="rows">
          {rows.map((h) => (
            <li key={h.id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <Link href={heroPublicPath(h.slug)} className="font-heading text-lg">{h.name}</Link>{" "}
                <span className={`badge ${h.status === "caido" ? "badge-blood" : h.status === "retirado" ? "badge-ghost" : h.validated ? "badge-venom" : "badge-gold"}`}>
                  {h.status === "activo" && !h.validated ? "Por validar" : heroStatusLabel[h.status]}
                </span>
                <p className="text-sm text-muted">
                  {[h.class, `nivel ${h.level}`].filter(Boolean).join(" · ")} · de {h.profiles?.display_name ?? "—"} · {h.groups?.name ?? "sin compañía"}
                </p>
              </div>
              {h.group_id ? (
                <Link href={`/director/grupos/${h.group_id}#heroe-${h.id}`} className="btn btn-sm shrink-0">
                  {h.status === "activo" && !h.validated ? "Revisar y validar" : "Gestionar"}
                </Link>
              ) : (
                <span className="text-sm text-muted">Sin compañía: no se puede validar aún</span>
              )}
            </li>
          ))}
        </ul>
        {rows.length === 200 && <p className="mt-3 text-sm text-muted">Se muestran los 200 más recientes; usa la búsqueda para afinar.</p>}
      </Panel>
    </div>
  );
}
