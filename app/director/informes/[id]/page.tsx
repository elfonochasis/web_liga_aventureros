import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import type { Hero, MissionFeedback, MissionReport, ReportResult } from "@/lib/types";
import { Empty, Flash, PageShell, Panel, ReportStatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { RatingScale } from "@/components/RatingScale";
import { RichText } from "@/components/RichText";
import { Icon } from "@/components/Icon";
import { deleteReport, saveReport, submitMissionFeedback } from "../../actions";
import { fmtDate, fmtNum } from "@/lib/format";
import { WorldMapLazy as WorldMap } from "@/components/WorldMapLazy";
import { heroPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Informe de misión" };

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requireRole(["director"], `/director/informes/${id}`);

  const { data } = await supabase
    .from("mission_reports")
    .select("*, adventures(title, difficulty, map_x, map_y, map_label), groups(id, name), leagues(name, slug)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const report = data as MissionReport & {
    adventures: {
      title: string;
      difficulty: number;
      map_x: number | null;
      map_y: number | null;
      map_label: string | null;
    } | null;
    groups: { id: string; name: string } | null;
    leagues: { name: string; slug: string } | null;
  };

  const [{ data: rr }, { data: h }, { data: existingFbRaw }] = await Promise.all([
    supabase.from("report_results").select("*").eq("report_id", id),
    supabase.from("heroes").select("*").eq("group_id", report.group_id).eq("validated", true).order("name"),
    // Una fila por autor (unique report_id+author_id); solo la del director actual.
    supabase.from("mission_feedback").select("*").eq("report_id", id).eq("author_id", user.id).maybeSingle(),
  ]);
  const results = (rr ?? []) as ReportResult[];
  const resultByHero = new Map(results.map((r) => [r.hero_id, r]));
  // Héroes elegibles: activos y validados, más los que ya figuran en el informe
  const heroes = ((h ?? []) as Hero[]).filter((x) => x.status === "activo" || resultByHero.has(x.id));
  const editable = report.status === "pendiente";
  const adv = report.adventures;
  const existingFb = (existingFbRaw ?? null) as MissionFeedback | null;

  return (
    <PageShell width="board">
      <Link href={`/director/grupos/${report.group_id}`} className="btn btn-ghost btn-sm mb-4">← {report.groups?.name}</Link>
      <header className="mb-4 text-center">
        <p className="text-muted">Informe de misión · {report.leagues?.name}</p>
        <h1 className="title-tool mt-2 text-3xl md:text-4xl">{report.adventures?.title}</h1>
        <div className="mt-3 flex items-center justify-center gap-3">
          <ReportStatusBadge status={report.status} />
          <span className="text-sm text-muted">{report.groups?.name} · {fmtDate(report.played_on)}</span>
        </div>
      </header>
      <Flash ok={sp.ok} err={sp.err} />

      {editable ? (
        <form action={saveReport} className="flex flex-col gap-10">
          <input type="hidden" name="report_id" value={id} />
          <Panel title="Crónica de la sesión" icon="quill-ink">
            <div className="grid gap-4 md:grid-cols-[200px_1fr]">
              <label className="field">
                <span>Fecha</span>
                <input className="input" type="date" name="played_on" defaultValue={report.played_on} required />
              </label>
              <label className="field">
                <span>Relato</span>
                <textarea className="input" name="summary" rows={5} defaultValue={report.summary ?? ""} />
              </label>
            </div>
          </Panel>

          <Panel title="Resultados por héroe" icon="horned-helm">
            <p className="mb-4">Marca el nombre de cada héroe que jugó esta misión y anota lo que consiguió. Los que no marques no cuentan.</p>
            {heroes.length === 0 && <Empty>No hay héroes validados y en activo en esta compañía.</Empty>}
            {heroes.length > 1 && (
              <nav className="section-tabs mb-4" aria-label="Héroes del informe">
                {heroes.map((hero) => (
                  <a key={hero.id} href={`#heroe-${hero.id}`} className="btn btn-ghost btn-sm">
                    {hero.name}
                  </a>
                ))}
              </nav>
            )}
            <div className="flex flex-col gap-4">
              {heroes.map((hero) => {
                const r = resultByHero.get(hero.id);
                return (
                  <fieldset key={hero.id} id={`heroe-${hero.id}`} className="report-hero border border-gold-dark/50 bg-ink/[0.04] p-4">
                    <input type="hidden" name="hero_ids" value={hero.id} />
                    <legend className="max-w-full px-2">
                      <label className="flex flex-wrap items-center gap-x-2 font-heading text-gold-bright">
                        <input type="checkbox" className="check report-hero__took-part" name={`p_${hero.id}`} defaultChecked={!!r} />
                        {hero.name} <span className="text-sm font-normal text-muted">({[hero.class, `nv ${hero.level}`].filter(Boolean).join(" · ")})</span>
                      </label>
                    </legend>
                    <p className="report-hero__hint text-sm text-muted">No participó. Marca su nombre para anotar sus resultados.</p>
                    <div className="report-hero__fields grid grid-cols-2 items-end gap-3 md:grid-cols-4">
                      <label className="field"><span><Icon name="crossed-swords" /> Enemigos</span><input className="input" type="number" min={0} name={`e_${hero.id}`} defaultValue={r?.enemies_defeated ?? 0} /></label>
                      <label className="field"><span><Icon name="two-coins" /> Oro (mo)</span><input className="input" type="number" min={0} step="0.01" name={`g_${hero.id}`} defaultValue={r?.treasure_gold ?? 0} /></label>
                      <label className="field"><span><Icon name="upgrade" /> PX ganados</span><input className="input" type="number" min={0} name={`x_${hero.id}`} defaultValue={r?.xp_gained ?? 0} /></label>
                      <label className="field"><span>Nivel final</span><input className="input" type="number" min={0} name={`l_${hero.id}`} defaultValue={r?.level_after ?? ""} placeholder={String(hero.level)} /></label>
                      <label className="field col-span-2"><span>Hazaña destacada</span><input className="input" name={`n_${hero.id}`} defaultValue={r?.notable_deed ?? ""} /></label>
                      <label className="col-span-2 flex items-center gap-2 pb-3 text-blood-bright md:col-span-1">
                        <input type="checkbox" className="check report-hero__died" name={`d_${hero.id}`} defaultChecked={r?.died ?? false} />
                        <Icon name="skull-crossed-bones" /> Cayó en combate
                      </label>
                      <label className="report-hero__cause field col-span-2 md:col-span-1"><span>Causa de la muerte</span><input className="input" name={`dc_${hero.id}`} defaultValue={r?.death_cause ?? ""} /></label>
                    </div>
                  </fieldset>
                );
              })}
            </div>
          </Panel>

          {/* Acciones visibles mientras se recorre el informe, por encima del HUD. */}
          <div className="sticky bottom-[calc(var(--hud-h)+0.75rem)] z-10 flex flex-wrap justify-end gap-4 bg-stone/95 py-2">
            <SubmitButton variant="btn-ghost" name="intent" value="save">Guardar borrador</SubmitButton>
            <SubmitButton variant="btn-blood" name="intent" value="validate" pendingText="Sellando…"><Icon name="wax-seal" /> Validar informe</SubmitButton>
          </div>
          <p className="text-right text-sm text-muted">Al validar, el informe queda sellado: cuenta para la clasificación y los caídos pasan al cementerio.</p>
        </form>
      ) : (
        <div className="flex flex-col gap-10">
          {report.summary && <article className="parchment"><RichText text={report.summary} dropCap /></article>}
          {report.review_notes && <Panel title="Notas de la organización"><p>{report.review_notes}</p></Panel>}
          {adv?.map_x != null && adv.map_y != null && (
            <Panel title="Lugar en la Marca">
              <WorldMap
                height={280}
                pins={[{ id: "m", x: Number(adv.map_x), y: Number(adv.map_y), label: adv.map_label || adv.title, title: adv.title }]}
              />
            </Panel>
          )}
          <Panel title="Resultados" icon="podium">
            <div className="overflow-x-auto">
              <table className="table-rpg">
                <thead><tr><th>Héroe</th><th className="num">Enemigos</th><th className="num">Oro</th><th className="num">PX</th><th className="num">Nivel</th><th>Destino</th></tr></thead>
                <tbody>
                  {results.map((r) => {
                    const hero = heroes.find((x) => x.id === r.hero_id);
                    return (
                      <tr key={r.id}>
                        <td>
                          {hero?.slug ? (
                            <Link href={heroPublicPath(hero.slug)}>{hero.name}</Link>
                          ) : (
                            hero?.name ?? "Héroe"
                          )}
                          {r.notable_deed && <div className="subtitle-flavor text-sm">«{r.notable_deed}»</div>}
                        </td>
                        <td className="num">{fmtNum(r.enemies_defeated)}</td>
                        <td className="num">{fmtNum(r.treasure_gold)}</td>
                        <td className="num">{fmtNum(r.xp_gained)}</td>
                        <td className="num">{r.level_after ?? "—"}</td>
                        <td>{r.died ? <span className="text-blood-bright"><Icon name="tombstone" /> {r.death_cause ?? "Caído"}</span> : "Sobrevivió"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
          {report.status === "validado" && (
            <Panel title="Valoración para la organización" icon="quill-ink">
              <p className="mb-4 text-sm text-muted">
                Ayuda a mejorar la liga: valoración de la misión y comentarios (opcional).
                {existingFb ? " Ya enviaste feedback; puedes actualizarlo." : ""}
              </p>
              <form action={submitMissionFeedback} className="grid gap-4 md:grid-cols-3">
                <input type="hidden" name="report_id" value={id} />
                <div className="md:col-span-3">
                  <RatingScale name="rating" defaultValue={existingFb?.rating ?? 0} label="Valoración de la misión" />
                </div>
                <label className="field">
                  <span>Dificultad sentida</span>
                  <select className="input" name="difficulty_felt" defaultValue={existingFb?.difficulty_felt ?? ""}>
                    <option value="">—</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Horas de mesa</span>
                  <input className="input" type="number" step="0.5" min={0} name="duration_hours" defaultValue={existingFb?.duration_hours ?? ""} />
                </label>
                <label className="field md:col-span-3">
                  <span>Comentario</span>
                  <textarea className="input" name="body" rows={3} defaultValue={existingFb?.body ?? ""} placeholder="Qué funcionó, qué sobró…" />
                </label>
                <div className="md:col-span-3">
                  <SubmitButton>{existingFb ? "Actualizar valoración" : "Enviar valoración"}</SubmitButton>
                </div>
              </form>
            </Panel>
          )}
        </div>
      )}

      {editable && (
        <form action={deleteReport} className="mt-10 text-center">
          <input type="hidden" name="report_id" value={id} />
          <input type="hidden" name="group_id" value={report.group_id} />
          <ConfirmSubmitButton
            variant="btn-ghost"
            className="btn-sm"
            message="¿Descartar este informe? No se puede recuperar."
            pendingText="Descartando…"
          >
            Descartar este informe
          </ConfirmSubmitButton>
        </form>
      )}
    </PageShell>
  );
}
