import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, Empty, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { PackItemsEditor } from "@/components/PackItemsEditor";
import { CatalogMultiPicker } from "@/components/CatalogMultiPicker";
import { upsertPackPreset } from "../actions";
import { getClasses } from "@/lib/rules";
import type { LeagueEquipmentPackItem } from "@/lib/types";

export const metadata: Metadata = { title: "Kits de equipo · Presets" };

export default async function AdminPackPresetsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; system?: string }>;
}) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin/presets/packs");
  const system = sp.system === "cronicas" ? "cronicas" : "aventuras";

  const [{ data: presets }, { data: catalog }] = await Promise.all([
    supabase
      .from("equipment_pack_presets")
      .select("*")
      .order("game_system")
      .order("sort_index")
      .order("name"),
    supabase
      .from("rule_items")
      .select("id, name, kind, cost")
      .eq("game_system", system)
      .eq("active", true)
      .order("name")
      .limit(400),
  ]);

  const rows = (presets ?? []) as {
    id: string;
    name: string;
    description: string | null;
    game_system: string;
    gold: number;
    items: LeagueEquipmentPackItem[];
    class_ids: string[] | null;
    active: boolean;
  }[];

  const catalogOpts = (catalog ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    kind: c.kind,
    cost: c.cost,
  }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <AdminNav current="/admin/ligas" />
      <div className="mb-6 flex flex-wrap gap-3 text-sm">
        <Link href="/admin/ligas" className="btn btn-ghost btn-sm">
          ← Ligas
        </Link>
        <Link href="/admin/presets/ligas" className="text-gold">
          Plantillas de liga
        </Link>
      </div>
      <PageHeading
        title="Kits de equipo"
        subtitle="Presets reutilizables para packs de liga y forja de héroes"
        icon="backpack"
        helpKey="admin_packs"
      />
      <Flash ok={sp.ok} err={sp.err} />

      <Panel title="Kits existentes" className="mb-8" helpKey="admin_packs">
        {rows.length === 0 && <Empty>Aún no hay kits (o falta la migración).</Empty>}
        <ul className="flex flex-col gap-3">
          {rows.map((p) => (
            <li key={p.id} className="border-b border-stone-light pb-2">
              <p className="font-heading text-gold-bright">
                {p.name}
                {!p.active && " · inactivo"}
              </p>
              <p className="text-sm text-muted">
                {p.game_system === "cronicas" ? "Crónicas" : "Aventuras"} · {p.gold} mo · {(p.items ?? []).length} objetos
              </p>
              {p.description && <p className="text-sm text-bone">{p.description}</p>}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={`Nuevo kit · ${system === "cronicas" ? "Crónicas" : "Aventuras"}`} helpKey="admin_packs">
        <div className="mb-4 flex flex-wrap gap-2">
          <Link href="/admin/presets/packs?system=aventuras" className={`btn btn-sm ${system === "aventuras" ? "" : "btn-ghost"}`}>
            Aventuras
          </Link>
          <Link href="/admin/presets/packs?system=cronicas" className={`btn btn-sm ${system === "cronicas" ? "" : "btn-ghost"}`}>
            Crónicas
          </Link>
        </div>
        <form action={upsertPackPreset} className="grid gap-3 md:grid-cols-2">
          <input type="hidden" name="back" value={`/admin/presets/packs?system=${system}`} />
          <input type="hidden" name="game_system" value={system} />
          <label className="field md:col-span-2">
            <span>Nombre</span>
            <input className="input" name="name" required />
          </label>
          <label className="field">
            <span>Oro restante</span>
            <input className="input" type="number" name="gold" defaultValue={0} min={0} />
          </label>
          <CatalogMultiPicker
            name="class_ids"
            label="Clases (vacío = todas)"
            options={getClasses(system).map((c) => ({ id: c.id, label: c.name }))}
          />
          <label className="field md:col-span-2">
            <span>Descripción</span>
            <textarea className="input" name="description" rows={2} />
          </label>
          <PackItemsEditor catalog={catalogOpts} />
          <div className="md:col-span-2 text-right">
            <SubmitButton>Crear kit</SubmitButton>
          </div>
        </form>
      </Panel>
    </div>
  );
}
