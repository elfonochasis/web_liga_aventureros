import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient } from "@/lib/supabase/server";
import { inventoryKindText } from "@/lib/format";
import { importRulesFromJson } from "./actions";

export const metadata: Metadata = { title: "Reglas · Consejo" };

/** Panel del Consejo para catálogos de reglas. */
export default async function AdminReglasPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; system?: string; tab?: string; q?: string }>;
}) {
  await requireRole(["admin"], "/admin");
  const sp = await searchParams;
  const system = sp.system === "cronicas" ? "cronicas" : sp.system === "aventuras" ? "aventuras" : "";
  const tab =
    sp.tab === "spells" || sp.tab === "classes" || sp.tab === "species" || sp.tab === "features"
      ? sp.tab
      : "items";
  const q = (sp.q ?? "").trim().toLowerCase();
  // Patrón seguro para PostgREST: sin comodines ni separadores del usuario.
  const qPattern = q.replace(/[%_*,()."\\]/g, " ").trim();
  const searchFilter = qPattern ? `name.ilike.*${qPattern}*,id.ilike.*${qPattern}*` : null;
  const supabase = await createClient();

  const counts = await Promise.all([
    supabase.from("rule_items").select("id", { count: "exact", head: true }),
    supabase.from("rule_spells").select("id", { count: "exact", head: true }),
    supabase.from("rule_classes").select("id", { count: "exact", head: true }),
    supabase.from("rule_species").select("id", { count: "exact", head: true }),
    supabase.from("rule_features").select("id", { count: "exact", head: true }),
  ]);

  let rows: { id: string; name: string; active: boolean; extra?: string; href: string }[] = [];

  if (tab === "items") {
    let query = supabase.from("rule_items").select("id, name, kind, game_system, active").order("name").limit(80);
    if (system) query = query.eq("game_system", system);
    if (searchFilter) query = query.or(searchFilter);
    const { data } = await query;
    rows = (data ?? [])
      .map((r) => ({
        id: r.id,
        name: r.name,
        active: r.active,
        extra: `${r.game_system === "cronicas" ? "Crónicas" : "Aventuras"} · ${inventoryKindText(r.kind)}`,
        href: `/admin/reglas/item/${r.id}`,
      }));
  } else if (tab === "spells") {
    let query = supabase.from("rule_spells").select("id, name, level, game_system, active").order("level").order("name").limit(100);
    if (system) query = query.eq("game_system", system);
    if (searchFilter) query = query.or(searchFilter);
    const { data } = await query;
    rows = (data ?? [])
      .map((r) => ({
        id: r.id,
        name: r.name,
        active: r.active,
        extra: `${r.game_system} · nv ${r.level}`,
        href: `/admin/reglas/spell/${r.id}`,
      }));
  } else if (tab === "classes") {
    let query = supabase.from("rule_classes").select("id, name, game_system, active").order("name").limit(80);
    if (system) query = query.eq("game_system", system);
    if (searchFilter) query = query.or(searchFilter);
    const { data } = await query;
    rows = (data ?? [])
      .map((r) => ({
        id: r.id,
        name: r.name,
        active: r.active,
        extra: r.game_system,
        href: `/admin/reglas/class/${r.id}`,
      }));
  } else if (tab === "species") {
    let query = supabase.from("rule_species").select("id, name, game_system, active").order("name").limit(80);
    if (system) query = query.eq("game_system", system);
    if (searchFilter) query = query.or(searchFilter);
    const { data } = await query;
    rows = (data ?? [])
      .map((r) => ({
        id: r.id,
        name: r.name,
        active: r.active,
        extra: r.game_system,
        href: `/admin/reglas/class/${r.id}?kind=species`,
      }));
  } else {
    let query = supabase.from("rule_features").select("id, name, game_system, source, active").order("name").limit(100);
    if (system) query = query.eq("game_system", system);
    if (searchFilter) query = query.or(searchFilter);
    const { data } = await query;
    rows = (data ?? [])
      .map((r) => ({
        id: r.id,
        name: r.name,
        active: r.active,
        extra: `${r.game_system} · ${r.source}`,
        href: `/admin/reglas/feature/${r.id}`,
      }));
  }

  return (
    <div className="page-shell mx-auto max-w-7xl px-4 py-6">
      <AdminNav current="/admin/reglas" />
      <PageHeading title="Catálogos de reglas" subtitle="AME y Crónicas editables desde el Consejo." icon="stone-tablet" />
      <Flash ok={sp.ok} err={sp.err} />

      <details className="fold mb-4">
        <summary className="fold__summary">
          <span className="font-heading text-gold">Importar catálogos</span>
        </summary>
      <Panel title="Importar desde JSON" className="mt-3">
        <p className="mb-3 text-sm text-muted">
          En BD: {counts[0].count ?? 0} objetos · {counts[1].count ?? 0} conjuros · {counts[2].count ?? 0} clases ·{" "}
          {counts[3].count ?? 0} especies · {counts[4].count ?? 0} rasgos. Con filas activas, el runtime lee solo la BD;
          el seed de <code>lib/rules</code> sirve para importar.
        </p>
        <form action={importRulesFromJson} className="flex flex-wrap gap-2">
          <SubmitButton>Importar ambos sistemas</SubmitButton>
          <SubmitButton name="game_system" value="aventuras" className="btn-ghost">
            Solo Aventuras
          </SubmitButton>
          <SubmitButton name="game_system" value="cronicas" className="btn-ghost">
            Solo Crónicas
          </SubmitButton>
        </form>
        <p className="mt-4 text-sm">
          <Link href="/admin/reglas/foundry" className="btn btn-sm">
            Importar desde Foundry
          </Link>
          <span className="ml-2 text-muted">Fuente principal: packs jugables e iconos del sistema VTT.</span>
        </p>
      </Panel>
      </details>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div>
      <nav className="quiet-tabs mb-2" aria-label="Catálogo">
        {[
          ["items", "Objetos"],
          ["spells", "Conjuros"],
          ["classes", "Clases"],
          ["species", "Especies"],
          ["features", "Rasgos"],
        ].map(([id, label]) => (
          <Link
            key={id}
            href={`/admin/reglas?tab=${id}${system ? `&system=${system}` : ""}`}
            className={`quiet-tab ${tab === id ? "is-active" : ""}`}
            aria-current={tab === id ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <nav className="quiet-tabs mb-4" aria-label="Sistema">
        <Link href={`/admin/reglas?tab=${tab}`} className={`quiet-tab ${!system ? "is-active" : ""}`} aria-current={!system ? "page" : undefined}>
          Todos
        </Link>
        <Link
          href={`/admin/reglas?tab=${tab}&system=aventuras`}
          className={`quiet-tab ${system === "aventuras" ? "is-active" : ""}`}
          aria-current={system === "aventuras" ? "page" : undefined}
        >
          Aventuras
        </Link>
        <Link
          href={`/admin/reglas?tab=${tab}&system=cronicas`}
          className={`quiet-tab ${system === "cronicas" ? "is-active" : ""}`}
          aria-current={system === "cronicas" ? "page" : undefined}
        >
          Crónicas
        </Link>
      </nav>

      <form className="mb-4">
        <input type="hidden" name="tab" value={tab} />
        {system && <input type="hidden" name="system" value={system} />}
        <input className="input" name="q" defaultValue={sp.q} placeholder="Buscar…" />
      </form>

      <Panel>
        {rows.length === 0 && (
          <p className="text-muted">{q ? `Nada coincide con «${sp.q}».` : "Sin filas. Importa desde JSON o crea entradas."}</p>
        )}
        {/* Índice compacto: cada fila abre su editor; las fichas completas viven en la página de detalle. */}
        <ul className="rows">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <Link href={r.href} className={`min-w-0 font-semibold ${r.active ? "text-gold-bright" : "text-muted line-through"}`}>
                {r.name}
              </Link>
              <span className="text-sm text-muted">
                {r.extra}
                {!r.active && " · inactivo"} · <code className="text-xs">{r.id}</code>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
      </div>
      <Panel title="Ficha" className="lg:sticky lg:top-[calc(var(--account-corner-h,52px)+env(safe-area-inset-top,0px)+8px)]">
        <p className="mb-3 text-sm text-muted">
          El listado queda a la izquierda. Abre una fila para editar la ficha completa.
        </p>
        <div className="flex flex-col gap-2">
          <Link href="/admin/reglas/item/nuevo" className="btn btn-sm">
            Nuevo objeto
          </Link>
          <Link href="/admin/reglas/spell/nuevo" className="btn btn-sm">
            Nuevo conjuro
          </Link>
          <Link href="/admin/reglas/class/nuevo" className="btn btn-sm">
            Nueva clase
          </Link>
          <Link href="/admin/reglas/class/nuevo?kind=species" className="btn btn-sm">
            Nueva especie
          </Link>
          <Link href="/admin/reglas/feature/nuevo" className="btn btn-sm">
            Nuevo rasgo
          </Link>
        </div>
        {rows[0] && (
          <p className="mt-4 text-sm">
            Primera coincidencia:{" "}
            <Link href={rows[0].href} className="text-gold">
              {rows[0].name}
            </Link>
          </p>
        )}
      </Panel>
      </div>
    </div>
  );
}
