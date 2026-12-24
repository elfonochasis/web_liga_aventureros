import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import type {
  Adventure,
  AdventureAssignment,
  AdventureVariant,
  League,
  LeagueEquipmentPack,
} from "@/lib/types";
import { Flash, Panel, Skulls } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AdminNav } from "@/components/AdminNav";
import { SectionTabs } from "@/components/SectionTabs";
import { LeagueFormFields } from "@/components/LeagueForm";
import { CatalogMultiPicker } from "@/components/CatalogMultiPicker";
import { PackItemsEditor } from "@/components/PackItemsEditor";
import { RewardsEditor } from "@/components/RewardsEditor";
import { AdventureMapPicker } from "@/components/AdventureMapPicker";
import { deleteAdventure, deleteLeague, dispatchAdventure, saveAdventure, updateLeague } from "../../actions";
import { setPackActive, upsertEquipmentPack } from "./packs/actions";
import {
  deleteAdventureVariant,
  setVariantActive,
  upsertAdventureVariant,
} from "./variants/actions";
import { applyPackPresetToLeague, saveLeagueAsPreset } from "../../presets/actions";
import { fmtDate } from "@/lib/format";
import { getClasses, resolveGameSystem } from "@/lib/rules";

export const metadata: Metadata = { title: "Editar liga · Administración" };

function AdventureFields({ a, nextIndex }: { a?: Adventure; nextIndex: number }) {
  return (
    <div className="grid gap-3 md:grid-cols-6">
      <label className="field md:col-span-4"><span>Título</span><input className="input" name="title" required defaultValue={a?.title ?? ""} /></label>
      <label className="field"><span>Orden</span><input className="input" type="number" name="order_index" defaultValue={a?.order_index ?? nextIndex} /></label>
      <label className="field">
        <span>Dificultad</span>
        <select className="input" name="difficulty" defaultValue={a?.difficulty ?? 2}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{"☠".repeat(n)}</option>)}
        </select>
      </label>
      <label className="field md:col-span-2"><span>Nivel recomendado</span><input className="input" name="recommended_level" defaultValue={a?.recommended_level ?? ""} /></label>
      <label className="field md:col-span-2"><span>Disponible desde</span><input className="input" type="date" name="available_from" defaultValue={a?.available_from ?? ""} /></label>
      <label className="field md:col-span-2"><span>Disponible hasta</span><input className="input" type="date" name="available_until" defaultValue={a?.available_until ?? ""} /></label>
      <label className="field md:col-span-2">
        <span>Estado</span>
        <select className="input" name="status" defaultValue={a?.status ?? "publicada"}>
          <option value="borrador">Borrador</option>
          <option value="publicada">Publicada</option>
          <option value="archivada">Archivada</option>
        </select>
      </label>
      <label className="field">
        <span>× puntos</span>
        <input className="input" type="number" step="0.1" min={0} name="points_multiplier" defaultValue={a?.points_multiplier ?? 1} />
        <small>Multiplica la gesta en la clasificación.</small>
      </label>
      <label className="field"><span>Sesiones est.</span><input className="input" type="number" min={1} name="estimated_sessions" defaultValue={a?.estimated_sessions ?? ""} /></label>
      <label className="field md:col-span-4"><span>Etiquetas (coma)</span><input className="input" name="tags" defaultValue={(a?.tags ?? []).join(", ")} placeholder="hexcrawl, urbano…" /></label>
      <label className="field md:col-span-6"><span>Gancho / resumen (público)</span><input className="input" name="summary" defaultValue={a?.summary ?? ""} /></label>
      <label className="field md:col-span-6"><span>Descripción</span><textarea className="input" name="description" rows={3} defaultValue={a?.description ?? ""} /></label>
      <label className="field md:col-span-6">
        <span>Brief para jugadores (compañías despachadas)</span>
        <textarea
          className="input"
          name="player_brief"
          rows={2}
          defaultValue={a?.player_brief ?? ""}
          placeholder="Solo título + este texto verán los jugadores."
        />
      </label>
      <label className="field md:col-span-6">
        <span>Briefing base de mesa (Directores; las variantes pueden sobrescribirlo)</span>
        <textarea className="input" name="briefing" rows={4} defaultValue={a?.briefing ?? ""} placeholder="Notas de DJ, secretos…" />
      </label>
      <label className="field md:col-span-6">
        <span>Notas internas (Consejo / director)</span>
        <textarea className="input" name="director_notes" rows={2} defaultValue={a?.director_notes ?? ""} />
      </label>
      <AdventureMapPicker mapX={a?.map_x} mapY={a?.map_y} mapLabel={a?.map_label} />
      <label className="field md:col-span-3">
        <span>PDF externo (URL)</span>
        <input className="input" type="url" name="pdf_url" defaultValue={a?.pdf_url ?? ""} placeholder="https://…" />
      </label>
      <label className="field md:col-span-3">
        <span>Subir PDF de la aventura</span>
        <input className="input" type="file" name="pdf_file" accept="application/pdf" />
        {a?.pdf_path && <small className="text-muted">Hay un PDF en el archivo del Consejo.</small>}
      </label>
    </div>
  );
}

export default async function AdminLeaguePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], `/admin/ligas/${id}`);
  const { data } = await supabase.from("leagues").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const league = data as League;
  const system = league.game_system === "cronicas" ? "cronicas" : "aventuras";
  const [
    { data: adv },
    { data: assigns },
    { count: enrolled },
    { data: packRows },
    { data: catalog },
    { data: variantRows },
    { data: enrolledGroups },
    { data: packPresetRows },
  ] = await Promise.all([
    supabase.from("adventures").select("*").eq("league_id", id).order("order_index"),
    supabase.from("adventure_assignments").select("*, groups(name)").eq("league_id", id).order("assigned_at", { ascending: false }),
    supabase.from("league_entries").select("id", { count: "exact", head: true }).eq("league_id", id).eq("status", "aprobada"),
    supabase.from("league_equipment_packs").select("*").eq("league_id", id).order("sort_index").order("name"),
    supabase.from("rule_items").select("id, name, kind, cost").eq("game_system", system).eq("active", true).order("name").limit(300),
    supabase.from("adventure_variants").select("*").order("sort_index").order("name"),
    supabase
      .from("league_entries")
      .select("group_id, groups(id, name)")
      .eq("league_id", id)
      .eq("status", "aprobada"),
    supabase
      .from("equipment_pack_presets")
      .select("id, name, game_system, gold")
      .eq("active", true)
      .eq("game_system", system)
      .order("sort_index")
      .order("name"),
  ]);
  const adventures = (adv ?? []) as Adventure[];
  const assignments = (assigns ?? []) as (AdventureAssignment & { groups: { name: string } | null })[];
  const packs = (packRows ?? []) as LeagueEquipmentPack[];
  const allVariants = (variantRows ?? []) as AdventureVariant[];
  const packPresets = (packPresetRows ?? []) as { id: string; name: string; gold: number }[];
  const groupsOk = (enrolledGroups ?? [])
    .map((e) => e.groups as unknown as { id: string; name: string } | null)
    .filter(Boolean) as { id: string; name: string }[];
  const nextIndex = (adventures.at(-1)?.order_index ?? 0) + 1;
  const byAdventure = new Map<string, typeof assignments>();
  for (const a of assignments) {
    const list = byAdventure.get(a.adventure_id) ?? [];
    list.push(a);
    byAdventure.set(a.adventure_id, list);
  }
  const variantsByAdv = new Map<string, AdventureVariant[]>();
  for (const v of allVariants) {
    if (!adventures.some((a) => a.id === v.adventure_id)) continue;
    const list = variantsByAdv.get(v.adventure_id) ?? [];
    list.push(v);
    variantsByAdv.set(v.adventure_id, list);
  }

  return (
    <div className="page-shell mx-auto max-w-7xl px-4 py-6">
      <AdminNav current="/admin/ligas" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-epic text-3xl md:text-4xl">{league.name}</h1>
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/ligas/${league.id}/stats`} className="btn btn-sm">Estadísticas</Link>
          <Link href={`/admin/ligas/${league.id}/tienda`} className="btn btn-sm">Tienda</Link>
          <Link href={`/ligas/${league.slug}`} className="btn btn-ghost btn-sm">Ver página pública</Link>
        </div>
      </div>
      <Flash ok={sp.ok} err={sp.err} />
      {sp.ok?.startsWith("Liga creada") && (
        <Panel title="Siguientes pasos" className="mb-6" icon="treasure-map">
          <p className="mb-3 text-sm text-bone">La convocatoria está abierta en el Consejo. Completa el hub antes de publicar:</p>
          <ul className="flex flex-col gap-2 text-sm">
            <li>
              <a href="#aventuras" className="text-gold">
                Añadir aventuras y despachar misiones
              </a>
            </li>
            <li>
              <a href="#packs" className="text-gold">
                Configurar packs de equipo inicial
              </a>
              {league.equipment_mode === "packs" ? " (obligatorio en modo «solo packs»)" : ""}
            </li>
            <li>
              <Link href={`/admin/ligas/${league.id}/tienda`} className="text-gold">
                Revisar tienda de la liga
              </Link>
            </li>
            <li>
              <Link href={`/ligas/${league.slug}`} className="text-gold">
                Vista previa pública
              </Link>
            </li>
          </ul>
        </Panel>
      )}
      <p className="mb-6 text-sm text-muted">
        {league.format === "oneshot" ? "Liga one-shot · " : "Temporada · "}
        {enrolled ?? 0} compañí{(enrolled ?? 0) === 1 ? "a" : "as"} admitidas.
        {league.format === "oneshot" && adventures.length === 0 && " Crea la misión única abajo."}
      </p>

      {/* Índice fijo: la página es larga (edicto + packs + aventuras); saltar sin hacer scroll a ciegas. */}
      <nav className="page-index" aria-label="Secciones de la liga">
        <a href="#edicto" className="btn btn-ghost btn-sm">Edicto</a>
        <a href="#packs" className="btn btn-ghost btn-sm">Packs</a>
        <a href="#aventuras" className="btn btn-ghost btn-sm">Aventuras ({adventures.length})</a>
        <a href="#peligro" className="btn btn-ghost btn-sm">Zona de peligro</a>
      </nav>

      <SectionTabs
        label="Secciones de la liga"
        tabs={[
          {
            id: "edicto",
            label: "Edicto",
            content: (
              <>
      <Panel title="Edicto de la liga" icon="scroll-unfurled" helpKey="admin_ligas">
        <details className="fold" open={league.status === "borrador"}>
          <summary className="fold__summary">
            <span className="text-sm text-muted">
              Reglas, pautas de forja, puntuación, fechas y tienda. Estado:{" "}
              <span className="text-gold">{league.status === "borrador" ? "en preparación" : "convocada"}</span>.
            </span>
            <span className="btn btn-ghost btn-sm shrink-0" aria-hidden>Editar</span>
          </summary>
        <form action={updateLeague} className="mt-4 flex flex-col gap-6">
          <input type="hidden" name="league_id" value={league.id} />
          <LeagueFormFields league={league} />
          <div className="text-right"><SubmitButton>Guardar liga</SubmitButton></div>
        </form>
        <form action={saveLeagueAsPreset} className="mt-4 flex flex-wrap items-end gap-2 border-t border-gold-dark/40 pt-4">
          <input type="hidden" name="league_id" value={league.id} />
          <label className="field min-w-[12rem] flex-1">
            <span>Guardar como preset</span>
            <input className="input" name="preset_name" placeholder={`Plantilla · ${league.name}`} required />
          </label>
          <label className="field min-w-[12rem] flex-1">
            <span>Descripción</span>
            <input className="input" name="preset_description" placeholder="Opcional" />
          </label>
          <SubmitButton className="btn-sm" variant="btn-ghost">Guardar preset</SubmitButton>
        </form>
        </details>
      </Panel>

              </>
            ),
          },
          {
            id: "packs",
            label: "Packs",
            content: (
              <>
      <Panel title="Packs de equipo inicial" icon="open-treasure-chest" helpKey="admin_packs">
        <p className="mb-4 text-sm text-muted">
          Modo actual: <span className="text-gold">{league.equipment_mode === "packs" ? "solo packs" : "compra libre"}</span>.
          Si eliges «solo packs» en el edicto, la forja obliga a uno de estos.
          Arrastra del catálogo, reordena y ajusta cantidades — sin JSON.
        </p>
        {packPresets.length > 0 && (
          <form action={applyPackPresetToLeague} className="mb-4 flex flex-wrap items-end gap-2 border border-dashed border-gold-dark/50 p-3">
            <input type="hidden" name="league_id" value={league.id} />
            <label className="field min-w-[14rem] flex-1">
              <span>Aplicar kit preset</span>
              <select className="input" name="preset_id" required defaultValue="">
                <option value="">— Elegir —</option>
                {packPresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.gold} mo)
                  </option>
                ))}
              </select>
            </label>
            <SubmitButton className="btn-sm">Añadir pack desde preset</SubmitButton>
          </form>
        )}
        <ul className="mb-6 flex flex-col gap-4">
          {packs.map((p) => (
            <li key={p.id} className="border border-stone-light p-3">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2">
                  <span className="font-heading text-gold-bright">
                    {p.name}
                    {!p.active && " · inactivo"}
                  </span>
                  <span className="text-sm text-muted">
                    {p.gold} mo · {(p.items ?? []).length} objetos
                    {p.class_ids?.length
                      ? ` · clases: ${p.class_ids
                          .map((cid) => getClasses(resolveGameSystem(league.game_system)).find((c) => c.id === cid)?.name ?? cid)
                          .join(", ")}`
                      : " · todas las clases"}
                  </span>
                </summary>
                <form action={upsertEquipmentPack} className="mt-4 grid gap-3 md:grid-cols-2">
                  <input type="hidden" name="league_id" value={league.id} />
                  <input type="hidden" name="pack_id" value={p.id} />
                  <input type="hidden" name="sort_index" value={p.sort_index} />
                  <label className="field md:col-span-2">
                    <span>Nombre</span>
                    <input className="input" name="name" required defaultValue={p.name} />
                  </label>
                  <label className="field">
                    <span>Oro restante</span>
                    <input className="input" type="number" name="gold" defaultValue={p.gold} min={0} />
                  </label>
                  <CatalogMultiPicker
                    name="class_ids"
                    label="Clases del pack (vacío = todas)"
                    options={getClasses(resolveGameSystem(league.game_system)).map((c) => ({
                      id: c.id,
                      label: c.name,
                    }))}
                    defaultSelected={p.class_ids ?? []}
                  />
                  <label className="field md:col-span-2">
                    <span>Descripción</span>
                    <textarea className="input" name="description" rows={2} defaultValue={p.description ?? ""} />
                  </label>
                  <PackItemsEditor
                    catalog={(catalog ?? []).map((c) => ({
                      id: c.id,
                      name: c.name,
                      kind: c.kind,
                      cost: c.cost,
                    }))}
                    defaultItems={p.items ?? []}
                  />
                  <div className="md:col-span-2 flex flex-wrap justify-end gap-2">
                    <SubmitButton className="btn-sm">Guardar pack</SubmitButton>
                  </div>
                </form>
                <form action={setPackActive} className="mt-2">
                  <input type="hidden" name="league_id" value={league.id} />
                  <input type="hidden" name="pack_id" value={p.id} />
                  <input type="hidden" name="active" value={p.active ? "false" : "true"} />
                  <SubmitButton className="btn-ghost btn-sm">{p.active ? "Desactivar" : "Activar"}</SubmitButton>
                </form>
              </details>
            </li>
          ))}
        </ul>
        <form action={upsertEquipmentPack} className="grid gap-3 border border-gold-dark/40 p-4 md:grid-cols-2">
          <input type="hidden" name="league_id" value={league.id} />
          <label className="field md:col-span-2">
            <span>Nuevo pack — nombre</span>
            <input className="input" name="name" required />
          </label>
          <label className="field">
            <span>Oro restante</span>
            <input className="input" type="number" name="gold" defaultValue={0} min={0} />
          </label>
          <CatalogMultiPicker
            name="class_ids"
            label="Clases del pack (vacío = todas)"
            options={getClasses(resolveGameSystem(league.game_system)).map((c) => ({
              id: c.id,
              label: c.name,
            }))}
          />
          <label className="field md:col-span-2">
            <span>Descripción</span>
            <textarea className="input" name="description" rows={2} />
          </label>
          <PackItemsEditor
            catalog={(catalog ?? []).map((c) => ({
              id: c.id,
              name: c.name,
              kind: c.kind,
              cost: c.cost,
            }))}
          />
          <div className="md:col-span-2 text-right">
            <SubmitButton>Crear pack</SubmitButton>
          </div>
        </form>
      </Panel>

              </>
            ),
          },
          {
            id: "aventuras",
            label: "Aventuras",
            content: (
              <>
      <Panel title="Aventuras y despacho" icon="treasure-map">
        <div className="flex flex-col gap-6">
          {adventures.map((a) => {
            const sent = byAdventure.get(a.id) ?? [];
            return (
              <details key={a.id} className="border border-gold-dark/50 bg-black/25 p-4">
                <summary className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="font-heading text-gold-bright">
                    {a.order_index}. {a.title}
                    <span className="ml-2 text-sm text-muted">({a.status} · {sent.length} despachos)</span>
                  </span>
                  <Skulls n={a.difficulty} />
                </summary>
                <form action={saveAdventure} className="mt-4 flex flex-col gap-4" encType="multipart/form-data">
                  <input type="hidden" name="league_id" value={league.id} />
                  <input type="hidden" name="adventure_id" value={a.id} />
                  <AdventureFields a={a} nextIndex={nextIndex} />
                  <div className="text-right"><SubmitButton className="btn-sm">Guardar aventura</SubmitButton></div>
                </form>

                {/* Variantes con recompensas estructuradas */}
                <div className="mt-4 border-t border-gold-dark/40 pt-4">
                  <p className="label mb-2">Variantes de misión</p>
                  {(variantsByAdv.get(a.id) ?? []).map((v) => (
                    <details key={v.id} className="mb-3 border border-stone-light p-3">
                      <summary className="cursor-pointer font-heading text-gold">
                        {v.name}
                        {!v.active && <span className="ml-2 text-sm text-muted">(inactiva)</span>}
                      </summary>
                      <form action={upsertAdventureVariant} className="mt-3 grid gap-3 md:grid-cols-2">
                        <input type="hidden" name="league_id" value={league.id} />
                        <input type="hidden" name="adventure_id" value={a.id} />
                        <input type="hidden" name="variant_id" value={v.id} />
                        <label className="field"><span>Nombre</span><input className="input" name="name" defaultValue={v.name} required /></label>
                        <label className="field"><span>Orden</span><input className="input" type="number" name="sort_index" defaultValue={v.sort_index} /></label>
                        <label className="field md:col-span-2"><span>Briefing DJ</span><textarea className="input" name="briefing" rows={3} defaultValue={v.briefing ?? ""} /></label>
                        <RewardsEditor
                          catalog={(catalog ?? []).map((c) => ({
                            id: c.id,
                            name: c.name,
                            kind: c.kind,
                            cost: c.cost,
                          }))}
                          defaultRewards={v.rewards ?? []}
                        />
                        <label className="field md:col-span-2"><span>Notas de recompensa (markdown)</span><textarea className="input" name="rewards_notes" rows={2} defaultValue={v.rewards_notes ?? ""} /></label>
                        <label className="field md:col-span-2"><span>Notas DJ</span><textarea className="input" name="director_notes" rows={2} defaultValue={v.director_notes ?? ""} /></label>
                        <label className="field md:col-span-2"><span>PDF URL</span><input className="input" name="pdf_url" type="url" defaultValue={v.pdf_url ?? ""} /></label>
                        <div className="md:col-span-2 flex flex-wrap gap-2">
                          <SubmitButton className="btn-sm">Guardar variante</SubmitButton>
                        </div>
                      </form>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <form action={setVariantActive}>
                          <input type="hidden" name="league_id" value={league.id} />
                          <input type="hidden" name="variant_id" value={v.id} />
                          <input type="hidden" name="active" value={v.active ? "false" : "true"} />
                          <SubmitButton variant="btn-ghost" className="btn-sm">{v.active ? "Desactivar" : "Activar"}</SubmitButton>
                        </form>
                        <form action={deleteAdventureVariant}>
                          <input type="hidden" name="league_id" value={league.id} />
                          <input type="hidden" name="variant_id" value={v.id} />
                          <SubmitButton variant="btn-blood" className="btn-sm">Eliminar</SubmitButton>
                        </form>
                      </div>
                    </details>
                  ))}
                  <form action={upsertAdventureVariant} className="mt-2 grid gap-3 border border-dashed border-gold-dark p-3 md:grid-cols-2">
                    <input type="hidden" name="league_id" value={league.id} />
                    <input type="hidden" name="adventure_id" value={a.id} />
                    <label className="field"><span>Nueva variante</span><input className="input" name="name" required placeholder="Variante A" /></label>
                    <label className="field"><span>Orden</span><input className="input" type="number" name="sort_index" defaultValue={(variantsByAdv.get(a.id)?.length ?? 0) + 1} /></label>
                    <label className="field md:col-span-2"><span>Briefing DJ</span><textarea className="input" name="briefing" rows={2} /></label>
                    <RewardsEditor
                      catalog={(catalog ?? []).map((c) => ({
                        id: c.id,
                        name: c.name,
                        kind: c.kind,
                        cost: c.cost,
                      }))}
                      defaultRewards={[{ kind: "gold", amount: 25 }]}
                    />
                    <label className="field md:col-span-2"><span>Notas recompensa</span><textarea className="input" name="rewards_notes" rows={1} /></label>
                    <div className="md:col-span-2 text-right"><SubmitButton className="btn-sm">Añadir variante</SubmitButton></div>
                  </form>
                </div>

                <form action={dispatchAdventure} className="mt-4 flex flex-col gap-3 border-t border-gold-dark/40 pt-4">
                  <input type="hidden" name="league_id" value={league.id} />
                  <input type="hidden" name="adventure_id" value={a.id} />
                  <p className="text-sm text-muted">Compañías admitidas (vacío = todas)</p>
                  <div className="flex flex-wrap gap-3">
                    {groupsOk.map((g) => (
                      <label key={g.id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="group_ids" value={g.id} className="check" defaultChecked />
                        {g.name}
                      </label>
                    ))}
                    {groupsOk.length === 0 && <p className="text-sm text-muted">No hay compañías admitidas.</p>}
                  </div>
                  <label className="field max-w-xs">
                    <span>Reparto de variantes</span>
                    <select className="input" name="variant_mode" defaultValue="random">
                      <option value="random">Al azar</option>
                      <option value="manual">Manual por compañía</option>
                    </select>
                  </label>
                  {(variantsByAdv.get(a.id) ?? []).filter((v) => v.active).length > 0 && (
                    <div className="grid gap-2 md:grid-cols-2">
                      {groupsOk.map((g) => (
                        <label key={`v-${g.id}`} className="field">
                          <span>Variante → {g.name}</span>
                          <select className="input" name={`variant_for_${g.id}`} defaultValue="">
                            <option value="">— Auto / ciclo —</option>
                            {(variantsByAdv.get(a.id) ?? [])
                              .filter((v) => v.active)
                              .map((v) => (
                                <option key={v.id} value={v.id}>{v.name}</option>
                              ))}
                          </select>
                        </label>
                      ))}
                    </div>
                  )}
                  <label className="field">
                    <span>Nota al despachar (opcional)</span>
                    <input className="input" name="notes" placeholder="Plazo sugerido, canal de dudas…" />
                  </label>
                  <div>
                    <SubmitButton variant="btn-mana" className="btn-sm" pendingText="Enviando…">
                      Despachar misión
                    </SubmitButton>
                  </div>
                </form>
                {sent.length > 0 && (
                  <ul className="mt-3 text-sm text-muted">
                    {sent.map((s) => (
                      <li key={s.id}>
                        {s.groups?.name ?? "Compañía"} · {s.status}
                        {s.variant_id ? ` · var ${s.variant_id.slice(0, 8)}` : ""} · {fmtDate(s.assigned_at)}
                      </li>
                    ))}
                  </ul>
                )}
                <form action={deleteAdventure} className="mt-2 text-right">
                  <input type="hidden" name="league_id" value={league.id} />
                  <input type="hidden" name="adventure_id" value={a.id} />
                  <SubmitButton variant="btn-ghost" className="btn-sm">Eliminar aventura</SubmitButton>
                </form>
              </details>
            );
          })}
          <div className="border border-dashed border-gold-dark p-4">
            <h3 className="label mb-3">Nueva aventura</h3>
            <form action={saveAdventure} className="flex flex-col gap-4" encType="multipart/form-data">
              <input type="hidden" name="league_id" value={league.id} />
              <AdventureFields nextIndex={nextIndex} />
              <div className="text-right"><SubmitButton variant="btn-blood" className="btn-sm">Publicar aventura</SubmitButton></div>
            </form>
          </div>
        </div>
      </Panel>

              </>
            ),
          },
        ]}
      />
      <Panel title="Zona de peligro" icon="skull-crossed-bones" id="peligro">
        <form action={deleteLeague} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="league_id" value={league.id} />
          <label className="field flex-1">
            <span>Escribe BORRAR para eliminar la liga con todas sus aventuras, inscripciones e informes</span>
            <input className="input" name="confirm" autoComplete="off" />
          </label>
          <SubmitButton variant="btn-blood">Eliminar liga</SubmitButton>
        </form>
      </Panel>
    </div>
  );
}
