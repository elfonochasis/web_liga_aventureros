import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { FallenHero, GroupStats, HeroStats, League } from "@/lib/types";
import { Empty, PageHeading, Panel, Portrait } from "@/components/ui";
import { Icon, IconSlot, type GameIconName } from "@/components/Icon";
import { GroupRankTable, HeroRankTable } from "@/components/RankTables";
import { fmtDate, fmtNum } from "@/lib/format";
import { heroPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Salón de la Fama" };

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
      <IconSlot name={icon} size={64} />
      <p className="label mt-2">{title}</p>
      {hero ? (
        <>
          <Portrait name={hero.hero_name} url={hero.portrait_url} fallen={hero.status === "caido"} className="mx-auto mt-4 w-24" />
          <Link href={heroPublicPath(hero.hero_slug)} className="mt-3 block font-heading text-lg">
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
    <nav className="flex flex-wrap justify-center gap-2">
      <Link
        href="/fama?tab=clasificacion"
        scroll={false}
        className={`btn btn-sm ${tab === "clasificacion" ? "btn-blood" : "btn-ghost"}`}
      >
        Clasificación
      </Link>
      <Link
        href="/fama?tab=cementerio"
        scroll={false}
        className={`btn btn-sm ${tab === "cementerio" ? "btn-blood" : "btn-ghost"}`}
      >
        Cementerio
      </Link>
    </nav>
  );

  if (tab === "cementerio") {
    const supabase = await createClient();
    let fallenQuery = supabase.from("fallen_heroes").select("*").order("died_at", { ascending: false });
    const search = sp.q?.trim().replace(/[%_]/g, "") ?? "";
    if (search) {
      fallenQuery = fallenQuery.or(`name.ilike.%${search}%,class.ilike.%${search}%,death_cause.ilike.%${search}%`);
    }
    const { data } = await fallenQuery;
    const fallen = (data ?? []) as FallenHero[];

    return (
      <div className="graveyard min-h-screen">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <PageHeading
            title="Salón de la Fama"
            subtitle="Clasificación por gestas y memoria de quienes no volvieron del camino."
          >
            {tabNav}
            <Icon name="graveyard" size={96} className="mx-auto mb-4 mt-6 text-[#9fb0c4] opacity-80" />
            <div className="flex justify-center gap-6" aria-hidden>
              <span className="candle" />
              <span className="candle" />
              <span className="candle" />
            </div>
          </PageHeading>

          <form className="mb-10 mx-auto max-w-md" action="/fama" method="get">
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

          <div className="grid items-start gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
                    {fmtDate(f.created_at, { month: "short", year: "numeric" })} –{" "}
                    {fmtDate(f.died_at, { month: "short", year: "numeric" })}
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
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: leaguesData } = await supabase
    .from("leagues")
    .select("*")
    .neq("status", "borrador")
    .order("starts_on", { ascending: false });
  const leagues = (leaguesData ?? []) as League[];
  // Sin ?liga: abrir una liga con gestas validadas (la en curso si las tiene; si no,
  // la más reciente con datos). Abrir una liga aún sin informes muestra un Salón vacío.
  const { data: statsRows } = await supabase.from("group_league_stats").select("league_id");
  const withStats = new Set((statsRows ?? []).map((r) => r.league_id as string));
  const league =
    leagues.find((l) => l.slug === sp.liga) ??
    leagues.find((l) => l.status === "en_curso" && withStats.has(l.id)) ??
    leagues.find((l) => withStats.has(l.id)) ??
    leagues.find((l) => l.status === "en_curso") ??
    leagues[0];

  if (!league) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <PageHeading
          title="Salón de la Fama"
          subtitle="El Salón ordena compañías y héroes según gestas, enemigos y botín de cada liga."
          icon="laurels-trophy"
          helpKey="stats"
        >
          {tabNav}
        </PageHeading>
        <Empty>Todavía no hay ligas en marcha.</Empty>
      </div>
    );
  }

  const [{ data: gs }, { data: hs }] = await Promise.all([
    supabase.from("group_league_stats").select("*").eq("league_id", league.id).order("points", { ascending: false }),
    supabase.from("hero_league_stats").select("*").eq("league_id", league.id).order("points", { ascending: false }),
  ]);
  const groups = (gs ?? []) as GroupStats[];
  const heroes = (hs ?? []) as HeroStats[];
  const top = (key: keyof Pick<HeroStats, "enemies_defeated" | "treasure_gold" | "xp_gained">) =>
    [...heroes].sort((a, b) => Number(b[key]) - Number(a[key]))[0];
  const slayer = top("enemies_defeated");
  const rich = top("treasure_gold");
  const wise = top("xp_gained");

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <PageHeading
        title="Salón de la Fama"
        subtitle={`${league.name}: ranking de compañías y héroes por gestas selladas.`}
        icon="laurels-trophy"
        helpKey="stats"
      >
        {tabNav}
        {leagues.length > 1 && (
          <nav className="mt-4 flex flex-wrap justify-center gap-2">
            {leagues.map((l) => (
              <Link
                key={l.id}
                href={`/fama?tab=clasificacion&liga=${l.slug}`}
                className={`btn btn-sm ${l.id === league.id ? "btn-blood" : "btn-ghost"}`}
              >
                {l.name}
              </Link>
            ))}
          </nav>
        )}
      </PageHeading>

      {heroes.length === 0 ? (
        <p className="dialog-box mb-10 justify-center text-center">
          Aún no hay gestas validadas en esta liga: los trofeos se entregan cuando el Consejo sella los primeros informes.
        </p>
      ) : (
      <div className="mb-10 grid gap-6 md:grid-cols-3">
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

      <div className="flex flex-col gap-10">
        <Panel title="Clasificación de compañías" icon="swords-emblem">
          <GroupRankTable rows={groups} />
        </Panel>
        <Panel title="Clasificación de héroes" icon="horned-helm">
          <HeroRankTable rows={heroes} />
        </Panel>
      </div>
    </div>
  );
}