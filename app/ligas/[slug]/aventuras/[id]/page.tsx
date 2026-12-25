import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import { Empty, PageHeading, PageShell, Panel, Skulls } from "@/components/ui";
import { RichText } from "@/components/RichText";
import { fmtDate } from "@/lib/format";
import { openAdventurePdfForLeague } from "@/app/ligas/[slug]/aventuras/actions";
import { SubmitButton } from "@/components/SubmitButton";

type Params = { slug: string; id: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("adventure_staff_pack", { p_adventure_id: id });
  const row = Array.isArray(data) ? data[0] : data;
  return { title: row?.title ? String(row.title) : "Aventura" };
}

/** Detalle completo de misión: solo admin o director inscrito en la liga. */
export default async function AdventureStaffPage({ params }: { params: Promise<Params> }) {
  const { slug, id } = await params;
  const supabase = await createClient();
  const { profile } = await getViewer();
  if (!profile) redirect(`/login?next=${encodeURIComponent(`/ligas/${slug}/aventuras/${id}`)}`);

  const { data: league } = await supabase.from("leagues").select("id, slug, name").eq("slug", slug).maybeSingle();
  if (!league) notFound();

  const { data: pack } = await supabase.rpc("adventure_staff_pack", { p_adventure_id: id });
  const rows = (pack ?? []) as Record<string, unknown>[];
  const adv = rows[0];
  if (!adv || adv.league_id !== league.id) notFound();

  const { data: variants } = await supabase
    .from("adventure_variants")
    .select("id, name, sort_index, briefing, pdf_path, pdf_url, active")
    .eq("adventure_id", id)
    .eq("active", true)
    .order("sort_index");

  return (
    <PageShell width="read">
      <PageHeading
        level={1}
        icon="treasure-map"
        title={String(adv.title)}
        subtitle={`${league.name} · paquete de mesa para Directores y Consejo`}
      />
      {/* Acciones de mesa al inicio: no quedan debajo del briefing. */}
      <div className="sticky top-[calc(var(--account-corner-h,52px)+env(safe-area-inset-top,0px)+6px)] z-20 mb-4 flex flex-wrap gap-2 border-2 border-black bg-[rgba(11,9,8,0.94)] p-2 shadow-[inset_0_0_0_1px_#3a3229,4px_4px_0_rgba(0,0,0,.5)]">
        <Link href={`/ligas/${slug}?tab=aventuras`} className="btn btn-ghost btn-sm" scroll={false}>
          Volver a aventuras
        </Link>
        <Link href={`/ligas/${slug}/aventuras/${id}/resultados`} className="btn btn-ghost btn-sm">
          Resultados
        </Link>
        {Boolean(adv.pdf_path || adv.pdf_url) && (
          <form action={openAdventurePdfForLeague}>
            <input type="hidden" name="adventure_id" value={id} />
            <input type="hidden" name="league_slug" value={slug} />
            <SubmitButton className="btn-sm">Abrir PDF</SubmitButton>
          </form>
        )}
      </div>

      <Panel title="Ficha" className="mb-4">
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
          <Skulls n={Number(adv.difficulty) || 1} />
          {adv.recommended_level ? <span>Nivel {String(adv.recommended_level)}</span> : null}
          {adv.map_label ? <span>{String(adv.map_label)}</span> : null}
          {Boolean(adv.available_from || adv.available_until) && (
            <span>
              {fmtDate(adv.available_from as string | null, { day: "numeric", month: "short" })} –{" "}
              {fmtDate(adv.available_until as string | null, { day: "numeric", month: "short" })}
            </span>
          )}
        </div>
        {adv.summary ? <p className="subtitle-flavor mt-4">{String(adv.summary)}</p> : null}
      </Panel>

      {adv.description ? (
        <article className="parchment mb-4">
          <h2>Descripción</h2>
          <RichText text={String(adv.description)} />
        </article>
      ) : null}

      {adv.briefing ? (
        <article className="parchment mb-4">
          <h2>Briefing de mesa</h2>
          <RichText text={String(adv.briefing)} />
        </article>
      ) : (
        <Panel title="Briefing de mesa" className="mb-4">
          <Empty>El Consejo aún no ha publicado el briefing.</Empty>
        </Panel>
      )}

      {adv.player_brief ? (
        <Panel title="Nota para jugadores" className="mb-4">
          <RichText text={String(adv.player_brief)} />
        </Panel>
      ) : null}

      {(variants ?? []).length > 0 && (
        <Panel title="Variantes" className="mb-4">
          <ul className="flex flex-col gap-4">
            {(variants ?? []).map((v) => (
              <li key={v.id} className="border-b border-black/40 pb-3 last:border-0">
                <h3 className="text-lg text-gold">{v.name}</h3>
                {v.briefing ? (
                  <div className="mt-2 text-sm">
                    <RichText text={v.briefing} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </Panel>
      )}

    </PageShell>
  );
}
