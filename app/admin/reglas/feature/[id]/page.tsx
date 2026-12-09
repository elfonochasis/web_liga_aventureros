import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient } from "@/lib/supabase/server";
import { setRuleActive, upsertRuleFeature } from "../../actions";

export const metadata: Metadata = { title: "Rasgo · Reglas" };

export default async function AdminRuleFeaturePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string; new?: string }>;
}) {
  await requireRole(["admin"], "/admin");
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "nuevo" || sp.new === "1";
  const supabase = await createClient();
  const { data } = isNew
    ? { data: null }
    : await supabase.from("rule_features").select("*").eq("id", id).maybeSingle();
  const row = (data ?? {
    id: "",
    game_system: "aventuras",
    name: "",
    description: "",
    source: "general",
    active: true,
  }) as {
    id: string;
    game_system: string;
    name: string;
    description: string | null;
    source: string;
    active: boolean;
  };
  const back = `/admin/reglas/feature/${isNew ? "nuevo" : id}`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <AdminNav current="/admin/reglas" />
      <Link href="/admin/reglas?tab=features" className="btn btn-ghost btn-sm mb-6">
        ← Catálogo
      </Link>
      <PageHeading
        title={isNew ? "Nuevo rasgo" : row.name}
        subtitle="Rasgos y talentos del catálogo de reglas (clases y especies)."
        icon="quill-ink"
        helpKey="admin_reglas"
      />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel>
        <form action={upsertRuleFeature} className="flex flex-col gap-3">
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
            <span>Origen</span>
            <select className="input" name="source" defaultValue={row.source}>
              <option value="general">General</option>
              <option value="class">Clase</option>
              <option value="species">Especie</option>
            </select>
          </label>
          <label className="field">
            <span>Nombre</span>
            <input className="input" name="name" required defaultValue={row.name} />
          </label>
          <label className="field">
            <span>Descripción</span>
            <textarea className="input" name="description" rows={5} defaultValue={row.description ?? ""} />
          </label>
          <SubmitButton>Guardar rasgo</SubmitButton>
        </form>
        {!isNew && (
          <form action={setRuleActive} className="mt-4">
            <input type="hidden" name="table" value="rule_features" />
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
