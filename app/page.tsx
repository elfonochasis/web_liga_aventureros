import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import type { Chronicle, FallenHero, GroupStats, League } from "@/lib/types";
import { Empty, Flash, LeagueStatusBadge, Panel } from "@/components/ui";
import { GroupRankTable } from "@/components/RankTables";
import { Icon } from "@/components/Icon";
import { AdminActions } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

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
  const supabase = await createClient();
  const { profile } = await getViewer();

  const [{ data: leaguesData }, { data: chroniclesData }, { data: fallenData }, { data: wallData }] = await Promise.all([
    supabase.from("leagues").select("*").neq("status", "borrador").order("starts_on", { ascending: false }),
    supabase.from("chronicles").select("*").eq("published", true).order("published_at", { ascending: false }).limit(4),
    supabase.from("fallen_heroes").select("*").order("died_at", { ascending: false }).limit(5),
    supabase
      .from("activity_events")
      .select("id, kind, title, summary, url_path, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);
  const leagues = (leaguesData ?? []) as League[];
  const chronicles = (chroniclesData ?? []) as Chronicle[];
  const fallen = (fallenData ?? []) as FallenHero[];
  const wall = wallData ?? [];

  const featured = leagues.find((l) => l.status === "en_curso") ?? leagues.find((l) => l.status === "inscripcion") ?? leagues[0];
  let groupRanking: GroupStats[] = [];
  if (featured) {
    const { data } = await supabase.from("group_league_stats").select("*").eq("league_id", featured.id).order("points", { ascending: false }).limit(6);
    groupRanking = (data ?? []) as GroupStats[];
  }

  return (
    <>
      {/* Pantalla de título */}
      <section className="mx-auto flex min-h-[calc(100vh-var(--hud-h)-24px)] max-w-4xl flex-col items-center justify-center px-4 py-12 text-center">
        {(sp.ok || sp.err) && (
          <div className="mb-6 w-full max-w-xl text-left">
            <Flash ok={sp.ok} err={sp.err} />
          </div>
        )}
        <h1 className="title-epic text-6xl sm:text-7xl md:text-[104px]">La Marca del Este</h1>
        <p className="gothic mt-3 text-3xl text-gold-bright sm:text-4xl">Liga de Aventureros</p>
        <p className="mt-5 max-w-2xl text-lg text-bone">
          Juego organizado de <span className="text-gold">Aventuras en la Marca del Este</span> y{" "}
          <span className="text-gold">Crónicas de la Marca del Este</span>: compañías, misiones, gestas y cementerio.
        </p>
        <ul className="main-menu mt-10">
          <MenuItem href="/ligas">Ligas</MenuItem>
          <MenuItem href="/rankings">Salón de la Fama</MenuItem>
          <MenuItem href="/companias">Compañías</MenuItem>
          <MenuItem href="/cronicas">Crónicas</MenuItem>
          <MenuItem href="/gestas">Muro de gestas</MenuItem>
          <MenuItem href="/cementerio">Cementerio</MenuItem>
          {profile ? <MenuItem href="/jugador">Mis héroes</MenuItem> : <MenuItem href="/registro">Unirse a la Liga</MenuItem>}
        </ul>
        {featured && (
          <p className="mt-10 text-sm text-muted">
            <span className="t-unique">{featured.name}</span> · <LeagueStatusBadge status={featured.status} />
          </p>
        )}
        <AdminActions
          className="mt-6"
          actions={[
            { href: "/admin/ligas#nueva", label: "Convocar liga", variant: "btn-blood" },
            { href: "/admin/cronicas#nueva", label: "Nueva crónica" },
            { href: "/admin", label: "Salón del Consejo" },
          ]}
        />
      </section>

      <div className="mx-auto max-w-7xl px-4">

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
                <GroupRankTable rows={groupRanking} />
                <div className="mt-4 text-right">
                  <Link href={`/ligas/${featured.slug}?tab=clasificacion`} className="btn btn-sm">Clasificación completa</Link>
                </div>
              </Panel>
            ) : (
              <Panel title="Ligas">
                <Empty>Todavía no hay ninguna liga convocada.</Empty>
              </Panel>
            )}

            <Panel title="Crónicas">
              {chronicles.length === 0 && <Empty>Aún no se ha escrito ninguna crónica.</Empty>}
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
              {wall.length === 0 && <Empty>El muro aún está en silencio.</Empty>}
              <ul className="flex flex-col">
                {wall.map((ev) => (
                  <li key={ev.id} className="border-b-2 border-black py-3 shadow-[0_1px_0_#2a241d] last:border-0 last:shadow-none">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <Link href={ev.url_path} className="text-lg font-semibold">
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
              {leagues.length === 0 && <Empty>Sin ligas.</Empty>}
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
              {fallen.length === 0 && <Empty>Nadie ha caído todavía.</Empty>}
              <ul className="flex flex-col gap-3">
                {fallen.map((f) => (
                  <li key={f.id}>
                    <Link href={`/heroes/${f.id}`} className="t-red font-semibold">{f.name}</Link>
                    <span className="t-grey"> · {[f.class, f.level ? `nv ${f.level}` : null].filter(Boolean).join(" ")}</span>
                    {f.death_cause && <p className="text-sm text-muted">{f.death_cause}</p>}
                  </li>
                ))}
              </ul>
              {fallen.length > 0 && (
                <div className="mt-4 text-right">
                  <Link href="/cementerio" className="btn btn-sm">Cementerio</Link>
                </div>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}
