import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { GroupStats, HeroStats, League } from "@/lib/types";
import { Empty, PageHeading, Panel, Portrait } from "@/components/ui";
import { IconSlot, type GameIconName } from "@/components/Icon";
import { GroupRankTable, HeroRankTable } from "@/components/RankTables";
import { fmtNum } from "@/lib/format";

export const metadata: Metadata = { title: "Clasificación" };

function Trophy({ title, icon, hero, value, unit }: { title: string; icon: GameIconName; hero?: HeroStats; value?: string; unit: string }) {
  return (
    <Panel className="text-center">
      <IconSlot name={icon} size={64} />
      <p className="label mt-2">{title}</p>
      {hero ? (
        <>
          <Portrait name={hero.hero_name} url={hero.portrait_url} fallen={hero.status === "caido"} className="mx-auto mt-4 w-24" />
          <Link href={`/heroes/${hero.hero_id}`} className="mt-3 block font-heading text-lg">{hero.hero_name}</Link>
          <p className="text-sm text-muted">{hero.group_name}</p>
          <p className="points mt-2 text-xl">{value} <span className="text-sm font-normal text-muted">{unit}</span></p>
        </>
      ) : (
        <Empty>Vacante</Empty>
      )}
    </Panel>
  );
}

export default async function RankingsPage({ searchParams }: { searchParams: Promise<{ liga?: string }> }) {
  const { liga } = await searchParams;
  const supabase = await createClient();
  const { data: leaguesData } = await supabase.from("leagues").select("*").neq("status", "borrador").order("starts_on", { ascending: false });
  const leagues = (leaguesData ?? []) as League[];
  const league =
    leagues.find((l) => l.slug === liga) ?? leagues.find((l) => l.status === "en_curso") ?? leagues[0];

  if (!league) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <PageHeading
          title="Clasificación"
          subtitle="El Salón de la Fama ordena compañías y héroes según gestas, enemigos y botín de cada liga."
          icon="laurels-trophy"
        />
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
        {leagues.length > 1 && (
          <nav className="flex flex-wrap justify-center gap-2">
            {leagues.map((l) => (
              <Link key={l.id} href={`/rankings?liga=${l.slug}`} className={`btn btn-sm ${l.id === league.id ? "btn-blood" : "btn-ghost"}`}>
                {l.name}
              </Link>
            ))}
          </nav>
        )}
      </PageHeading>

      <div className="mb-10 grid gap-6 md:grid-cols-3">
        <Trophy title="Azote de enemigos" icon="broadsword" hero={slayer} value={slayer && fmtNum(slayer.enemies_defeated)} unit="enemigos" />
        <Trophy title="Saqueador de tesoros" icon="open-treasure-chest" hero={rich} value={rich && fmtNum(rich.treasure_gold)} unit="mo" />
        <Trophy title="Veterano curtido" icon="spell-book" hero={wise} value={wise && fmtNum(wise.xp_gained)} unit="PX" />
      </div>

      <div className="flex flex-col gap-10">
        <Panel title="Clasificación de compañías" icon="swords-emblem"><GroupRankTable rows={groups} /></Panel>
        <Panel title="Clasificación de héroes" icon="horned-helm"><HeroRankTable rows={heroes} /></Panel>
      </div>
    </div>
  );
}
