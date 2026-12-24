import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { RuleItemForm, type RuleItemFormDefaults } from "@/components/RuleItemForm";
import { createClient } from "@/lib/supabase/server";
import { getClasses } from "@/lib/rules";
import { setRuleActive, upsertRuleItem } from "../../actions";

export const metadata: Metadata = { title: "Objeto · Reglas" };

type ItemRow = {
  id: string;
  game_system: string;
  kind: string;
  name: string;
  cost: number | null;
  damage: string | null;
  ac_bonus: number | null;
  ac_ame: number | null;
  ve: number | null;
  description: string | null;
  image_url: string | null;
    tags: string[] | null;
    game_icon: string | null;
    data: Record<string, unknown> | null;
    active: boolean;
  };

function numOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function strOrEmpty(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function toDefaults(row: ItemRow | null): RuleItemFormDefaults {
  const data = row?.data ?? {};
  const req = (data.requirements ?? {}) as {
    minAttrs?: Partial<Record<"str" | "dex" | "con" | "int" | "wis" | "cha", number>>;
    allowedClassIds?: string[];
    forbiddenClassIds?: string[];
  };
  return {
    id: row?.id ?? "",
    game_system: row?.game_system === "cronicas" ? "cronicas" : "aventuras",
    kind: row?.kind ?? "gear",
    name: row?.name ?? "",
    cost: row?.cost ?? numOrNull(data.costGold),
    costLabel: strOrEmpty(data.cost),
    damage: row?.damage ?? strOrEmpty(data.damage),
    damageTwoHands: strOrEmpty(data.damageTwoHands),
    ac_bonus: row?.ac_bonus ?? numOrNull(data.acBonus),
    ac_ame: row?.ac_ame ?? numOrNull(data.acAme),
    acAmeAlt: numOrNull(data.acAmeAlt),
    acBonusHead: numOrNull(data.acBonusHead),
    ve: row?.ve ?? numOrNull(data.encumbrance),
    weightKg: numOrNull(data.weightKg),
    rangeM: numOrNull(data.rangeM),
    capacity: numOrNull(data.capacity),
    attackers: numOrNull(data.attackers),
    valueGold: numOrNull(data.valueGold),
    spellLevel: numOrNull(data.spellLevel),
    category: strOrEmpty(data.category),
    description: row?.description ?? strOrEmpty(data.notes),
    image_url: row?.image_url ?? "",
    tags: row?.tags ?? (Array.isArray(data.tags) ? (data.tags as string[]) : []),
    minAttrs: req.minAttrs ?? {},
    allowedClassIds: req.allowedClassIds ?? [],
    forbiddenClassIds: req.forbiddenClassIds ?? [],
    gameIcon:
      row?.game_icon ||
      (typeof data.gameIcon === "string" ? data.gameIcon : "") ||
      "",
  };
}

export default async function AdminRuleItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  await requireRole(["admin"], "/admin");
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "nuevo";
  const supabase = await createClient();
  const { data } = isNew
    ? { data: null }
    : await supabase.from("rule_items").select("*").eq("id", id).maybeSingle();
  if (!isNew && !data) notFound();
  const row = data as ItemRow | null;
  const back = `/admin/reglas/item/${id}`;
  const defaults = toDefaults(row);

  const classesBySystem = {
    aventuras: getClasses("aventuras").map((c) => ({ id: c.id, label: c.name })),
    cronicas: getClasses("cronicas").map((c) => ({ id: c.id, label: c.name })),
  };

  return (
    <div className="page-shell mx-auto max-w-4xl px-4 py-6">
      <AdminNav current="/admin/reglas" />
      <Link href="/admin/reglas?tab=items" className="btn btn-ghost btn-sm mb-6">
        ← Catálogo
      </Link>
      <PageHeading
        title={isNew ? "Nuevo objeto" : row!.name}
        subtitle={isNew ? "Alta visual en el catálogo de reglas" : row!.id}
        icon="treasure-map"
      />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel title="Ficha del objeto" icon="open-treasure-chest">
        <form action={upsertRuleItem} className="flex flex-col gap-4">
          <input type="hidden" name="back" value={back} />
          <RuleItemForm isNew={isNew} defaults={defaults} classesBySystem={classesBySystem} />
          <div className="text-right">
            <SubmitButton>Guardar objeto</SubmitButton>
          </div>
        </form>
        {!isNew && (
          <form action={setRuleActive} className="mt-4">
            <input type="hidden" name="table" value="rule_items" />
            <input type="hidden" name="id" value={row!.id} />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="active" value={row!.active ? "false" : "true"} />
            <SubmitButton className="btn-ghost">{row!.active ? "Desactivar" : "Activar"}</SubmitButton>
          </form>
        )}
      </Panel>
    </div>
  );
}
