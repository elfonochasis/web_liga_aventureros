import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { GameIconPicker } from "@/components/GameIconPicker";
import { createClient } from "@/lib/supabase/server";
import { setRuleActive, upsertRuleSpell } from "../../actions";

export const metadata: Metadata = { title: "Conjuro · Reglas" };

export default async function AdminRuleSpellPage({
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
    : await supabase.from("rule_spells").select("*").eq("id", id).maybeSingle();
  if (!isNew && !data) notFound();
  const row = data as {
    id: string;
    game_system: string;
    name: string;
    level: number;
    lists: string[] | null;
    range: string | null;
    duration: string | null;
    description: string | null;
    image_url: string | null;
    game_icon: string | null;
    data: Record<string, unknown> | null;
    active: boolean;
  } | null;
  const back = `/admin/reglas/spell/${id}`;
  const gameIcon =
    row?.game_icon ||
    (typeof row?.data?.gameIcon === "string" ? (row.data.gameIcon as string) : "") ||
    "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <AdminNav current="/admin/reglas" />
      <Link href="/admin/reglas?tab=spells" className="btn btn-ghost btn-sm mb-6">
        ← Catálogo
      </Link>
      <PageHeading title={isNew ? "Nuevo conjuro" : row!.name} subtitle={row?.id ?? "Crear"} icon="pentacle" helpKey="admin_reglas" />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel title="Ficha del conjuro" helpKey="admin_reglas">
        <form action={upsertRuleSpell} className="flex flex-col gap-3">
          <input type="hidden" name="back" value={back} />
          <label className="field">
            <span>ID</span>
            <input className="input" name="id" required defaultValue={row?.id ?? ""} readOnly={!isNew} />
          </label>
          <label className="field">
            <span>Sistema</span>
            <select className="input" name="game_system" defaultValue={row?.game_system ?? "aventuras"}>
              <option value="aventuras">Aventuras</option>
              <option value="cronicas">Crónicas</option>
            </select>
          </label>
          <label className="field">
            <span>Nombre</span>
            <input className="input" name="name" required defaultValue={row?.name ?? ""} />
          </label>
          <label className="field">
            <span>Nivel</span>
            <input className="input" name="level" type="number" min={0} max={9} defaultValue={row?.level ?? 1} />
          </label>
          <label className="field">
            <span>Listas (coma)</span>
            <input className="input" name="lists" defaultValue={(row?.lists ?? []).join(", ")} placeholder="mago, clerigo" />
          </label>
          <label className="field">
            <span>Alcance</span>
            <input className="input" name="range" defaultValue={row?.range ?? ""} />
          </label>
          <label className="field">
            <span>Duración</span>
            <input className="input" name="duration" defaultValue={row?.duration ?? ""} />
          </label>
          <label className="field">
            <span>Descripción</span>
            <textarea className="input" name="description" rows={6} defaultValue={row?.description ?? ""} />
          </label>
          <GameIconPicker defaultValue={gameIcon} />
          <label className="field">
            <span>Imagen URL</span>
            <input className="input" name="image_url" defaultValue={row?.image_url ?? ""} />
          </label>
          <SubmitButton>Guardar</SubmitButton>
        </form>
        {!isNew && (
          <form action={setRuleActive} className="mt-4">
            <input type="hidden" name="table" value="rule_spells" />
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
