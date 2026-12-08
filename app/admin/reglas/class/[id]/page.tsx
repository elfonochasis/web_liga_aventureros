import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient } from "@/lib/supabase/server";
import { setRuleActive, upsertRuleClass } from "../../actions";

export const metadata: Metadata = { title: "Clase · Reglas" };

export default async function AdminRuleClassPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string; kind?: string }>;
}) {
  await requireRole(["admin"], "/admin");
  const { id } = await params;
  const sp = await searchParams;
  const isSpecies = sp.kind === "species";
  const table = isSpecies ? "rule_species" : "rule_classes";
  const supabase = await createClient();
  const { data } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const row = data as {
    id: string;
    game_system: string;
    name: string;
    data: Record<string, unknown>;
    image_url: string | null;
    active: boolean;
  };
  const back = `/admin/reglas/class/${id}${isSpecies ? "?kind=species" : ""}`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <AdminNav current="/admin/reglas" />
      <Link href={`/admin/reglas?tab=${isSpecies ? "species" : "classes"}`} className="btn btn-ghost btn-sm mb-6">
        ← Catálogo
      </Link>
      <PageHeading title={row.name} subtitle={`${isSpecies ? "Especie" : "Clase"} · ${row.id}`} icon="horned-helm" />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel>
        <form action={upsertRuleClass} className="flex flex-col gap-3">
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="id" value={row.id} />
          <label className="label">
            Sistema
            <select className="input" name="game_system" defaultValue={row.game_system}>
              <option value="aventuras">Aventuras</option>
              <option value="cronicas">Crónicas</option>
            </select>
          </label>
          <label className="label">
            Nombre
            <input className="input" name="name" required defaultValue={row.name} />
          </label>
          <label className="label">
            Datos JSON
            <textarea className="input font-mono text-sm" name="data_json" rows={16} defaultValue={JSON.stringify(row.data, null, 2)} />
          </label>
          <label className="label">
            Imagen URL
            <input className="input" name="image_url" defaultValue={row.image_url ?? ""} />
          </label>
          {!isSpecies && <SubmitButton>Guardar clase</SubmitButton>}
        </form>
        {isSpecies && (
          <p className="mt-2 text-sm text-muted">
            Para especies, edita el JSON vía SQL o reimporta; el formulario de clase aplica a <code>rule_classes</code>.
          </p>
        )}
        <form action={setRuleActive} className="mt-4">
          <input type="hidden" name="table" value={table} />
          <input type="hidden" name="id" value={row.id} />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="active" value={row.active ? "false" : "true"} />
          <SubmitButton className="btn-ghost">{row.active ? "Desactivar" : "Activar"}</SubmitButton>
        </form>
      </Panel>
    </div>
  );
}
