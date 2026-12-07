import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Hero, ReportResult } from "@/lib/types";
import { Empty, HeroStatusBadge, Panel, Portrait, ValidatedBadge } from "@/components/ui";
import { RichText } from "@/components/RichText";
import { fmtDate, fmtNum, heroStatusLabel } from "@/lib/format";

type Row = ReportResult & {
  mission_reports: {
    id: string;
    played_on: string;
    status: string;
    adventures: { title: string } | null;
    leagues: { name: string; slug: string } | null;
  };
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("heroes").select("name").eq("id", id).maybeSingle();
  return { title: data?.name ?? "Héroe" };
}

function Stat({ label, children, tone = "" }: { label: string; children: React.ReactNode; tone?: string }) {
  return (
    <div className="stat-line">
      <dt>{label}</dt>
      <dd className={tone}>{children}</dd>
    </div>
  );
}

export default async function HeroPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("heroes")
    .select("*, owner:profiles!heroes_owner_id_fkey(display_name), groups(id, name)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const hero = data as Hero & { owner: { display_name: string } | null; groups: { id: string; name: string } | null };

  const { data: rr } = await supabase
    .from("report_results")
    .select("*, mission_reports!inner(id, played_on, status, adventures(title), leagues(name, slug))")
    .eq("hero_id", id)
    .eq("mission_reports.status", "validado");
  const results = ((rr ?? []) as Row[]).sort((a, b) => b.mission_reports.played_on.localeCompare(a.mission_reports.played_on));

  const totals = results.reduce(
    (t, r) => ({ e: t.e + r.enemies_defeated, g: t.g + Number(r.treasure_gold), x: t.x + r.xp_gained }),
    { e: 0, g: 0, x: 0 },
  );
  const fallen = hero.status === "caido";
  const nameTone = fallen ? "t-red" : hero.status === "retirado" ? "t-grey" : "";
  const hp = fallen ? "hp-dead" : hero.status === "retirado" ? "hp-retired" : "hp-ok";

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <header className="mb-8 text-center">
        <h1 className={`title-epic text-5xl sm:text-6xl md:text-8xl ${nameTone}`}>{hero.name}</h1>
        <p className="mt-2 text-muted">
          {[hero.ancestry, hero.class].filter(Boolean).join(" ")} · nivel {hero.level} · {heroStatusLabel[hero.status].toLowerCase()}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr_1fr]">
        <aside className="mx-auto w-full max-w-[220px] lg:max-w-none">
          <Portrait name={hero.name} url={hero.portrait_url} fallen={fallen} />
          <div className={`hp-bar ${hp}`}><span style={{ width: fallen ? "100%" : "100%" }} /></div>
          <div className="mt-3 flex flex-wrap gap-2">
            <HeroStatusBadge status={hero.status} />
            <ValidatedBadge validated={hero.validated} />
          </div>
        </aside>

        <Panel title="Registro">
          <dl className="flex flex-col gap-1">
            <Stat label="Linaje">{hero.ancestry ?? "—"}</Stat>
            <Stat label="Clase">{hero.class ?? "—"}</Stat>
            <Stat label="Nivel">{hero.level}</Stat>
            <Stat label="Alineamiento">{hero.alignment ?? "—"}</Stat>
            <Stat label="Compañía">{hero.groups ? <Link href={`/grupos/${hero.groups.id}`}>{hero.groups.name}</Link> : "Errante"}</Stat>
            <Stat label="Jugador">{hero.owner?.display_name ?? "—"}</Stat>
            <Stat label="En la Liga desde">{fmtDate(hero.created_at, { month: "short", year: "numeric" })}</Stat>
          </dl>
          <h3 className="label mb-2 mt-6">Hazañas</h3>
          <dl className="flex flex-col gap-1">
            <Stat label="Misiones">{results.length}</Stat>
            <Stat label="Enemigos abatidos" tone="t-red">{fmtNum(totals.e)}</Stat>
            <Stat label="Oro recuperado" tone="t-unique">{fmtNum(totals.g)} mo</Stat>
            <Stat label="Experiencia" tone="t-magic">{fmtNum(totals.x)} PX</Stat>
          </dl>
        </Panel>

        {fallen ? (
          <div className="tomb self-start">
            <p className="tomb-rip">Aquí yace</p>
            <p className="tomb-name">{hero.name}</p>
            <p className="text-sm">Cayó el {fmtDate(hero.died_at)}</p>
            {hero.death_cause && <p className="mt-2">{hero.death_cause}</p>}
            {hero.epitaph && <p className="tomb-epitaph mt-3">«{hero.epitaph}»</p>}
          </div>
        ) : (
          <article className="parchment self-start">
            <h3>Biografía</h3>
            {hero.backstory ? <RichText text={hero.backstory} /> : <p>Su historia aún está por escribir.</p>}
          </article>
        )}
      </div>

      {fallen && hero.backstory && (
        <article className="parchment mt-8">
          <h3>Biografía</h3>
          <RichText text={hero.backstory} />
        </article>
      )}

      <Panel title="Diario de misiones" className="mt-8">
        {results.length === 0 && <Empty>Todavía no ha vuelto de ninguna misión.</Empty>}
        <ol className="flex flex-col">
          {results.map((r) => (
            <li key={r.id} className="border-b-2 border-black py-3 shadow-[0_1px_0_#2a241d] last:border-0 last:shadow-none">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold text-gold">{r.mission_reports.adventures?.title}</span>
                <span className="text-sm text-muted">
                  {fmtDate(r.mission_reports.played_on)}
                  {r.mission_reports.leagues && (
                    <> · <Link href={`/ligas/${r.mission_reports.leagues.slug}`}>{r.mission_reports.leagues.name}</Link></>
                  )}
                </span>
              </div>
              <p>
                <span className="t-red">{fmtNum(r.enemies_defeated)} enemigos</span>
                <span className="t-grey"> · </span>
                <span className="t-unique">{fmtNum(r.treasure_gold)} mo</span>
                <span className="t-grey"> · </span>
                <span className="t-magic">{fmtNum(r.xp_gained)} PX</span>
                {r.level_after && <span className="t-white"> · sube a nivel {r.level_after}</span>}
                {r.died && <span className="t-red"> · cayó en esta misión</span>}
              </p>
              {r.notable_deed && <p className="text-muted">«{r.notable_deed}»</p>}
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
