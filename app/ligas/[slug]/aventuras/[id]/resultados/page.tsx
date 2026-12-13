import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHeading, Panel } from "@/components/ui";
import { fmtNum } from "@/lib/format";

type Params = { slug: string; id: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("adventure_mission_totals", { p_adventure_id: id });
  const row = Array.isArray(data) ? data[0] : null;
  return { title: row?.title ? `Resultados · ${row.title}` : "Resultados de misión" };
}

/** Totales generales cuando la ventana cerró y todas las compañías reportaron. */
export default async function AdventureResultsPage({ params }: { params: Promise<Params> }) {
  const { slug, id } = await params;
  const supabase = await createClient();

  const { data: league } = await supabase.from("leagues").select("id, slug, name").eq("slug", slug).maybeSingle();
  if (!league) notFound();

  const { data: advMeta } = await supabase
    .from("adventures")
    .select("id, title, league_id")
    .eq("id", id)
    .maybeSingle();
  if (!advMeta || advMeta.league_id !== league.id) notFound();

  const { data } = await supabase.rpc("adventure_mission_totals", { p_adventure_id: id });
  const totals = (Array.isArray(data) ? data[0] : null) as {
    title: string;
    companies: number;
    enemies_defeated: number;
    treasure_gold: number;
    xp_gained: number;
    fallen: number;
  } | null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <PageHeading
        level={2}
        icon="podium"
        title={totals?.title ?? String(advMeta.title)}
        subtitle={`${league.name} · resultados generales (sin relato ni briefing)`}
      />
      <Link href={`/ligas/${slug}?tab=aventuras`} className="btn btn-ghost btn-sm mb-6" scroll={false}>
        Volver a aventuras
      </Link>

      {!totals ? (
        <Panel title="Aún no publicados">
          <Empty>
            Los resultados generales se muestran cuando la ventana de la misión ha terminado y todas las
            compañías inscritas han entregado su informe.
          </Empty>
        </Panel>
      ) : (
        <Panel title="Balance de la misión">
          <dl className="text-sm">
            <div className="stat-line">
              <dt>Compañías que reportaron</dt>
              <dd>{fmtNum(totals.companies)}</dd>
            </div>
            <div className="stat-line">
              <dt>Enemigos derrotados</dt>
              <dd>{fmtNum(totals.enemies_defeated)}</dd>
            </div>
            <div className="stat-line">
              <dt>Oro recuperado</dt>
              <dd>{fmtNum(totals.treasure_gold)}</dd>
            </div>
            <div className="stat-line">
              <dt>PX repartidos</dt>
              <dd>{fmtNum(totals.xp_gained)}</dd>
            </div>
            <div className="stat-line">
              <dt>Héroes caídos</dt>
              <dd className="text-blood-bright">{fmtNum(totals.fallen)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-muted">
            Estos totales no incluyen el relato de las gestas ni el contenido de la aventura.
          </p>
        </Panel>
      )}
    </div>
  );
}
