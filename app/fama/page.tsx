import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import Link from "next/link";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { FallenHero, GroupStats, HeroStats, League } from "@/lib/types";
import { Empty, PageHeading, PageShell, Panel, Portrait } from "@/components/ui";
import { Icon, IconSlot, type GameIconName } from "@/components/Icon";
import { GroupRankTable, HeroRankTable } from "@/components/RankTables";
import { fmtDate, fmtNum } from "@/lib/format";
import { heroPublicPath } from "@/lib/slugs";

export const metadata: Metadata = socialMetadata({
  title: "Salón de la Fama",
  description:
    "Clasificación de compañías y héroes de la Liga de Aventureros, y el cementerio de quienes cayeron en La Marca del Este.",
  path: "/fama",
});

const getFallen = cachedPublic("fame-fallen", async (search: string) => {
  let q = publicClient().from("fallen_heroes").select("*").order("died_at", { ascending: false });
  if (search) q = q.or(`name.ilike.%${search}%,class.ilike.%${search}%,death_cause.ilike.%${search}%`);
  const { data } = await q;
  return (data ?? []) as FallenHero[];
});

const getFameLeagues = cachedPublic("fame-leagues", async () => {
  const supabase = publicClient();
  const [{ data: leaguesData }, { data: statsRows }] = await Promise.all([
    supabase.from("leagues").select("*").neq("status", "borrador").order("starts_on", { ascending: false }),
    supabase.from("group_league_stats").select("league_id"),
  ]);
  return {
    leagues: (leaguesData ?? []) as League[],
    withStats: [...new Set((statsRows ?? []).map((r) => r.league_id as string))],
  };
});

const getFameRanking = cachedPublic("fame-ranking", async (leagueId: string) => {
  const supabase = publicClient();
  const [{ data: gs }, { data: hs }] = await Promise.all([
    supabase.from("group_league_stats").select("*").eq("league_id", leagueId).order("points", { ascending: false }),
    supabase.from("hero_league_stats").select("*").eq("league_id", leagueId).order("points", { ascending: false }),
  ]);
  return { groups: (gs ?? []) as GroupStats[], heroes: (hs ?? []) as HeroStats[] };
});

type FamaTab = "clasificacion" | "cementerio";

function parseTab(raw: string | undefined): FamaTab {
  return raw === "cementerio" ? "cementerio" : "clasificacion";
}

function Trophy({
  title,
  icon,
  hero,
  value,
  unit,
}: {
  title: string;
  icon: GameIconName;
  hero?: HeroStats;
  value?: string;
  unit: string;
}) {
  return (
    <Panel className="text-center">
      <IconSlot name={icon} size={40} />
      <p className="label mt-2">{title}</p>
      {hero ? (
        <>
          <Portrait name={hero.hero_name} url={hero.portrait_url} fallen={hero.status === "caido"} className="mx-auto mt-2 w-12" />
          <Link href={heroPublicPath(hero.hero_slug)} className="mt-2 block font-heading text-base">
            {hero.hero_name}
          </Link>
          <p className="text-sm text-muted">{hero.group_name}</p>
          <p className="points mt-2 text-xl">
            {value} <span className="text-sm font-normal text-muted">{unit}</span>
          </p>
        </>
      ) : (
        <Empty>Vacante</Empty>
      )}
    </Panel>
  );
}

export default async function FamaPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; liga?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const tab = parseTab(sp.tab);

  const tabNav = (
    <nav className="quiet-tabs" aria-label="Salón de la Fama">
      <Link
        href="/fama?tab=clasificacion"
        scroll={false}
        className={`quiet-tab ${tab === "clasificacion" ? "is-active" : ""}`}
        aria-current={tab === "clasificacion" ? "page" : undefined}
      >
        Clasificación
      </Link>
      <Link
        href="/fama?tab=cementerio"
        scroll={false}
        className={`quiet-tab ${tab === "cementerio" ? "is-active" : ""}`}
        aria-current={tab === "cementerio" ? "page" : undefined}
      >
        Cementerio
      </Link>
    </nav>
  );

  if (tab === "cementerio") {
    const search = sp.q?.trim().replace(/[%_,()]/g, "") ?? "";
    const fallen = await getFallen(search);

    return (
      <div className="graveyard min-h-screen">
        <PageShell width="list">
          <PageHeading
            title="Salón de la Fama"
            subtitle="Clasificación por gestas y memoria de quienes no volvieron del camino."
          >
            {tabNav}
            <Icon name="graveyard" size={48} className="mx-auto mb-2 mt-3 text-[#9fb0c4] opacity-80" />
            <div className="flex justify-center gap-6" aria-hidden>
              <span className="candle" />
              <span className="candle" />
              <span className="candle" />
            </div>
          </PageHeading>

          <form className="mb-6 mx-auto max-w-md" action="/fama" method="get">
            <input type="hidden" name="tab" value="cementerio" />
            <label className="field">
              <span>Buscar por nombre, clase o causa</span>
              <div className="flex gap-2">
                <input className="input flex-1" name="q" defaultValue={sp.q ?? ""} placeholder="Ej. guerrero, dragón…" />
                <button type="submit" className="btn">
                  Buscar
                </button>
              </div>
            </label>
          </form>

          {fallen.length === 0 && (
            <Empty>{search ? "Ningún héroe coincide con esa búsqueda." : "El camposanto está vacío. Por ahora."}</Empty>
          )}

          <div className="grid items-start gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {fallen.map((f) => (
              <Link key={f.id} href={heroPublicPath(f.slug)} className="card-link">
                <article className="tomb">
                  <Icon name="grim-reaper" size={32} className="mx-auto mb-1 text-[#a9a499]" />
                  <p className="tomb-rip">R.I.P.</p>
                  <h2 className="tomb-name">{f.name}</h2>
                  <p className="text-sm text-[#bdb8ac]">
                    {[f.ancestry, f.class].filter(Boolean).join(" ")} · nivel {f.level}
                  </p>
                  <p className="mt-2 text-xs tracking-widest text-[#a9a499]">
                    {/* created_at es el alta en la web, no el nacimiento del héroe. */}
                    Cayó en {fmtDate(f.died_at, { month: "short", year: "numeric" })}
                  </p>
                  <div className="mx-auto my-3 h-[2px] w-2/3 bg-[#3f3d39]" />
                  {f.death_cause && <p className="text-sm text-[#e3dfd5]">{f.death_cause}</p>}
                  {f.adventure_title && <p className="mt-1 text-xs text-[#a9a499]">en «{f.adventure_title}»</p>}
                  {f.epitaph && <p className="tomb-epitaph mt-3">"{f.epitaph}"</p>}
                  <p className="mt-4 text-xs text-[#9a958a]">
                    {f.group_name ? `${f.group_name} · ` : ""}jugado por {f.player_name}
                  </p>
                </article>
              </Link>
            ))}
          </div>
        </PageShell>
      </div>
    );
  }

  const { leagues, withStats } = await getFameLeagues();
  // Sin ?liga: abrir una liga con gestas validadas (la en curso si las tiene; si no,
  // la más reciente con datos). Abrir una liga aún sin informes muestra un Salón vacío.
  const league =
    leagues.find((l) => l.slug === sp.liga) ??
    leagues.find((l) => l.status === "en_curso" && withStats.includes(l.id)) ??
    leagues.find((l) => withStats.includes(l.id)) ??
    leagues.find((l) => l.status === "en_curso") ??
    leagues[0];

  if (!league) {
    return (
      <PageShell width="read">
        <PageHeading
          title="Salón de la Fama"
          subtitle="El Salón ordena compañías y héroes según gestas, enemigos y botín de cada liga."
          icon="laurels-trophy"
          helpKey="stats"
        >
          {tabNav}
        </PageHeading>
        <Empty>Todavía no hay ligas en marcha.</Empty>
      </PageShell>
    );
  }

  const { groups, heroes } = await getFameRanking(league.id);
  const top = (key: keyof Pick<HeroStats, "enemies_defeated" | "treasure_gold" | "xp_gained">) =>
    [...heroes].sort((a, b) => Number(b[key]) - Number(a[key]))[0];
  const slayer = top("enemies_defeated");
  const rich = top("treasure_gold");
  const wise = top("xp_gained");

  return (
    <PageShell width="list">
      <PageHeading
        title="Salón de la Fama"
        subtitle={`${league.name}: ranking de compañías y héroes por gestas selladas.`}
        icon="laurels-trophy"
        helpKey="stats"
      >
        {tabNav}
        {leagues.length > 1 && (
          <nav className="quiet-tabs mt-3" aria-label="Liga">
            {leagues.map((l) => (
              <Link
                key={l.id}
                href={`/fama?tab=clasificacion&liga=${l.slug}`}
                className={`quiet-tab ${l.id === league.id ? "is-active" : ""}`}
                aria-current={l.id === league.id ? "page" : undefined}
              >
                {l.name}
              </Link>
            ))}
          </nav>
        )}
      </PageHeading>

      <div className="flex flex-col">
      <div className="order-1 grid gap-6 lg:order-2 lg:grid-cols-2">
        <Panel title="Clasificación de compañías" icon="swords-emblem">
          <GroupRankTable rows={groups} />
        </Panel>
        <Panel title="Clasificación de héroes" icon="horned-helm">
          <HeroRankTable rows={heroes} />
        </Panel>
      </div>

      {heroes.length === 0 ? (
        <p className="dialog-box order-2 mt-4 justify-center text-center lg:order-1">
          Aún no hay gestas validadas en esta liga: los trofeos se entregan cuando el Consejo sella los primeros informes.
        </p>
      ) : (
      <div className="order-2 mt-4 grid gap-3 md:grid-cols-3 lg:order-1 lg:mb-4 lg:mt-0">
        <Trophy
          title="Azote de enemigos"
          icon="broadsword"
          hero={slayer}
          value={slayer && fmtNum(slayer.enemies_defeated)}
          unit="enemigos"
        />
        <Trophy
          title="Saqueador de tesoros"
          icon="open-treasure-chest"
          hero={rich}
          value={rich && fmtNum(rich.treasure_gold)}
          unit="mo"
        />
        <Trophy
          title="Veterano curtido"
          icon="spell-book"
          hero={wise}
          value={wise && fmtNum(wise.xp_gained)}
          unit="PX"
        />
      </div>
      )}
      </div>
    </PageShell>
  );
}