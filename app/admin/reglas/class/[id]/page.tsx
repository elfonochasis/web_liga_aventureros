import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { RuleClassForm, type RuleClassFormDefaults } from "@/components/RuleClassForm";
import { RuleSpeciesForm, type RuleSpeciesFormDefaults } from "@/components/RuleSpeciesForm";
import { createClient } from "@/lib/supabase/server";
import { getBundle, getClasses, type ClassDef, type SpeciesDef } from "@/lib/rules";
import { setRuleActive, upsertRuleClass, upsertRuleSpecies } from "../../actions";

export const metadata: Metadata = { title: "Clase / Especie · Reglas" };

type Row = {
  id: string;
  game_system: string;
  name: string;
  data: Record<string, unknown>;
  image_url: string | null;
  active: boolean;
};

function asStringList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map(String).filter(Boolean);
}

function asNumMap(v: unknown): Partial<Record<"str" | "dex" | "con" | "int" | "wis" | "cha", number>> {
  if (!v || typeof v !== "object") return {};
  const out: Partial<Record<"str" | "dex" | "con" | "int" | "wis" | "cha", number>> = {};
  for (const key of ["str", "dex", "con", "int", "wis", "cha"] as const) {
    const n = (v as Record<string, unknown>)[key];
    if (typeof n === "number" && Number.isFinite(n)) out[key] = n;
  }
  return out;
}

function logicalId(row: Row): string {
  const fromData = typeof row.data.id === "string" ? row.data.id : "";
  if (fromData) return fromData;
  const prefix = `${row.game_system}-`;
  return row.id.startsWith(prefix) ? row.id.slice(prefix.length) : row.id;
}

function classDefaults(row: Row): RuleClassFormDefaults {
  const cls = row.data as Partial<ClassDef>;
  return {
    id: logicalId(row),
    game_system: row.game_system === "cronicas" ? "cronicas" : "aventuras",
    name: row.name,
    hitDie: cls.hitDie ?? 8,
    maxLevel: cls.maxLevel ?? null,
    startingGoldDice: cls.startingGoldDice ?? cls.startingGold?.dice ?? "",
    weaponMode: cls.weaponMode ?? "all",
    armorMode: cls.armorMode ?? "all",
    weapons: asStringList(cls.weapons),
    armor: asStringList(cls.armor),
    weaponTags: asStringList(cls.weaponTags),
    armorTags: asStringList(cls.armorTags),
    spellLists: asStringList(cls.spellLists),
    spellcastingStartLevel: cls.spellcastingStartLevel ?? null,
    xpTable: (cls.xpTable ?? []).map(String),
    raceAsClass: !!cls.raceAsClass,
    notes: cls.notes ?? "",
    image_url: row.image_url ?? "",
    features: asStringList(cls.features),
    progressionLines: (cls.progression ?? [])
      .filter((p) => (p.features?.length ?? 0) > 0 && p.level > 1)
      .map((p) => `${p.level}: ${(p.features ?? []).join("; ")}`),
    primaries: asStringList(cls.primaries),
    minAttrs: asNumMap(cls.minAttrs),
    alignments: asStringList(cls.alignments),
  };
}

function speciesDefaults(row: Row): RuleSpeciesFormDefaults {
  const spc = row.data as Partial<SpeciesDef>;
  const favored = spc.favoredClasses;
  const favoredAll = favored === "todas" || favored == null;
  return {
    id: logicalId(row),
    game_system: row.game_system === "cronicas" ? "cronicas" : "aventuras",
    name: row.name,
    size: spc.size ?? "mediano",
    movement: spc.movement ?? null,
    languages: asStringList(spc.languages),
    notes: spc.notes ?? "",
    image_url: row.image_url ?? "",
    traits: asStringList(spc.traits),
    skillNotes: asStringList(spc.skillNotes),
    modifiers: asNumMap(spc.modifiers),
    favoredClasses: Array.isArray(favored) ? favored : [],
    favoredAll,
  };
}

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
  }) as Row;

  const back = `/admin/reglas/class/${isNew ? "nuevo" : id}${isSpecies ? "?kind=species" : ""}`;

  const alignmentsBySystem = {
    aventuras: getBundle("aventuras").alignments.map((a) => ({ id: a, label: a })),
    cronicas: getBundle("cronicas").alignments.map((a) => ({ id: a, label: a })),
  };
  const classesBySystem = {
    aventuras: getClasses("aventuras").map((c) => ({ id: c.id, label: c.name })),
    cronicas: getClasses("cronicas").map((c) => ({ id: c.id, label: c.name })),
  };

  return (
    <div className="page-shell mx-auto max-w-4xl px-4 py-6">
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
      <Panel title={isSpecies ? "Ficha de especie" : "Ficha de clase"} icon="horned-helm">
        {isSpecies ? (
          <form action={upsertRuleSpecies} className="flex flex-col gap-4">
            <input type="hidden" name="back" value={back} />
            <RuleSpeciesForm isNew={isNew} defaults={speciesDefaults(row)} classesBySystem={classesBySystem} />
            <div className="text-right">
              <SubmitButton>Guardar especie</SubmitButton>
            </div>
          </form>
        ) : (
          <form action={upsertRuleClass} className="flex flex-col gap-4">
            <input type="hidden" name="back" value={back} />
            <RuleClassForm isNew={isNew} defaults={classDefaults(row)} alignmentsBySystem={alignmentsBySystem} />
            <div className="text-right">
              <SubmitButton>Guardar clase</SubmitButton>
            </div>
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
