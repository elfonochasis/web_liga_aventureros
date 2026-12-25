import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { loadLeagueRuleOptions } from "@/lib/rules/db";
import { AdminNav } from "@/components/AdminNav";
import { QuietTabs } from "@/components/QuietTabs";
import { Flash, Empty, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { LeagueFormFields } from "@/components/LeagueForm";
import { deleteLeaguePreset, upsertLeaguePreset } from "../actions";
import type { League } from "@/lib/types";

export const metadata: Metadata = { title: "Plantillas de liga · Presets" };

type PresetRow = {
  id: string;
  name: string;
  description: string | null;
  game_system: string;
  payload: Record<string, unknown>;
  is_system: boolean;
  active: boolean;
  sort_index: number;
};

function presetLeague(p: PresetRow): Partial<League> {
  const payload = p.payload ?? {};
  return {
    ...payload,
    game_system: (payload.game_system as string) || p.game_system,
  } as Partial<League>;
}

export default async function AdminLeaguePresetsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; system?: string }>;
}) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin/presets/ligas");
  const system = sp.system === "cronicas" ? "cronicas" : "aventuras";
  const back = `/admin/presets/ligas?system=${system}`;

  const [{ data: presets }, ruleOptions] = await Promise.all([
    supabase
      .from("league_presets")
      .select("id, name, description, game_system, payload, is_system, active, sort_index")
      .order("game_system")
      .order("sort_index")
      .order("name"),
    loadLeagueRuleOptions(),
  ]);

  const rows = (presets ?? []) as PresetRow[];

  return (
    <div className="page-shell mx-auto max-w-6xl px-4 py-6">
      <AdminNav current="/admin/ligas" />
      <div className="mb-6 flex flex-wrap gap-3 text-sm">
        <Link href="/admin/ligas" className="btn btn-ghost btn-sm">
          ← Ligas
        </Link>
        <Link href="/admin/presets/packs" className="text-gold">
          Kits de equipo
        </Link>
      </div>
      <PageHeading
        title="Plantillas de liga"
        subtitle="Presets reutilizables al convocar temporadas y one-shots"
        icon="knight-banner"
        helpKey="admin_ligas"
      />
      <Flash ok={sp.ok} err={sp.err} />

      <Panel title="Plantillas existentes" className="mb-8">
        {rows.length === 0 && <Empty>Aún no hay plantillas (o falta la migración).</Empty>}
        <ul className="flex flex-col gap-4">
          {rows.map((p) => (
            <li key={p.id} className="border-b border-stone-light pb-3">
              <details className="group">
                <summary className="cursor-pointer list-none">
                  <p className="font-heading text-gold-bright">
                    {p.name}
                    {p.is_system && <span className="text-sm font-normal text-muted"> · sistema</span>}
                    {!p.active && <span className="text-sm font-normal text-muted"> · inactivo</span>}
                  </p>
                  <p className="text-sm text-muted">
                    {p.game_system === "cronicas" ? "Crónicas" : "Aventuras"} · orden {p.sort_index}
                  </p>
                  {p.description && <p className="text-sm text-bone">{p.description}</p>}
                  <span className="text-xs text-gold group-open:hidden">Editar ▾</span>
                </summary>
                <form action={upsertLeaguePreset} className="mt-4 flex flex-col gap-4 border-t border-gold-dark/30 pt-4">
                  <input type="hidden" name="back" value={back} />
                  <input type="hidden" name="preset_id" value={p.id} />
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="field md:col-span-2">
                      <span>Nombre de la plantilla</span>
                      <input className="input" name="name" required defaultValue={p.name} />
                    </label>
                    <label className="field md:col-span-2">
                      <span>Descripción</span>
                      <textarea className="input" name="description" rows={2} defaultValue={p.description ?? ""} />
                    </label>
                    <label className="field">
                      <span>Orden</span>
                      <input className="input" type="number" name="sort_index" defaultValue={p.sort_index} />
                    </label>
                    <label className="field flex items-center gap-2 pt-6">
                      <input type="checkbox" name="active" value="true" defaultChecked={p.active} />
                      <span>Activa en el selector de convocatoria</span>
                    </label>
                  </div>
                  <LeagueFormFields mode="preset" league={presetLeague(p)} ruleOptions={ruleOptions} />
                  <div className="text-right">
                    <SubmitButton>Guardar plantilla</SubmitButton>
                  </div>
                </form>
                {!p.is_system && (
                  <form action={deleteLeaguePreset} className="mt-3 flex flex-wrap items-end gap-2">
                    <input type="hidden" name="back" value={back} />
                    <input type="hidden" name="preset_id" value={p.id} />
                    <SubmitButton className="btn-sm btn-ghost" variant="btn-ghost">
                      Eliminar plantilla
                    </SubmitButton>
                  </form>
                )}
              </details>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel
        title={`Nueva plantilla · ${system === "cronicas" ? "Crónicas" : "Aventuras"}`}
      >
        <QuietTabs
          className="mb-4"
          label="Sistema"
          items={[
            { href: "/admin/presets/ligas?system=aventuras", label: "Aventuras", current: system === "aventuras" },
            { href: "/admin/presets/ligas?system=cronicas", label: "Crónicas", current: system === "cronicas" },
          ]}
        />
        <form action={upsertLeaguePreset} className="flex flex-col gap-4">
          <input type="hidden" name="back" value={back} />
          <div className="grid gap-3 md:grid-cols-2">
            <label className="field md:col-span-2">
              <span>Nombre de la plantilla</span>
              <input className="input" name="name" required />
            </label>
            <label className="field md:col-span-2">
              <span>Descripción</span>
              <textarea className="input" name="description" rows={2} />
            </label>
            <label className="field">
              <span>Orden</span>
              <input className="input" type="number" name="sort_index" defaultValue={100} />
            </label>
          </div>
          <LeagueFormFields
            ruleOptions={ruleOptions}
            mode="preset"
            league={{ game_system: system, format: "temporada", equipment_mode: "free", starting_level: 1, max_level: 10 }}
          />
          <div className="text-right">
            <SubmitButton>Crear plantilla</SubmitButton>
          </div>
        </form>
      </Panel>
    </div>
  );
}