import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient } from "@/lib/supabase/server";
import { setRuleActive, upsertRuleItem } from "../../actions";

export const metadata: Metadata = { title: "Objeto · Reglas" };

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
  const row = data as {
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
    data: Record<string, unknown> | null;
    active: boolean;
  } | null;
  const back = `/admin/reglas/item/${id}`;
  const req = (row?.data?.requirements ?? {}) as {
    minAttrs?: Partial<Record<"str" | "dex" | "con" | "int" | "wis" | "cha", number>>;
    allowedClassIds?: string[];
  };
  const min = req.minAttrs ?? {};

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <AdminNav current="/admin/reglas" />
      <Link href="/admin/reglas?tab=items" className="btn btn-ghost btn-sm mb-6">
        ← Catálogo
      </Link>
      <PageHeading title={isNew ? "Nuevo objeto" : row!.name} subtitle={row?.id ?? "Crear entrada"} icon="treasure-map" />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel>
        <form action={upsertRuleItem} className="flex flex-col gap-3">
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
            Tipo
            <select className="input" name="kind" defaultValue={row?.kind ?? "gear"}>
              <option value="weapon">Arma</option>
              <option value="armor">Armadura</option>
              <option value="shield">Escudo</option>
              <option value="gear">Equipo</option>
              <option value="magic">Mágico</option>
            </select>
          </label>
          <label className="label">
            Nombre
            <input className="input" name="name" required defaultValue={row?.name ?? ""} />
          </label>
          <label className="label">
            Coste (mo)
            <input className="input" name="cost" type="number" defaultValue={row?.cost ?? ""} />
          </label>
          <label className="label">
            Daño
            <input className="input" name="damage" defaultValue={row?.damage ?? ""} />
          </label>
          <label className="label">
            CA bonus (Crónicas)
            <input className="input" name="ac_bonus" type="number" defaultValue={row?.ac_bonus ?? ""} />
          </label>
          <label className="label">
            CA AME
            <input className="input" name="ac_ame" type="number" defaultValue={row?.ac_ame ?? ""} />
          </label>
          <label className="label">
            VE
            <input className="input" name="ve" type="number" step="0.1" defaultValue={row?.ve ?? ""} />
          </label>
          <label className="label">
            Etiquetas (coma)
            <input className="input" name="tags" defaultValue={(row?.tags ?? []).join(", ")} />
          </label>
          <label className="label">
            Descripción
            <textarea className="input" name="description" rows={4} defaultValue={row?.description ?? ""} />
          </label>
          <fieldset className="grid gap-2 border border-stone-light p-3 md:grid-cols-3">
            <legend className="px-1 text-sm text-muted">Requisitos mínimos</legend>
            {(
              [
                ["req_str", "FUE", min.str],
                ["req_dex", "DES", min.dex],
                ["req_con", "CON", min.con],
                ["req_int", "INT", min.int],
                ["req_wis", "SAB", min.wis],
                ["req_cha", "CAR", min.cha],
              ] as const
            ).map(([name, label, val]) => (
              <label key={name} className="label">
                {label}
                <input className="input" name={name} type="number" defaultValue={val ?? ""} />
              </label>
            ))}
            <label className="label md:col-span-3">
              Clases permitidas (ids, coma)
              <input className="input" name="allowed_classes" defaultValue={(req.allowedClassIds ?? []).join(", ")} />
            </label>
          </fieldset>
          <label className="label">
            Imagen URL (rule-assets)
            <input className="input" name="image_url" defaultValue={row?.image_url ?? ""} />
          </label>
          <label className="label">
            JSON avanzado (fusiona en data)
            <textarea className="input font-mono text-sm" name="data_json" rows={4} defaultValue="" />
          </label>
          <SubmitButton>Guardar</SubmitButton>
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
