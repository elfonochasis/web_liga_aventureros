import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import { getViewer } from "@/lib/auth";
import type { Chronicle, FallenHero, GroupStats, League } from "@/lib/types";
import { Empty, Flash, LeagueStatusBadge, Panel } from "@/components/ui";
import { GroupRankTable } from "@/components/RankTables";
import { Icon } from "@/components/Icon";
import { AdminActions } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { alternates: { canonical: "/" } };
import { heroPublicPath } from "@/lib/slugs";
import { SystemSeal } from "@/components/SystemSeal";

/**
 * Datos de portada: iguales para cualquier visitante → caché pública compartida
 * (se invalida en cada Server Action que cambie datos; caduca sola a los 5 min).
 */
const getHomeData = cachedPublic("home", async () => {
  const supabase = publicClient();
  const [{ data: leaguesData }, { data: chroniclesData }, { data: fallenData }, { data: wallData }] = await Promise.all([
    supabase
      .from("leagues")
      .select("id, name, slug, status, tagline, starts_on, ends_on, game_system")
      .neq("status", "borrador")
      .order("starts_on", { ascending: false }),
    supabase
      .from("chronicles")
      .select("id, title, slug, excerpt, published_at")
      .eq("published", true)
      .order("published_at", { ascending: false })
      .limit(4),
    supabase
      .from("fallen_heroes")
      .select("id, slug, name, class, level, death_cause, died_at")
      .order("died_at", { ascending: false })
      .limit(5),
    supabase
      .from("activity_events")
      .select("id, kind, title, summary, url_path, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);
  const leagues = (leaguesData ?? []) as League[];
  const featured = leagues.find((l) => l.status === "en_curso") ?? leagues.find((l) => l.status === "inscripcion") ?? leagues[0];
  let groupRanking: GroupStats[] = [];
  if (featured) {
    const { data } = await supabase
      .from("group_league_stats")
      .select("league_id, group_id, group_slug, group_name, motto, emblem_url, missions, enemies_defeated, treasure_gold, xp_gained, fallen, points")
      .eq("league_id", featured.id)
      .order("points", { ascending: false })
      .limit(6);
    groupRanking = (data ?? []) as GroupStats[];
  }
  return {
    leagues,
    featured,
    groupRanking,
    chronicles: (chroniclesData ?? []) as Chronicle[],
    fallen: (fallenData ?? []) as FallenHero[],
    wall: (wallData ?? []) as { id: string; kind: string; title: string; summary: string | null; url_path: string | null; created_at: string }[],
  };
});

function MenuItem({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href}>
        <Icon name="pentacle" size={32} className="sel" />
        {children}
        <Icon name="pentacle" size={32} className="sel" />
      </Link>
    </li>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { profile } = await getViewer();

  const { leagues, chronicles, fallen, wall, featured, groupRanking } = await getHomeData();

  return (
    <>
      {/* Pantalla de título: logo de la iniciativa + menú en un solo primer viewport */}
      <section className="mx-auto flex min-h-[calc(100vh-var(--hud-h)-24px)] max-w-4xl flex-col items-center justify-center px-4 py-12 text-center">
        {(sp.ok || sp.err) && (
          <div className="motion-rise mb-6 w-full max-w-xl text-left">
            <Flash ok={sp.ok} err={sp.err} />
          </div>
        )}
        <div className="brand-logo-wrap motion-rise">
          {/* Asset blanco sobre transparente (sin CSS invert); ?v evita caché del PNG antiguo. */}
          <Image
            src="/brand/logia-aventureros.png?v=twotone2"
            alt="Logia de Aventureros de La Marca del Este"
            width={1024}
            height={484}
            priority
            className="brand-logo h-auto w-full max-w-[min(92vw,560px)]"
            sizes="(max-width: 640px) 92vw, 560px"
          />
        </div>
        <h1 className="sr-only">La Marca del Este · Liga de Aventureros</h1>
        <div className="mt-6 max-w-xl space-y-3 text-left text-base leading-relaxed text-bone motion-rise motion-rise-delay-1 sm:text-center">
          <p>
            <strong className="text-gold-bright">Esta web es el marcador y la memoria</strong> de la Liga de
            Aventureros de La Marca del Este: el lugar donde las mesas de juego organizado dejan constancia de
            lo que ocurre en campaña.
          </p>
          <p className="text-muted-strong">
            Aquí las compañías inscriben héroes con hoja de <em>Aventuras</em> o <em>Crónicas</em>, reciben
            misiones puntuadas, suben gestas y se clasifican. También guardamos a quienes no volvieron.
          </p>
          <p className="text-sm text-muted">
            No es un foro ni un reglamento suelto: es la herramienta de la liga para jugar, puntuar y recordar.
          </p>
        </div>
        {!profile && (
          <p className="mt-4 max-w-md text-sm text-muted-strong motion-rise motion-rise-delay-2">
            Para empezar:{" "}
            <Link href="/registro" className="t-unique">
              crea tu cuenta
            </Link>
            , pide el código a tu mesa (o mira el{" "}
            <Link href="/mesas?tab=recluta" className="t-unique">
              tablón de reclutamiento
            </Link>
            ) y forja tu héroe.
          </p>
        )}
        {/* Menú de título: pocas entradas primarias; el resto vive en la consola inferior. */}
        <ul className="main-menu mt-10 motion-rise motion-rise-delay-2">
          {profile ? <MenuItem href="/jugador">Mis héroes</MenuItem> : <MenuItem href="/registro">Unirse a la Liga</MenuItem>}
          <MenuItem href="/ligas">Ligas</MenuItem>
          <MenuItem href="/fama">Salón de la Fama</MenuItem>
          <MenuItem href="/mesas">Mesas</MenuItem>
          <MenuItem href="/tutorial">Tutorial</MenuItem>
          <MenuItem href="/cronicas">Crónicas</MenuItem>
          <MenuItem href="/gestas">Muro de gestas</MenuItem>
        </ul>
        {featured && (
          <p className="mt-10 motion-rise motion-rise-delay-2">
            <Link href={`/ligas/${featured.slug}`} className="btn btn-sm">
              {featured.name}
            </Link>
            <span className="ml-3 align-middle text-sm text-muted-strong">
              <LeagueStatusBadge status={featured.status} />
            </span>
          </p>
        )}
      </section>

      {/* Acciones del Consejo fuera del primer viewport (no compiten con el menú de título). */}
      <div className="mx-auto max-w-4xl px-4">
        <AdminActions
          className="mb-8 justify-center"
          actions={[
            { href: "/admin/ligas#nueva", label: "Convocar liga", variant: "btn-blood" },
            { href: "/admin/cronicas#nueva", label: "Nueva crónica" },
            { href: "/admin", label: "Salón del Consejo" },
          ]}
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-12">

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="flex flex-col gap-8 lg:col-span-2">
            {featured ? (
              <Panel title={featured.status === "en_curso" ? "Liga en curso" : "Próxima liga"}>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="gothic text-4xl">
                    <Link href={`/ligas/${featured.slug}`}>{featured.name}</Link>
                  </h2>
                  <span className="text-sm text-muted">
                    {fmtDate(featured.starts_on)} – {fmtDate(featured.ends_on)}
                  </span>
                </div>
                {featured.tagline && <p className="mb-5 text-muted">{featured.tagline}</p>}
                <div className="mb-5">
                  <SystemSeal system={featured.game_system} size="md" />
                </div>
                <GroupRankTable rows={groupRanking} />
                <div className="mt-4 text-right">
                  <Link href={`/ligas/${featured.slug}?tab=clasificacion`} className="btn btn-sm">Clasificación completa</Link>
                </div>
              </Panel>
            ) : (
              <Panel title="Ligas">
                <Empty>Aún no hay Liga convocada. Cuando el Gran Maestre abra inscripciones, la verás aquí.</Empty>
              </Panel>
            )}

            <Panel title="Crónicas">
              {chronicles.length === 0 && <Empty>Todavía no hay Crónicas publicadas. El Consejo irá contando la campaña en esta sección.</Empty>}
              <ul className="flex flex-col">
                {chronicles.map((c) => (
                  <li key={c.id} className="border-b-2 border-black py-3 shadow-[0_1px_0_#2a241d] last:border-0 last:shadow-none">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <Link href={`/cronicas/${c.slug}`} className="text-lg font-semibold">{c.title}</Link>
                      <span className="text-sm text-muted">{fmtDate(c.published_at)}</span>
                    </div>
                    {c.excerpt && <p className="text-muted">{c.excerpt}</p>}
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Últimas gestas del muro">
              {wall.length === 0 && <Empty>Aún no hay gestas en el muro. Aparecerán cuando se validen informes de misión.</Empty>}
              <ul className="flex flex-col">
                {wall.map((ev) => (
                  <li key={ev.id} className="border-b-2 border-black py-3 shadow-[0_1px_0_#2a241d] last:border-0 last:shadow-none">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <Link href={ev.url_path ?? "/gestas"} className="text-lg font-semibold">
                        {ev.title}
                      </Link>
                      <span className="text-sm text-muted">{fmtDate(ev.created_at)}</span>
                    </div>
                    {ev.summary && <p className="line-clamp-2 text-muted">{ev.summary}</p>}
                  </li>
                ))}
              </ul>
              <div className="mt-4 text-right">
                <Link href="/gestas" className="btn btn-sm">
                  Muro completo
                </Link>
              </div>
            </Panel>
          </div>

          <div className="flex flex-col gap-8">
            <Panel title="Convocatorias">
              {leagues.length === 0 && <Empty>No hay Ligas visibles en este momento.</Empty>}
              <ul className="flex flex-col gap-3">
                {leagues.map((l) => (
                  <li key={l.id}>
                    <Link href={`/ligas/${l.slug}`} className="font-semibold">{l.name}</Link>
                    <div className="mt-1 flex items-center justify-between gap-2 text-sm text-muted">
                      <span>{fmtDate(l.starts_on, { month: "short", year: "numeric" })}</span>
                      <LeagueStatusBadge status={l.status} />
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Últimos caídos">
              {fallen.length === 0 && <Empty>El Cementerio está vacío. Que siga así un tiempo.</Empty>}
              <ul className="flex flex-col gap-3">
                {fallen.map((f) => (
                  <li key={f.id}>
                    <Link href={heroPublicPath(f.slug)} className="t-red font-semibold">{f.name}</Link>
                    <span className="t-grey"> · {[f.class, f.level ? `nv ${f.level}` : null].filter(Boolean).join(" ")}</span>
                    {f.death_cause && <p className="text-sm text-muted">{f.death_cause}</p>}
                  </li>
                ))}
              </ul>
              {fallen.length > 0 && (
                <div className="mt-4 text-right">
                  <Link href="/fama?tab=cementerio" className="btn btn-sm">Cementerio</Link>
                </div>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}