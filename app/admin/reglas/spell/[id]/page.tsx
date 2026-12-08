import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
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
    active: boolean;
  } | null;
  const back = `/admin/reglas/spell/${id}`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <AdminNav current="/admin/reglas" />
      <Link href="/admin/reglas?tab=spells" className="btn btn-ghost btn-sm mb-6">
        ← Catálogo
      </Link>
      <PageHeading title={isNew ? "Nuevo conjuro" : row!.name} subtitle={row?.id ?? "Crear"} icon="pentacle" />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel>
        <form action={upsertRuleSpell} className="flex flex-col gap-3">
          <input type="hidden" name="back" value={back} />
          <label className="label">
            ID
            <input className="input" name="id" required defaultValue={row?.id ?? ""} readOnly={!isNew} />
          </label>
          <label className="label">
            Sistema
            <select className="input" name="game_system" defaultValue={row?.game_system ?? "aventuras"}>
              <option value="aventuras">Aventuras</option>
              <option value="cronicas">Crónicas</option>
            </select>
          </label>
          <label className="label">
            Nombre
            <input className="input" name="name" required defaultValue={row?.name ?? ""} />
          </label>
          <label className="label">
            Nivel
            <input className="input" name="level" type="number" min={0} max={9} defaultValue={row?.level ?? 1} />
          </label>
          <label className="label">
            Listas (coma)
            <input className="input" name="lists" defaultValue={(row?.lists ?? []).join(", ")} placeholder="mago, clerigo" />
          </label>
          <label className="label">
            Alcance
            <input className="input" name="range" defaultValue={row?.range ?? ""} />
          </label>
          <label className="label">
            Duración
            <input className="input" name="duration" defaultValue={row?.duration ?? ""} />
          </label>
          <label className="label">
            Descripción
            <textarea className="input" name="description" rows={6} defaultValue={row?.description ?? ""} />
          </label>
          <label className="label">
            Imagen URL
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
