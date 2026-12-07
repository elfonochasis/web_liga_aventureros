import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import type { Adventure, League } from "@/lib/types";
import { Flash, Panel, Skulls } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AdminNav } from "@/components/AdminNav";
import { LeagueFormFields } from "@/components/LeagueForm";
import { deleteAdventure, deleteLeague, saveAdventure, updateLeague } from "../../actions";

export const metadata: Metadata = { title: "Editar liga · Administración" };

function AdventureFields({ a, nextIndex }: { a?: Adventure; nextIndex: number }) {
  return (
    <div className="grid gap-3 md:grid-cols-6">
      <label className="field md:col-span-4"><span>Título</span><input className="input" name="title" required defaultValue={a?.title ?? ""} /></label>
      <label className="field"><span>Orden</span><input className="input" type="number" name="order_index" defaultValue={a?.order_index ?? nextIndex} /></label>
      <label className="field">
        <span>Dificultad</span>
        <select className="input" name="difficulty" defaultValue={a?.difficulty ?? 2}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{"☠".repeat(n)}</option>)}
        </select>
      </label>
      <label className="field md:col-span-2"><span>Nivel recomendado</span><input className="input" name="recommended_level" defaultValue={a?.recommended_level ?? ""} /></label>
      <label className="field md:col-span-2"><span>Disponible desde</span><input className="input" type="date" name="available_from" defaultValue={a?.available_from ?? ""} /></label>
      <label className="field md:col-span-2"><span>Disponible hasta</span><input className="input" type="date" name="available_until" defaultValue={a?.available_until ?? ""} /></label>
      <label className="field md:col-span-6"><span>Gancho / resumen</span><input className="input" name="summary" defaultValue={a?.summary ?? ""} /></label>
      <label className="field md:col-span-6"><span>Descripción para los directores</span><textarea className="input" name="description" rows={3} defaultValue={a?.description ?? ""} /></label>
    </div>
  );
}

export default async function AdminLeaguePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], `/admin/ligas/${id}`);
  const { data } = await supabase.from("leagues").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const league = data as League;
  const { data: adv } = await supabase.from("adventures").select("*").eq("league_id", id).order("order_index");
  const adventures = (adv ?? []) as Adventure[];
  const nextIndex = (adventures.at(-1)?.order_index ?? 0) + 1;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <AdminNav current="/admin/ligas" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-epic text-3xl md:text-4xl">{league.name}</h1>
        <Link href={`/ligas/${league.slug}`} className="btn btn-ghost btn-sm">Ver página pública</Link>
      </div>
      <Flash ok={sp.ok} err={sp.err} />

      <Panel title="Edicto de la liga" icon="scroll-unfurled" className="mb-10">
        <form action={updateLeague} className="flex flex-col gap-6">
          <input type="hidden" name="league_id" value={league.id} />
          <LeagueFormFields league={league} />
          <div className="text-right"><SubmitButton>Guardar liga</SubmitButton></div>
        </form>
      </Panel>

      <Panel title="Aventuras" icon="treasure-map" id="aventuras" className="mb-10">
        <div className="flex flex-col gap-6">
          {adventures.map((a) => (
            <details key={a.id} className="border border-gold-dark/50 bg-black/25 p-4">
              <summary className="flex cursor-pointer items-center justify-between gap-3">
                <span className="font-heading text-gold-bright">{a.order_index}. {a.title}</span>
                <Skulls n={a.difficulty} />
              </summary>
              <form action={saveAdventure} className="mt-4 flex flex-col gap-4">
                <input type="hidden" name="league_id" value={league.id} />
                <input type="hidden" name="adventure_id" value={a.id} />
                <AdventureFields a={a} nextIndex={nextIndex} />
                <div className="text-right"><SubmitButton className="btn-sm">Guardar aventura</SubmitButton></div>
              </form>
              <form action={deleteAdventure} className="mt-2 text-right">
                <input type="hidden" name="league_id" value={league.id} />
                <input type="hidden" name="adventure_id" value={a.id} />
                <SubmitButton variant="btn-ghost" className="btn-sm">Eliminar aventura</SubmitButton>
              </form>
            </details>
          ))}
          <div className="border border-dashed border-gold-dark p-4">
            <h3 className="label mb-3">Nueva aventura</h3>
            <form action={saveAdventure} className="flex flex-col gap-4">
              <input type="hidden" name="league_id" value={league.id} />
              <AdventureFields nextIndex={nextIndex} />
              <div className="text-right"><SubmitButton variant="btn-blood" className="btn-sm">Publicar aventura</SubmitButton></div>
            </form>
          </div>
        </div>
      </Panel>

      <Panel title="Zona de peligro" icon="skull-crossed-bones">
        <form action={deleteLeague} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="league_id" value={league.id} />
          <label className="field flex-1">
            <span>Escribe BORRAR para eliminar la liga con todas sus aventuras, inscripciones e informes</span>
            <input className="input" name="confirm" autoComplete="off" />
          </label>
          <SubmitButton variant="btn-blood">Eliminar liga</SubmitButton>
        </form>
      </Panel>
    </div>
  );
}
