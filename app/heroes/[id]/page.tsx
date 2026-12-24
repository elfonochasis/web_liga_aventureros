import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { Hero, HeroInventoryItem, HeroSpellRow, ReportResult } from "@/lib/types";
import { Empty, HeroStatusBadge, Panel, Portrait, ValidatedBadge } from "@/components/ui";
import { RichText } from "@/components/RichText";
import { SystemSeal } from "@/components/SystemSeal";
import { resolveGameSystem } from "@/lib/rules";
import { getBundleAsync, hydrateRules } from "@/lib/rules/db";
import { shownArmorClass } from "@/lib/heroes/load";
import { fmtDate, fmtNum, heroStatusLabel } from "@/lib/format";
import { HeroCombatStats } from "@/components/HeroCombatStats";
import { ShareMenu } from "@/components/ShareMenu";
import { SocialBlock } from "@/components/SocialBlock";
import { absoluteUrl } from "@/lib/site";
import { socialMetadata } from "@/lib/og-meta";
import { shareHero } from "@/lib/share-copy";
import { HeroAbilitiesPanel } from "@/components/HeroAbilitiesPanel";
import { HeroAttrSockets, HeroSheetVitalsStrip } from "@/components/HeroAttrSockets";
import { HeroPublicGear } from "@/components/HeroPublicGear";
import { HeroSheetMode, HeroSheetToggle, HeroSheetViews } from "@/components/HeroSheetMode";
import { SectionTabs } from "@/components/SectionTabs";
import { heroFieldVisibility, heroIdentityLine } from "@/lib/heroes/fields";
import { preferImportedRows, spellMatchKey } from "@/lib/rules/foundry/names";
import { gestaPublicPath, groupPublicPath, heroPublicPath, resolvePublicSlug } from "@/lib/slugs";

type Row = ReportResult & {
  mission_reports: {
    id: string;
    slug: string;
    played_on: string;
    status: string;
    adventures: { title: string } | null;
    leagues: { name: string; slug: string } | null;
  };
};

type HeroFull = Hero & {
  owner: { display_name: string } | null;
  groups: { id: string; name: string; slug: string } | null;
};

/** Ficha pública completa (caché compartida; la usan metadatos y página). */
const getHeroPage = cachedPublic("hero-page", async (param: string) => {
  const supabase = publicClient();
  const { row, redirectToSlug } = await resolvePublicSlug(supabase, "heroes", param);
  const empty = { row, redirectToSlug, hero: null as HeroFull | null, rr: [] as Row[], inv: [] as HeroInventoryItem[], spellRows: [] as HeroSpellRow[] };
  if (!row || redirectToSlug) return empty;
  const [{ data: h }, { data: rr }, { data: inv }, { data: spellRows }] = await Promise.all([
    supabase
      .from("heroes")
      .select("*, owner:profiles!heroes_owner_id_fkey(display_name), groups(id, name, slug)")
      .eq("id", row.id)
      .maybeSingle(),
    supabase
      .from("report_results")
      .select("*, mission_reports!inner(id, slug, played_on, status, adventures(title), leagues(name, slug))")
      .eq("hero_id", row.id)
      .eq("mission_reports.status", "validado"),
    supabase.from("hero_inventory").select("*").eq("hero_id", row.id).order("created_at"),
    supabase.from("hero_spells").select("*").eq("hero_id", row.id),
  ]);
  return {
    ...empty,
    hero: (h as HeroFull | null) ?? null,
    rr: (rr ?? []) as Row[],
    inv: (inv ?? []) as HeroInventoryItem[],
    spellRows: (spellRows ?? []) as HeroSpellRow[],
  };
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id: param } = await params;
  const { row } = await getHeroPage(param);
  if (!row) return { title: "Héroe" };
  const data = row as unknown as Hero;
  const identity = heroIdentityLine({
    game_system: data.game_system,
    class: data.class,
    ancestry: data.ancestry,
    extra: [data.level ? `nivel ${data.level}` : null],
  });
  return socialMetadata({
    title: data.name,
    description: identity || "Héroe de la Liga",
    path: heroPublicPath(data.slug),
    imagePath: `/og/card?type=hero&id=${encodeURIComponent(data.id)}`,
  });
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
  const { id: param } = await params;
  const { row, redirectToSlug, hero: data, rr, inv, spellRows } = await getHeroPage(param);
  if (!row) notFound();
  if (redirectToSlug) permanentRedirect(heroPublicPath(redirectToSlug));
  if (!data) notFound();
  const hero = data;
  await hydrateRules();
  const bundle = await getBundleAsync(resolveGameSystem(hero.game_system));

  const results = ((rr ?? []) as Row[]).sort((a, b) => b.mission_reports.played_on.localeCompare(a.mission_reports.played_on));
  const inventory = (inv ?? []) as HeroInventoryItem[];
  const knownSpells = (spellRows ?? []) as HeroSpellRow[];
  const derivedAc = shownArmorClass(hero, inventory);
  const vis = heroFieldVisibility(hero.game_system);
  const catalogItems = preferImportedRows([
    ...bundle.catalogs.weapons,
    ...bundle.catalogs.armor,
    ...bundle.catalogs.gear,
    ...bundle.catalogs.magicItems,
  ]);
  const catalogSpells = preferImportedRows(bundle.catalogs.spells, spellMatchKey);

  const totals = results.reduce(
    (t, r) => ({ e: t.e + r.enemies_defeated, g: t.g + Number(r.treasure_gold), x: t.x + r.xp_gained }),
    { e: 0, g: 0, x: 0 },
  );
  const fallen = hero.status === "caido";
  const nameTone = fallen ? "t-red" : hero.status === "retirado" ? "t-grey" : "";
  const hpPct = hero.hp_max > 0 ? Math.min(100, Math.round((hero.hp / hero.hp_max) * 100)) : 0;
  const hp = fallen ? "hp-dead" : hero.status === "retirado" ? "hp-retired" : "hp-ok";
  const publicPath = heroPublicPath(hero.slug);
  const heroShare = shareHero({
    name: hero.name,
    className: hero.class,
    ancestry: hero.ancestry,
    groupName: hero.groups?.name,
    status: hero.status,
  });

  return (
    <div className="hero-sheet page-shell mx-auto max-w-6xl px-4 py-3">
      <HeroSheetMode>
      {/* Cabecera compacta: el nombre y las acciones; PG/CA y atributos van bajo las pestañas. */}
      <header className="hero-sheet-head">
        <div className="hero-sheet-head__row">
          <h1 className={`title-tool text-2xl sm:text-3xl ${nameTone}`}>{hero.name}</h1>
          <HeroSheetToggle />
        </div>
        <div className="hero-sheet-head__row">
          <p className="hero-sheet-head__id">
            {heroIdentityLine({
              game_system: hero.game_system,
              class: hero.class,
              ancestry: hero.ancestry,
              extra: [`nivel ${hero.level}`, heroStatusLabel[hero.status].toLowerCase()],
            })}
          </p>
          <div className="hero-sheet-head__actions">
            <ShareMenu
              url={absoluteUrl(publicPath)}
              title={heroShare.title}
              text={heroShare.text}
              textX={heroShare.textX}
              cardType="hero"
              cardId={hero.id}
            />
            <a href={`/api/heroes/${hero.id}/pdf`} className="btn btn-sm">
              PDF Liga
            </a>
            <a href={`/api/heroes/${hero.id}/foundry`} className="btn btn-ghost btn-sm" title="Exportar la ficha para Foundry VTT">
              Foundry VTT
            </a>
          </div>
        </div>
      </header>

      {/* El modo Simple/Clásico envuelve todas las pestañas: Equipo lee la misma vista. */}
      <SectionTabs
        label="Secciones de la ficha"
        below={<HeroSheetVitalsStrip hero={hero} ac={derivedAc} />}
        tabs={[
          {
            id: "hoja",
            label: "Hoja",
            content: (
                <HeroSheetViews
                  classic={
                    <div className="flex flex-col gap-6">
                      {/* El muñeco es la hoja: biografía y rasgos quedan al lado, no encima. */}
                      <div className="grid items-start gap-6 md:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)]">
                        <HeroPublicGear
                          hero={hero}
                          inventory={inventory}
                          spells={knownSpells}
                          catalogItems={catalogItems}
                          catalogSpells={catalogSpells}
                          focus="personaje"
                        />
                        <div className="flex min-w-0 flex-col gap-6">
                          {fallen ? (
                            <div className="tomb self-start">
                              <p className="tomb-rip">Aquí yace</p>
                              <p className="tomb-name">{hero.name}</p>
                              <p className="text-sm">Cayó el {fmtDate(hero.died_at)}</p>
                              {hero.death_cause && <p className="mt-2">{hero.death_cause}</p>}
                              {hero.epitaph && <p className="tomb-epitaph mt-3">«{hero.epitaph}»</p>}
                            </div>
                          ) : (
                            <article className="parchment">
                              <h3>Biografía</h3>
                              {hero.backstory ? <RichText text={hero.backstory} /> : <p>Su historia aún está por escribir.</p>}
                            </article>
                          )}
                          <Panel title="Rasgos">
                            <HeroAbilitiesPanel hero={hero} title="" catalog={bundle.features} />
                          </Panel>
                        </div>
                      </div>
                      {fallen && hero.backstory && (
                        <article className="parchment">
                          <h3>Biografía</h3>
                          <RichText text={hero.backstory} />
                        </article>
                      )}
                    </div>
                  }
                  simple={
                    <>
                      <div className="grid gap-6 md:grid-cols-[180px_1fr]">
                        <aside className="hero-sheet-aside mx-auto w-full max-w-[180px] md:max-w-none">
                          <Portrait name={hero.name} url={hero.portrait_url} fallen={fallen} />
                          <div className={`hp-bar ${hp}`}><span style={{ width: fallen ? "100%" : `${hpPct}%` }} /></div>
                          <p className="mt-1 text-center text-sm text-bone">{hero.hp}/{hero.hp_max} PG · CA {derivedAc ?? hero.ac ?? "—"}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <HeroStatusBadge status={hero.status} />
                            <ValidatedBadge validated={hero.validated} />
                          </div>
                          <p className="mt-3"><SystemSeal system={hero.game_system} size="sm" short /></p>
                        </aside>

                        <div className="flex min-w-0 flex-col gap-6">
                          <Panel title="Registro" className="hero-sheet-registro">
                            <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                              <Stat label="Sistema"><SystemSeal system={hero.game_system} short /></Stat>
                              {vis.showAncestry && <Stat label={vis.ancestryLabel}>{hero.ancestry ?? "—"}</Stat>}
                              <Stat label={vis.classLabel}>{hero.class ?? "—"}</Stat>
                              <Stat label="Nivel">{hero.level}</Stat>
                              <Stat label="Alineamiento">{hero.alignment ?? "—"}</Stat>
                              {vis.showDeity && <Stat label="Deidad">{hero.deity ?? "—"}</Stat>}
                              <Stat label="PG">{hero.hp}/{hero.hp_max}</Stat>
                              <Stat label="CA">{derivedAc ?? hero.ac ?? "—"}</Stat>
                              <Stat label="Oro" tone="t-unique">{fmtNum(hero.gold)} mo</Stat>
                              <Stat label="Compañía">{hero.groups ? <Link href={groupPublicPath(hero.groups.slug)}>{hero.groups.name}</Link> : "Errante"}</Stat>
                              <Stat label="Jugador">{hero.owner?.display_name ?? "—"}</Stat>
                              <Stat label="En la Liga desde">{fmtDate(hero.created_at, { month: "short", year: "numeric" })}</Stat>
                            </dl>
                            <div className="mt-4">
                              <HeroAttrSockets hero={hero} />
                            </div>
                            <h3 className="label mb-2 mt-6">Hazañas</h3>
                            <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                              <Stat label="Misiones">{results.length}</Stat>
                              <Stat label="Enemigos abatidos" tone="t-red">{fmtNum(totals.e)}</Stat>
                              <Stat label="Oro recuperado" tone="t-unique">{fmtNum(totals.g)} mo</Stat>
                              <Stat label="Experiencia" tone="t-magic">{fmtNum(totals.x)} PX</Stat>
                            </dl>
                          </Panel>

                          <div className="grid items-start gap-6 xl:grid-cols-2">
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
                            <Panel title="Rasgos">
                              <HeroAbilitiesPanel hero={hero} title="" catalog={bundle.features} />
                            </Panel>
                          </div>
                        </div>
                      </div>

                      {fallen && hero.backstory && (
                        <article className="parchment mt-6">
                          <h3>Biografía</h3>
                          <RichText text={hero.backstory} />
                        </article>
                      )}
                    </>
                  }
                />
            ),
          },
          {
            id: "combate",
            label: "Combate",
            content: <HeroCombatStats hero={hero} inventory={inventory} bundle={bundle} />,
          },
          {
            id: "equipo",
            label: "Equipo",
            content: (
              <HeroPublicGear
                hero={hero}
                inventory={inventory}
                spells={knownSpells}
                catalogItems={catalogItems}
                catalogSpells={catalogSpells}
                focus="mochila"
              />
            ),
          },
          {
            id: "diario",
            label: "Diario",
            content: (
              <Panel title="Diario de misiones">
                {results.length === 0 && <Empty>Todavía no ha vuelto de ninguna misión.</Empty>}
                <ol className="flex flex-col">
                  {results.map((r) => (
                    <li key={r.id} className="border-b-2 border-black py-3 shadow-[0_1px_0_#2a241d] last:border-0 last:shadow-none">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <Link href={gestaPublicPath(r.mission_reports.slug)} className="font-semibold text-gold">
                          {r.mission_reports.adventures?.title}
                        </Link>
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
            ),
          },
          {
            id: "taberna",
            label: "Taberna",
            content: <SocialBlock targetType="hero" targetId={hero.id} path={publicPath} />,
          },
        ]}
      />
      </HeroSheetMode>
    </div>
  );
}
