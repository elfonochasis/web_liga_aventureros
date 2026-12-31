import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import { getViewer } from "@/lib/auth";
import type { Chronicle, FallenHero, GroupStats, League } from "@/lib/types";
import { Empty, Flash, LeagueStatusBadge, Panel } from "@/components/ui";
import { ActivityFeedList } from "@/components/ActivityFeedList";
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

/** Código de módulo para la cubierta: iniciales de la liga y año de inicio («LI-27»). */
function leagueCode(l: Pick<League, "name" | "starts_on">) {
  const words = l.name.split(/\s+/).filter((w) => /^\p{Lu}/u.test(w) && w !== "Marca");
  const initials = words.slice(0, 2).map((w) => w[0]).join("") || "L";
  const year = l.starts_on ? l.starts_on.slice(2, 4) : "";
  return year ? `${initials}-${year}` : initials;
}

export default async function Home({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { profile } = await getViewer();

  const { leagues, chronicles, fallen, wall, featured, groupRanking } = await getHomeData();

  return (
    <>
      {/* Portada: la cubierta de un módulo clásico con el mapa de la temporada. */}
      <section className="mx-auto max-w-6xl px-3 pt-4 sm:px-4 sm:pt-6">
        {(sp.ok || sp.err) && (
          <div className="mb-4">
            <Flash ok={sp.ok} err={sp.err} />
          </div>
        )}
        <div className="cover">
          <div className="cover__band">
            <span className="cover__code">{featured ? leagueCode(featured) : "LA"}</span>
            <span className="cover__kicker">{featured ? featured.name : "La Marca del Este"}</span>
            {featured && (
              <span className="cover__status">
                <LeagueStatusBadge status={featured.status} />
              </span>
            )}
          </div>
          <div className="cover__title">
            <h1>
              La Liga de <span>Aventureros</span>
            </h1>
            <p>
              Juego organizado para compañías de <em>Aventuras</em> y <em>Crónicas de la Marca del Este</em>.
            </p>
          </div>
          <div className="cover__map">
            <Image src="/mapas/calavera.webp" alt="" fill priority sizes="(max-width: 1152px) 100vw, 1120px" style={{ objectPosition: "center 32%" }} />
            {featured && (
              <p className="cover__stamp">
                <span>Del {fmtDate(featured.starts_on)}</span>
                <b>al {fmtDate(featured.ends_on)}</b>
              </p>
            )}
          </div>
          <div className="cover__foot">
            <p className="cover__note">Para compañías de aventureros · una temporada, muchas mesas</p>
            <div className="cover__actions">
              {profile ? (
                <Link href="/jugador" className="btn btn-blood">
                  <Icon name="visored-helm" size={18} /> Mis héroes
                </Link>
              ) : (
                <Link href="/registro" className="btn btn-blood">
                  <Icon name="quill-ink" size={18} /> Unirse a la Liga
                </Link>
              )}
              <Link href={featured ? `/ligas/${featured.slug}` : "/ligas"} className="btn">
                {featured ? "Ver la liga" : "Ver las ligas"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {!profile && (
        <section className="mx-auto max-w-6xl px-4 pt-10" aria-labelledby="como-empezar">
          <h2 id="como-empezar" className="encounters__title">Primeros encuentros</h2>
          <ol className="encounters">
            <li>
              <span className="encounters__n">1</span>
              <div>
                <Link href="/registro" className="encounters__t">Crea tu cuenta</Link>
                <p>Un correo y una contraseña bastan.</p>
              </div>
            </li>
            <li>
              <span className="encounters__n">2</span>
              <div>
                <Link href="/mesas?tab=recluta" className="encounters__t">Únete a una mesa</Link>
                <p>Pide el código a tu director o busca en el tablón de reclutamiento.</p>
              </div>
            </li>
            <li>
              <span className="encounters__n">3</span>
              <div>
                <Link href="/tutorial" className="encounters__t">Forja tu héroe</Link>
                <p>El asistente te guía paso a paso con las reglas del manual.</p>
              </div>
            </li>
          </ol>
        </section>
      )}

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

      <div className="mx-auto max-w-6xl px-4 pt-10 pb-12">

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
                  <li key={c.id} className="border-b-2 border-stone-light py-3 shadow-[0_1px_0_var(--line)] last:border-0 last:shadow-none">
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
              <ActivityFeedList items={wall} />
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