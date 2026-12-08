import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient } from "@/lib/supabase/server";
import { setRuleActive, upsertRuleClass, upsertRuleSpecies } from "../../actions";
import type { ClassDef, SpeciesDef } from "@/lib/rules";

export const metadata: Metadata = { title: "Clase / Especie · Reglas" };

export default async function AdminRuleClassPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string; kind?: string; new?: string }>;
}) {
  await requireRole(["admin"], "/admin");
  const { id } = await params;
  const sp = await searchParams;
  const isSpecies = sp.kind === "species";
  const isNew = id === "nuevo" || sp.new === "1";
  const table = isSpecies ? "rule_species" : "rule_classes";
  const supabase = await createClient();
  const { data } = isNew
    ? { data: null }
    : await supabase.from(table).select("*").eq("id", id).maybeSingle();
  if (!isNew && !data) notFound();
  const row = (data ?? {
    id: "",
    game_system: "aventuras",
    name: "",
    data: {},
    image_url: null,
    active: true,
  }) as {
    id: string;
    game_system: string;
    name: string;
    data: Record<string, unknown>;
    image_url: string | null;
    active: boolean;
  };
  const back = `/admin/reglas/class/${isNew ? "nuevo" : id}${isSpecies ? "?kind=species" : ""}`;
  const cls = row.data as Partial<ClassDef>;
  const spc = row.data as Partial<SpeciesDef>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <AdminNav current="/admin/reglas" />
      <Link href={`/admin/reglas?tab=${isSpecies ? "species" : "classes"}`} className="btn btn-ghost btn-sm mb-6">
        ← Catálogo
      </Link>
      <PageHeading
        title={isNew ? (isSpecies ? "Nueva especie" : "Nueva clase") : row.name}
        subtitle={`${isSpecies ? "Especie" : "Clase"} · ${row.id || "nuevo"}`}
        icon="horned-helm"
      />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel>
        {isSpecies ? (
          <form action={upsertRuleSpecies} className="flex flex-col gap-3">
            <input type="hidden" name="back" value={back} />
            <label className="field">
              <span>Id</span>
              <input className="input" name="id" required defaultValue={row.id} readOnly={!isNew} />
            </label>
            <label className="field">
              <span>Sistema</span>
              <select className="input" name="game_system" defaultValue={row.game_system}>
                <option value="aventuras">Aventuras</option>
                <option value="cronicas">Crónicas</option>
              </select>
            </label>
            <label className="field">
              <span>Nombre</span>
              <input className="input" name="name" required defaultValue={row.name} />
            </label>
            <label className="field">
              <span>Tamaño</span>
              <input className="input" name="size" defaultValue={spc.size ?? ""} />
            </label>
            <label className="field">
              <span>Movimiento (m)</span>
              <input className="input" type="number" name="movement" defaultValue={spc.movement ?? ""} />
            </label>
            <label className="field">
              <span>Idiomas (coma)</span>
              <input className="input" name="languages" defaultValue={(spc.languages ?? []).join(", ")} />
            </label>
            <label className="field">
              <span>Notas</span>
              <textarea className="input" name="notes" rows={3} defaultValue={spc.notes ?? ""} />
            </label>
            <label className="field">
              <span>Rasgos (uno por línea)</span>
              <textarea className="input" name="traits_text" rows={5} defaultValue={(spc.traits ?? []).join("\n")} />
            </label>
            <label className="field">
              <span>Bonificadores de habilidad (uno por línea)</span>
              <textarea className="input" name="skill_notes" rows={3} defaultValue={(spc.skillNotes ?? []).join("\n")} />
            </label>
            <label className="field">
              <span>JSON avanzado (opcional)</span>
              <textarea className="input font-mono text-sm" name="data_json" rows={6} defaultValue="" placeholder="{}" />
            </label>
            <SubmitButton>Guardar especie</SubmitButton>
          </form>
        ) : (
          <form action={upsertRuleClass} className="flex flex-col gap-3">
            <input type="hidden" name="back" value={back} />
            <label className="field">
              <span>Id</span>
              <input className="input" name="id" required defaultValue={row.id} readOnly={!isNew} />
            </label>
            <label className="field">
              <span>Sistema</span>
              <select className="input" name="game_system" defaultValue={row.game_system}>
                <option value="aventuras">Aventuras</option>
                <option value="cronicas">Crónicas</option>
              </select>
            </label>
            <label className="field">
              <span>Nombre</span>
              <input className="input" name="name" required defaultValue={row.name} />
            </label>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="field">
                <span>Dado de golpe</span>
                <input className="input" type="number" name="hit_die" defaultValue={cls.hitDie ?? 8} />
              </label>
              <label className="field">
                <span>Nivel máx.</span>
                <input className="input" type="number" name="max_level" defaultValue={cls.maxLevel ?? ""} />
              </label>
              <label className="field">
                <span>Oro inicial (dados)</span>
                <input className="input" name="starting_gold" defaultValue={cls.startingGoldDice ?? ""} />
              </label>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="field">
                <span>Armas</span>
                <select className="input" name="weapon_mode" defaultValue={cls.weaponMode ?? "all"}>
                  <option value="all">Cualquiera</option>
                  <option value="none">Ninguna</option>
                  <option value="list">Lista</option>
                </select>
              </label>
              <label className="field">
                <span>Armadura</span>
                <select className="input" name="armor_mode" defaultValue={cls.armorMode ?? "all"}>
                  <option value="all">Cualquiera</option>
                  <option value="none">Ninguna</option>
                  <option value="list">Lista</option>
                </select>
              </label>
            </div>
            <label className="field">
              <span>Armas (lista ;)</span>
              <input className="input" name="weapons" defaultValue={(cls.weapons ?? []).join("; ")} />
            </label>
            <label className="field">
              <span>Armaduras (lista ;)</span>
              <input className="input" name="armor" defaultValue={(cls.armor ?? []).join("; ")} />
            </label>
            <label className="field">
              <span>Listas de conjuros (coma)</span>
              <input className="input" name="spell_lists" defaultValue={(cls.spellLists ?? []).join(", ")} />
            </label>
            <label className="field">
              <span>Tabla XP (coma, desde nivel 1=0)</span>
              <input className="input" name="xp_table" defaultValue={(cls.xpTable ?? []).join(", ")} />
            </label>
            <label className="field flex items-center gap-2">
              <input type="checkbox" name="race_as_class" value="1" defaultChecked={!!cls.raceAsClass} />
              <span>Raza-como-clase</span>
            </label>
            <label className="field">
              <span>Notas</span>
              <textarea className="input" name="notes" rows={2} defaultValue={cls.notes ?? ""} />
            </label>
            <label className="field">
              <span>Rasgos / habilidades (uno por línea)</span>
              <textarea className="input" name="features_text" rows={6} defaultValue={(cls.features ?? []).join("\n")} />
            </label>
            <label className="field">
              <span>JSON avanzado (opcional, fusiona)</span>
              <textarea className="input font-mono text-sm" name="data_json" rows={4} defaultValue="" />
            </label>
            <SubmitButton>Guardar clase</SubmitButton>
          </form>
        )}
        {!isNew && (
          <form action={setRuleActive} className="mt-4">
            <input type="hidden" name="table" value={table} />
            <input type="hidden" name="id" value={row.id} />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="active" value={row.active ? "false" : "true"} />
            <SubmitButton className="btn-ghost">{row.active ? "Desactivar" : "Activar"}</SubmitButton>
          </form>
        )}
      </Panel>
    </div>
  );
}
