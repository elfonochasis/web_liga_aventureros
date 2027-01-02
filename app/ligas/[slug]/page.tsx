import type { Metadata } from "next";
import { IconSlot } from "@/components/Icon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLeagueBySlug, getLeagueTabData } from "@/lib/league-data";
import type { Adventure, EntryStatus, GroupStats, HeroStats, League, MissionReport } from "@/lib/types";
import { Empty, EntryStatusBadge, PageShell, Panel, Skulls } from "@/components/ui";
import { GroupRankTable, HeroRankTable } from "@/components/RankTables";
import { RichText } from "@/components/RichText";
import { SystemSeal } from "@/components/SystemSeal";
import { fmtDate, fmtNum } from "@/lib/format";
import { LeagueTabs } from "@/components/LeagueTabs";
import { LEAGUE_TABS, leagueTabExtras, resolveLeagueTab } from "@/lib/nav/league-tabs";
import { WorldMapLazy as WorldMap } from "@/components/WorldMapLazy";
import { socialMetadata } from "@/lib/og-meta";
import { getViewer } from "@/lib/auth";
import { gestaPublicPath, groupPublicPath } from "@/lib/slugs";

type Params = { slug: string };
type Search = { tab?: string };

/** Resumen incluye pregón, reglas y pautas de forja (evita scroll horizontal en tabs). */


export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getLeagueBySlug(slug);
  if (!data) return { title: "Liga" };
  return socialMetadata({
    title: data.name,
    description: data.tagline || "Liga de La Marca del Este",
    path: `/ligas/${slug}`,
    imagePath: `/og/card?type=league&id=${encodeURIComponent(data.id as string)}`,
  });
}

export default async function LeaguePage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { slug } = await params;
  const { tab } = await searchParams;
  const [league, { profile, supabase }] = await Promise.all([getLeagueBySlug(slug), getViewer()]);
  if (!league) notFound();
  const current = resolveLeagueTab(tab);

  // Datos públicos de la pestaña activa: caché compartida (sin ir a la base de datos en cada visita).
  const tabData = await getLeagueTabData(league.id, current);
  const { adventures, groupStats, heroStats, enrolled, deeds } = tabData;
  const resultsReady = new Set<string>(tabData.resultsReady);

  // Lo único que depende de quién mira: si puede consultar el briefing de las aventuras.
  let canConsultMissions = false;
  if (current === "aventuras" && profile) {
    if (profile.role === "admin") {
      canConsultMissions = true;
    } else {
      const { data: myGroups } = await supabase.from("groups").select("id").eq("director_id", profile.id);
      const gids = (myGroups ?? []).map((g) => g.id as string);
      if (gids.length) {
        const { data: entry } = await supabase
          .from("league_entries")
          .select("id")
          .eq("league_id", league.id)
          .neq("status", "rechazada")
          .in("group_id", gids)
          .limit(1)
          .maybeSingle();
        canConsultMissions = !!entry;
      }
    }
  }

  return (
    <PageShell width="list">
      <LeagueTabs
        slug={league.slug}
        tabs={LEAGUE_TABS}
        current={current}
        extra={leagueTabExtras(league.slug, !!league.shop_enabled, !!profile)}
      />

      {current === "resumen" && (
        <>
        <h2 className="sr-only">Resumen de la liga</h2>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            {league.status === "inscripcion" && (
              <Panel title="Cómo participar" icon="scroll-unfurled">
                <ol className="steps-list">
                  <li>
                    <strong>Únete a una compañía</strong> o funda la tuya si vas a dirigir.{" "}
                    <Link href="/mesas?tab=recluta">Compañías que buscan jugadores</Link>.
                  </li>
                  <li>
                    <strong>Quien dirige la compañía la inscribe</strong> en esta liga con «Apúntate a la Liga». La organización aprueba la
                    inscripción.
                  </li>
                  <li>
                    <strong>Forja tu héroe</strong> siguiendo las pautas de abajo
                    {league.max_level ? ` (nivel máximo ${league.max_level})` : ""} y espera a que tu director lo valide.
                  </li>
                  <li>
                    <strong>Jugad las aventuras.</strong> Tras cada partida, el director envía el informe y la clasificación se actualiza.
                  </li>
                </ol>
              </Panel>
            )}
            {league.status !== "inscripcion" && groupStats.length > 0 && (
              <Panel title={league.status === "finalizada" ? "Podio final" : "Cabeza de la clasificación"} icon="podium">
                <ol className="podium-list">
                  {groupStats.map((g, i) => (
                    <li key={g.group_id}>
                      <span className="podium-list__pos" aria-label={`Puesto ${i + 1}`}>{i + 1}º</span>
                      <Link href={groupPublicPath(g.group_slug)} className="podium-list__name">{g.group_name}</Link>
                      <span className="podium-list__pts">{g.points} pts · {g.missions} {g.missions === 1 ? "misión" : "misiones"}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3">
                  <Link href={`/ligas/${league.slug}?tab=clasificacion`}>Clasificación completa →</Link>
                </p>
              </Panel>
            )}
            <article className="parchment">
              {league.description ? (
                <RichText text={league.description} dropCap />
              ) : (
                <p>La organización aún no ha redactado el pregón de esta liga.</p>
              )}
            </article>
            <details className="fold parchment">
              <summary className="fold__summary gothic text-lg text-ink">Reglas de la liga</summary>
              {league.rules ? <RichText text={league.rules} /> : <p>Las reglas aún no se han publicado.</p>}
              <h2>Periodicidad</h2>
              <p>{league.periodicity ?? "Por anunciar."}</p>
            </details>
            <details className="fold parchment">
              <summary className="fold__summary gothic text-lg text-ink">Forja de héroes</summary>
              {league.hero_creation_guidelines ? (
                <RichText text={league.hero_creation_guidelines} />
              ) : (
                <p>La organización aún no ha publicado las pautas.</p>
              )}
              {league.max_level && (
                <p>
                  <strong>Nivel máximo en esta liga:</strong> {league.max_level}.
                </p>
              )}
              <p>
                <em>
                  Recuerda: tu director de grupo debe validar a tu héroe antes de que pueda participar en una misión.
                </em>
              </p>
              <p className="mt-4">
                <Link
                  href={
                    profile
                      ? `/jugador/heroes/nuevo?liga=${league.slug}`
                      : `/login?next=${encodeURIComponent(`/jugador/heroes/nuevo?liga=${league.slug}`)}`
                  }
                  className="btn btn-sm"
                >
                  Forjar para esta liga
                </Link>
              </p>
            </details>
          </div>
          <div className="flex flex-col gap-6">
            <Panel title="Datos de la liga" icon="spell-book">
              <dl className="text-sm">
                <div className="stat-line">
                  <dt>Formato</dt>
                  <dd>{league.format === "oneshot" ? "One-shot" : "Temporada"}</dd>
                </div>
                <div className="stat-line stat-line--system">
                  <dt>Sistema</dt>
                  <dd>
                    <SystemSeal system={league.game_system} size="md" />
                  </dd>
                </div>
                <div className="stat-line">
                  <dt>Periodicidad</dt>
                  <dd>{league.periodicity ?? "—"}</dd>
                </div>
                <div className="stat-line">
                  <dt>Nivel máximo</dt>
                  <dd>{league.max_level ?? "—"}</dd>
                </div>
                <div className="stat-line">
                  <dt>Aventuras</dt>
                  <dd>{adventures.length}</dd>
                </div>
                <div className="stat-line">
                  <dt>Compañías</dt>
                  <dd>{enrolled.filter((e) => e.status === "aprobada").length}</dd>
                </div>
              </dl>
              <h3 className="label mb-2 mt-5">Puntuación</h3>
              <dl className="text-sm">
                <div className="stat-line">
                  <dt>Por enemigo</dt>
                  <dd>{fmtNum(league.points_per_enemy, 2)}</dd>
                </div>
                <div className="stat-line">
                  <dt>Por moneda de oro</dt>
                  <dd>{fmtNum(league.points_per_gold, 3)}</dd>
                </div>
                <div className="stat-line">
                  <dt>Por punto de PX</dt>
                  <dd>{fmtNum(league.points_per_xp, 3)}</dd>
                </div>
                <div className="stat-line">
                  <dt>Por misión</dt>
                  <dd>{fmtNum(league.points_per_mission, 2)}</dd>
                </div>
                <div className="stat-line">
                  <dt>Por héroe caído</dt>
                  <dd className="text-blood-bright">−{fmtNum(league.death_penalty, 2)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-muted">
                Cada misión puede llevar un multiplicador de puntos (definido por la organización).
              </p>
              {league.scoring_notes && <p className="mt-2 text-sm text-muted">{league.scoring_notes}</p>}
            </Panel>
            <Panel title="Premios" icon="open-treasure-chest">
              {league.prizes ? (
                <div className="text-sm">
                  <RichText text={league.prizes} />
                </div>
              ) : (
                <Empty>Esta liga se disputa por la gloria.</Empty>
              )}
            </Panel>
            <Panel title="Compañías inscritas" icon="swords-emblem">
              {enrolled.length === 0 && <Empty>Aún no se ha inscrito ninguna compañía.</Empty>}
              <ul className="flex flex-col gap-2">
                {enrolled.map((e) =>
                  e.groups ? (
                    <li key={e.groups.id} className="flex items-center justify-between gap-2">
                      <Link href={groupPublicPath(e.groups.slug)}>{e.groups.name}</Link>
                      {e.status !== "aprobada" && <EntryStatusBadge status={e.status} />}
                    </li>
                  ) : null,
                )}
              </ul>
            </Panel>
          </div>
        </div>
        </>
      )}

      {current === "aventuras" && (
        <div className="flex flex-col gap-8">
          <h2 className="sr-only">Aventuras</h2>
          {adventures.some((a) => a.map_x != null && a.map_y != null) && (
            <Panel title="Mapa de la Marca">
              <WorldMap
                height={380}
                pins={adventures
                  .filter((a) => a.map_x != null && a.map_y != null)
                  .map((a) => ({
                    id: a.id,
                    x: Number(a.map_x),
                    y: Number(a.map_y),
                    title: a.title,
                    label: a.map_label || a.title,
                  }))}
              />
            </Panel>
          )}
          <div className="grid gap-6 md:grid-cols-2">
            {adventures.length === 0 && <Empty>No hay aventuras publicadas en esta liga.</Empty>}
            {adventures.map((a, i) => (
              <Panel key={a.id}>
                <div className="flex items-center gap-3">
                  <IconSlot
                    name={a.difficulty >= 5 ? "dragon-head" : a.difficulty >= 3 ? "crowned-skull" : "dungeon-gate"}
                    size={44}
                    tone={a.difficulty >= 4 ? "blood" : "gold"}
                  />
                  <p className="label">
                    Misión {i + 1}
                    {league.format === "oneshot" ? " · one-shot" : ""}
                  </p>
                </div>
                <h3 className="mt-1 text-xl">{a.title}</h3>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted">
                  <Skulls n={a.difficulty} />
                  {a.recommended_level && <span>Nivel {a.recommended_level}</span>}
                  {a.map_label && <span>{a.map_label}</span>}
                  {(a.available_from || a.available_until) && (
                    <span>
                      {fmtDate(a.available_from, { day: "numeric", month: "short" })} –{" "}
                      {fmtDate(a.available_until, { day: "numeric", month: "short" })}
                    </span>
                  )}
                </div>
                {a.summary && <p className="subtitle-flavor mt-3">{a.summary}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {canConsultMissions && (
                    <Link href={`/ligas/${league.slug}/aventuras/${a.id}`} className="btn btn-sm">
                      Consultar aventura
                    </Link>
                  )}
                  {resultsReady.has(a.id) && (
                    <Link href={`/ligas/${league.slug}/aventuras/${a.id}/resultados`} className="btn btn-ghost btn-sm">
                      Resultados
                    </Link>
                  )}
                </div>
              </Panel>
            ))}
          </div>
        </div>
      )}

      {current === "clasificacion" && (
        <>
        <h2 className="sr-only">Clasificación</h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Compañías" icon="swords-emblem">
            <GroupRankTable rows={groupStats} />
          </Panel>
          <Panel title="Héroes" icon="horned-helm">
            <HeroRankTable rows={heroStats} />
          </Panel>
        </div>
        </>
      )}

      {current === "gestas" && (
        <div className="flex flex-col gap-6">
          <h2 className="sr-only">Gestas de la liga</h2>
          {deeds.length === 0 && <Empty>Aún no se han validado gestas en esta liga.</Empty>}
          {deeds.map((d) => (
            <Panel key={d.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl">
                  <Link href={gestaPublicPath(d.slug)}>{d.adventures?.title}</Link>
                </h3>
                <span className="text-sm text-muted">{fmtDate(d.played_on)}</span>
              </div>
              <p className="mt-1 text-sm">
                Por{" "}
                {d.groups?.slug ? (
                  <Link href={groupPublicPath(d.groups.slug)}>{d.groups.name}</Link>
                ) : (
                  d.groups?.name
                )}
              </p>
              {d.summary && (
                <div className="subtitle-flavor mt-3 not-italic text-bone/90">
                  <RichText text={d.summary} />
                </div>
              )}
            </Panel>
          ))}
        </div>
      )}
    </PageShell>
  );
}
