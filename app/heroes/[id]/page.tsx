import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { Hero, HeroInventoryItem, HeroSpellRow, ReportResult } from "@/lib/types";
import { Empty, HeroStatusBadge, Panel, Portrait, ValidatedBadge } from "@/components/ui";
import { RichText } from "@/components/RichText";
import { SystemSeal } from "@/components/SystemSeal";
import { attrMod, findSpell, resolveGameSystem, weaponCombatLine } from "@/lib/rules";
import { fmtDate, fmtNum, heroStatusLabel } from "@/lib/format";
import { HeroCombatStats } from "@/components/HeroCombatStats";
import { ShareMenu } from "@/components/ShareMenu";
import { SocialBlock } from "@/components/SocialBlock";
import { absoluteUrl } from "@/lib/site";
import { socialMetadata } from "@/lib/og-meta";
import { shareHero } from "@/lib/share-copy";
import { HeroAbilitiesPanel } from "@/components/HeroAbilitiesPanel";
import { GenericRuleCard, ItemRuleCard, SpellRuleCard } from "@/components/RuleCard";
import { heroFieldVisibility, heroIdentityLine } from "@/lib/heroes/fields";
import { findItem } from "@/lib/rules";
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

  const results = ((rr ?? []) as Row[]).sort((a, b) => b.mission_reports.played_on.localeCompare(a.mission_reports.played_on));
  const inventory = (inv ?? []) as HeroInventoryItem[];
  const equipped = inventory.filter((i) => i.equipped);
  const knownSpells = (spellRows ?? []) as HeroSpellRow[];
  const system = resolveGameSystem(hero.game_system);
  const vis = heroFieldVisibility(hero.game_system);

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
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <header className="mb-8 text-center">
        <h1 className={`title-epic text-5xl sm:text-6xl md:text-8xl ${nameTone}`}>{hero.name}</h1>
        <p className="mt-2 text-muted">
          {heroIdentityLine({
            game_system: hero.game_system,
            class: hero.class,
            ancestry: hero.ancestry,
            extra: [`nivel ${hero.level}`, heroStatusLabel[hero.status].toLowerCase()],
          })}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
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
      </header>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="mx-auto w-full max-w-[220px] lg:max-w-none">
          <Portrait name={hero.name} url={hero.portrait_url} fallen={fallen} />
          <div className={`hp-bar ${hp}`}><span style={{ width: fallen ? "100%" : `${hpPct}%` }} /></div>
          <p className="mt-1 text-center text-sm text-bone">{hero.hp}/{hero.hp_max} PG · CA {hero.ac ?? "—"}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <HeroStatusBadge status={hero.status} />
            <ValidatedBadge validated={hero.validated} />
          </div>
          <p className="mt-3"><SystemSeal system={hero.game_system} size="md" short /></p>
        </aside>

        <div className="flex min-w-0 flex-col gap-8">
        <Panel title="Registro">
          <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
            <Stat label="Sistema"><SystemSeal system={hero.game_system} short /></Stat>
            {vis.showAncestry && <Stat label={vis.ancestryLabel}>{hero.ancestry ?? "—"}</Stat>}
            <Stat label={vis.classLabel}>{hero.class ?? "—"}</Stat>
            <Stat label="Nivel">{hero.level}</Stat>
            <Stat label="Alineamiento">{hero.alignment ?? "—"}</Stat>
            {vis.showDeity && <Stat label="Deidad">{hero.deity ?? "—"}</Stat>}
            <Stat label="FUE">{hero.attr_str} ({attrMod(hero.attr_str) >= 0 ? "+" : ""}{attrMod(hero.attr_str)})</Stat>
            <Stat label="DES">{hero.attr_dex} ({attrMod(hero.attr_dex) >= 0 ? "+" : ""}{attrMod(hero.attr_dex)})</Stat>
            <Stat label="CON">{hero.attr_con} ({attrMod(hero.attr_con) >= 0 ? "+" : ""}{attrMod(hero.attr_con)})</Stat>
            <Stat label="INT">{hero.attr_int} ({attrMod(hero.attr_int) >= 0 ? "+" : ""}{attrMod(hero.attr_int)})</Stat>
            <Stat label="SAB">{hero.attr_wis} ({attrMod(hero.attr_wis) >= 0 ? "+" : ""}{attrMod(hero.attr_wis)})</Stat>
            <Stat label="CAR">{hero.attr_cha} ({attrMod(hero.attr_cha) >= 0 ? "+" : ""}{attrMod(hero.attr_cha)})</Stat>
            <Stat label="Oro" tone="t-unique">{fmtNum(hero.gold)} mo</Stat>
            <Stat label="Compañía">{hero.groups ? <Link href={groupPublicPath(hero.groups.slug)}>{hero.groups.name}</Link> : "Errante"}</Stat>
            <Stat label="Jugador">{hero.owner?.display_name ?? "—"}</Stat>
            <Stat label="En la Liga desde">{fmtDate(hero.created_at, { month: "short", year: "numeric" })}</Stat>
          </dl>
          <h3 className="label mb-2 mt-6">Hazañas</h3>
          <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
            <Stat label="Misiones">{results.length}</Stat>
            <Stat label="Enemigos abatidos" tone="t-red">{fmtNum(totals.e)}</Stat>
            <Stat label="Oro recuperado" tone="t-unique">{fmtNum(totals.g)} mo</Stat>
            <Stat label="Experiencia" tone="t-magic">{fmtNum(totals.x)} PX</Stat>
          </dl>
        </Panel>

        <div className="grid items-start gap-8 xl:grid-cols-2">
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
          <HeroAbilitiesPanel hero={hero} title="" />
        </Panel>
        </div>
        </div>
      </div>

      {fallen && hero.backstory && (
        <article className="parchment mt-8">
          <h3>Biografía</h3>
          <RichText text={hero.backstory} />
        </article>
      )}

      <div className="mt-8">
        <HeroCombatStats hero={hero} inventory={inventory} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <Panel title="Equipo visible">
          {equipped.length === 0 && <Empty>Nada equipado en público.</Empty>}
          <ul className="flex flex-col gap-1">
            {equipped.map((it) => {
              const catalog = it.catalog_id ? findItem(system, it.catalog_id) : undefined;
              const combat = it.kind === "weapon" ? weaponCombatLine(system, hero, it) : null;
              const combatMeta = combat
                ? `Ataque ${combat.attack} · Daño ${combat.damage} · Alcance ${combat.range}`
                : undefined;
              return (
                <li key={it.id}>
                  {catalog ? (
                    <ItemRuleCard item={catalog} qty={it.qty} equipped extraMeta={combatMeta} />
                  ) : (
                    <GenericRuleCard
                      title={it.name}
                      kind={it.kind}
                      meta={[`×${it.qty}`, combatMeta].filter(Boolean).join(" · ")}
                      description={it.notes}
                      defaultOpen
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Conjuros conocidos">
          {knownSpells.length === 0 && <Empty>Sin conjuros anotados.</Empty>}
          <ul className="flex flex-col gap-1">
            {knownSpells.slice(0, 30).map((row) => {
              const sp = findSpell(system, row.catalog_id);
              return (
                <li key={row.id}>
                  {sp ? (
                    <SpellRuleCard
                      spell={sp}
                      actions={row.prepared ? <span className="badge badge-mana">Preparado</span> : undefined}
                    />
                  ) : (
                    <GenericRuleCard
                      title={row.catalog_id}
                      meta={row.prepared ? "Preparado" : undefined}
                      titleClassName="text-mana"
                      defaultOpen
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title="Diario de misiones" className="mt-8">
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

      <div className="mt-8">
        <SocialBlock targetType="hero" targetId={hero.id} path={publicPath} />
      </div>
    </div>
  );
}
