import type { Metadata } from "next";
import { Icon, IconSlot, type GameIconName } from "@/components/Icon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Adventure, EntryStatus, GroupStats, HeroStats, League, MissionReport } from "@/lib/types";
import { Empty, EntryStatusBadge, LeagueStatusBadge, Panel, Skulls } from "@/components/ui";
import { GroupRankTable, HeroRankTable } from "@/components/RankTables";
import { RichText } from "@/components/RichText";
import { SystemSeal } from "@/components/SystemSeal";
import { fmtDate, fmtNum } from "@/lib/format";
import { ShareMenu } from "@/components/ShareMenu";
import { LeagueTabs } from "@/components/LeagueTabs";
import { WorldMapLazy as WorldMap } from "@/components/WorldMapLazy";
import { AdminActions } from "@/components/AdminActions";
import { absoluteUrl } from "@/lib/site";
import { socialMetadata } from "@/lib/og-meta";
import { getViewer } from "@/lib/auth";
import { shareLeague } from "@/lib/share-copy";
import { systemLabel } from "@/lib/rules";
import { gestaPublicPath, groupPublicPath } from "@/lib/slugs";

type Params = { slug: string };
type Search = { tab?: string };

const tabs: { id: string; label: string; short: string; icon: GameIconName }[] = [
  { id: "resumen", label: "Resumen", short: "Resumen", icon: "castle" },
  { id: "reglas", label: "Reglas", short: "Reglas", icon: "stone-tablet" },
  { id: "heroes", label: "Creación de héroes", short: "Forja", icon: "anvil-impact" },
  { id: "aventuras", label: "Aventuras", short: "Aventuras", icon: "treasure-map" },
  { id: "clasificacion", label: "Clasificación", short: "Clasif.", icon: "podium" },
  { id: "gestas", label: "Gestas", short: "Gestas", icon: "sword-brandish" },
];

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("leagues").select("name, tagline").eq("slug", slug).maybeSingle();
  if (!data) return { title: "Liga" };
  return socialMetadata({
    title: data.name,
    description: data.tagline || "Liga de La Marca del Este",
    path: `/ligas/${slug}`,
  });
}

export default async function LeaguePage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  const { slug } = await params;
  const { tab = "resumen" } = await searchParams;
  const supabase = await createClient();
  const { profile } = await getViewer();

  const { data: leagueData } = await supabase.from("leagues").select("*").eq("slug", slug).maybeSingle();
  if (!leagueData) notFound();
  const league = leagueData as League;

  const [{ data: adv }, { data: gs }, { data: hs }, { data: entries }, { data: reports }] = await Promise.all([
    supabase.from("adventures").select("*").eq("league_id", league.id).order("order_index"),
    supabase.from("group_league_stats").select("*").eq("league_id", league.id).order("points", { ascending: false }),
    supabase.from("hero_league_stats").select("*").eq("league_id", league.id).order("points", { ascending: false }).limit(50),
    supabase.from("league_entries").select("status, groups(id, slug, name, motto)").eq("league_id", league.id).neq("status", "rechazada"),
    supabase
      .from("mission_reports")
      .select("*, adventures(title), groups(slug, name)")
      .eq("league_id", league.id)
      .eq("status", "validado")
      .order("played_on", { ascending: false })
      .limit(30),
  ]);
  const adventures = (adv ?? []) as Adventure[];
  const groupStats = (gs ?? []) as GroupStats[];
  const heroStats = (hs ?? []) as HeroStats[];
  const enrolled = (entries ?? []) as unknown as { status: EntryStatus; groups: { id: string; slug: string; name: string; motto: string | null } | null }[];
  const deeds = (reports ?? []) as unknown as (MissionReport & {
    adventures: { title: string } | null;
    groups: { slug: string; name: string } | null;
  })[];

  const current = tabs.some((t) => t.id === tab) ? tab : "resumen";
  const leagueShare = shareLeague({
    name: league.name,
    tagline: league.tagline,
    systemLabel: systemLabel(league.game_system),
  });

  return (
    <>
      <section className="hero-banner">
        {league.banner_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={league.banner_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        )}
        <div className="relative mx-auto flex min-h-[min(48vh,calc(100vh-var(--hud-h)-10rem))] max-w-5xl flex-col items-center justify-center px-4 py-14 text-center">
          <p className="label motion-rise">Convocatoria de liga</p>
          <div className="motion-rise motion-rise-delay-1">
            <LeagueStatusBadge status={league.status} />
          </div>
          <h1 className="title-epic mt-4 text-4xl md:text-6xl motion-rise motion-rise-delay-1">{league.name}</h1>
          {league.tagline && (
            <p className="subtitle-flavor mx-auto mt-4 max-w-2xl text-lg md:text-xl motion-rise motion-rise-delay-2">{league.tagline}</p>
          )}
          <p className="mt-4 text-muted motion-rise motion-rise-delay-2">
            {fmtDate(league.starts_on)} – {fmtDate(league.ends_on)}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2 motion-rise motion-rise-delay-2">
            <ShareMenu
              url={absoluteUrl(`/ligas/${league.slug}`)}
              title={leagueShare.title}
              text={leagueShare.text}
              textX={leagueShare.textX}
              cardType="league"
              cardId={league.id}
            />
            {profile && (
              <Link href={`/jugador/heroes/nuevo?liga=${league.slug}`} className="btn btn-sm">
                <Icon name="anvil-impact" /> Forjar para esta liga
              </Link>
            )}
          </div>
          <AdminActions
            className="mt-4 motion-rise motion-rise-delay-2"
            actions={[
              { href: `/admin/ligas/${league.id}`, label: "Editar liga", variant: "btn-blood" },
              { href: `/admin/ligas/${league.id}/tienda`, label: "Tienda (admin)" },
              { href: `/admin/ligas/${league.id}/stats`, label: "Estadísticas" },
            ]}
          />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10">
        <LeagueTabs
          slug={league.slug}
          tabs={tabs}
          current={current}
          extra={[
            ...(league.shop_enabled
              ? [{ href: `/ligas/${league.slug}/tienda`, label: "Tienda", icon: "open-treasure-chest" as const }]
              : []),
            { href: `/jugador/heroes/nuevo?liga=${league.slug}`, label: "Forjar", icon: "anvil-impact" as const },
          ]}
        />

        {current === "resumen" && (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <article className="parchment">
                {league.description ? <RichText text={league.description} dropCap /> : <p>El Consejo aún no ha redactado el pregón de esta liga.</p>}
              </article>
            </div>
            <div className="flex flex-col gap-8">
              <Panel title="Datos de la liga" icon="spell-book">
                <dl className="text-sm">
                  <div className="stat-line"><dt>Formato</dt><dd>{league.format === "oneshot" ? "One-shot" : "Temporada"}</dd></div>
                  <div className="stat-line"><dt>Sistema</dt><dd><SystemSeal system={league.game_system} /></dd></div>
                  <div className="stat-line"><dt>Periodicidad</dt><dd>{league.periodicity ?? "—"}</dd></div>
                  <div className="stat-line"><dt>Nivel máximo</dt><dd>{league.max_level ?? "—"}</dd></div>
                  <div className="stat-line"><dt>Aventuras</dt><dd>{adventures.length}</dd></div>
                  <div className="stat-line"><dt>Compañías</dt><dd>{enrolled.filter((e) => e.status === "aprobada").length}</dd></div>
                </dl>
                <h4 className="label mb-2 mt-5">Puntuación</h4>
                <dl className="text-sm">
                  <div className="stat-line"><dt>Por enemigo</dt><dd>{fmtNum(league.points_per_enemy, 2)}</dd></div>
                  <div className="stat-line"><dt>Por moneda de oro</dt><dd>{fmtNum(league.points_per_gold, 3)}</dd></div>
                  <div className="stat-line"><dt>Por punto de PX</dt><dd>{fmtNum(league.points_per_xp, 3)}</dd></div>
                  <div className="stat-line"><dt>Por misión</dt><dd>{fmtNum(league.points_per_mission, 2)}</dd></div>
                  <div className="stat-line"><dt>Por héroe caído</dt><dd className="text-blood-bright">−{fmtNum(league.death_penalty, 2)}</dd></div>
                </dl>
                <p className="mt-3 text-xs text-muted">
                  Cada misión puede llevar un multiplicador de puntos (definido por el Consejo).
                </p>
                {league.scoring_notes && (
                  <p className="mt-2 text-sm text-muted">{league.scoring_notes}</p>
                )}
              </Panel>
              <Panel title="Premios" icon="open-treasure-chest">
                {league.prizes ? <div className="text-sm"><RichText text={league.prizes} /></div> : <Empty>Esta liga se disputa por la gloria.</Empty>}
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
        )}

        {current === "reglas" && (
          <article className="parchment mx-auto max-w-3xl">
            <h2>Reglas de la liga</h2>
            {league.rules ? <RichText text={league.rules} /> : <p>Las reglas aún no se han publicado.</p>}
            <h2>Periodicidad</h2>
            <p>{league.periodicity ?? "Por anunciar."}</p>
            {league.prizes && (
              <>
                <h2>Premios</h2>
                <RichText text={league.prizes} />
              </>
            )}
          </article>
        )}

        {current === "heroes" && (
          <article className="parchment mx-auto max-w-3xl">
            <h2>Pautas para crear héroes</h2>
            {league.hero_creation_guidelines ? <RichText text={league.hero_creation_guidelines} /> : <p>El Consejo aún no ha publicado las pautas.</p>}
            {league.max_level && <p><strong>Nivel máximo en esta liga:</strong> {league.max_level}.</p>}
            <p><em>Recuerda: tu director de grupo debe validar a tu héroe antes de que pueda participar en una misión.</em></p>
          </article>
        )}

        {current === "aventuras" && (
          <div className="flex flex-col gap-8">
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
                    <IconSlot name={a.difficulty >= 5 ? "dragon-head" : a.difficulty >= 3 ? "crowned-skull" : "dungeon-gate"} size={44} tone={a.difficulty >= 4 ? "blood" : "gold"} />
                    <p className="label">Misión {i + 1}{league.format === "oneshot" ? " · one-shot" : ""}</p>
                  </div>
                  <h3 className="mt-1 text-xl">{a.title}</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted">
                    <Skulls n={a.difficulty} />
                    {a.recommended_level && <span>Nivel {a.recommended_level}</span>}
                    {a.map_label && <span>{a.map_label}</span>}
                    {(a.available_from || a.available_until) && (
                      <span>{fmtDate(a.available_from, { day: "numeric", month: "short" })} – {fmtDate(a.available_until, { day: "numeric", month: "short" })}</span>
                    )}
                  </div>
                  {a.summary && <p className="subtitle-flavor mt-3">{a.summary}</p>}
                  {a.description && <div className="mt-3 text-sm"><RichText text={a.description} /></div>}
                </Panel>
              ))}
            </div>
          </div>
        )}

        {current === "clasificacion" && (
          <div className="flex flex-col gap-10">
            <Panel title="Compañías" icon="swords-emblem"><GroupRankTable rows={groupStats} /></Panel>
            <Panel title="Héroes" icon="horned-helm"><HeroRankTable rows={heroStats} /></Panel>
          </div>
        )}

        {current === "gestas" && (
          <div className="flex flex-col gap-6">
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
                {d.summary && <div className="subtitle-flavor mt-3 not-italic text-bone/90"><RichText text={d.summary} /></div>}
              </Panel>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
