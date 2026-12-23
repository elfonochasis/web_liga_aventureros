import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import { Flash, HeroStatusBadge, Panel, Portrait, ValidatedBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { HeroAbilitiesPanel } from "@/components/HeroAbilitiesPanel";
import { HeroSheetEditor } from "@/components/HeroSheetEditor";
import { HeroSheetMode, HeroSheetViews } from "@/components/HeroSheetMode";
import { SystemSeal } from "@/components/SystemSeal";
import { attrMod, resolveGameSystem } from "@/lib/rules";
import { getBundleAsync } from "@/lib/rules/db";
import { shownArmorClass } from "@/lib/heroes/load";
import { deleteHero, retireHero, setEpitaph, unretireHero } from "../../actions";
import { uploadMediaAction } from "@/app/cuenta/media-actions";
import { ImageStudio } from "@/components/ImageStudio";
import { canOwnerEditHero } from "@/lib/heroes/editable";
import { heroIdentityLine } from "@/lib/heroes/fields";
import { fmtDate, fmtNum } from "@/lib/format";
import { ShareMenu } from "@/components/ShareMenu";
import { absoluteUrl } from "@/lib/site";
import { shareHero } from "@/lib/share-copy";
import { heroPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Editar héroe" };

export default async function EditHeroPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requireRole("any", `/jugador/heroes/${id}`);

  const { data } = await supabase.from("heroes").select("*").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!data) notFound();
  const hero = data as Hero;

  const [{ data: m }, { data: inv }, { data: spRows }] = await Promise.all([
    supabase.from("group_members").select("groups(id, name)").eq("player_id", user.id),
    supabase.from("hero_inventory").select("*").eq("hero_id", id).order("created_at"),
    supabase.from("hero_spells").select("*").eq("hero_id", id).order("created_at"),
  ]);
  const groups = ((m ?? []) as unknown as { groups: { id: string; name: string } | null }[])
    .map((x) => x.groups)
    .filter((g): g is { id: string; name: string } => !!g);
  const inventory = (inv ?? []) as HeroInventoryItem[];
  const spells = (spRows ?? []) as HeroSpellRow[];
  const bundle = await getBundleAsync(resolveGameSystem(hero.game_system));
  const derivedAc = shownArmorClass(hero, inventory);

  const hpPct = hero.hp_max > 0 ? Math.min(100, Math.round((hero.hp / hero.hp_max) * 100)) : 0;
  const editable = canOwnerEditHero(hero);
  const heroShare = shareHero({
    name: hero.name,
    className: hero.class,
    ancestry: hero.ancestry,
    status: hero.status,
  });

  /* Orden: primero lo que se edita (hoja o lápida), luego retrato y consulta. */
  const sheetBody = (
    <div className="flex min-w-0 flex-col gap-10">
      {hero.status === "caido" ? (
        <Panel title="Lápida" icon="tombstone" className="graveyard">
          <p className="subtitle-flavor mb-5">
            {hero.name} cayó el {fmtDate(hero.died_at)}
            {hero.death_cause ? `: ${hero.death_cause}` : ""}. Puedes honrar su memoria.
          </p>
          <form action={setEpitaph} className="flex flex-col gap-4">
            <input type="hidden" name="hero_id" value={hero.id} />
            <label className="field">
              <span>Epitafio</span>
              <input
                className="input"
                name="epitaph"
                maxLength={200}
                defaultValue={hero.epitaph ?? ""}
                placeholder="Aquí yace quien nunca dio un paso atrás…"
              />
            </label>
            <label className="field">
              <span>Trasfondo / memorias</span>
              <textarea className="input" name="backstory" rows={5} defaultValue={hero.backstory ?? ""} />
            </label>
            <div className="text-right">
              <SubmitButton>Grabar en la piedra</SubmitButton>
            </div>
          </form>
        </Panel>
      ) : editable ? (
        <HeroSheetEditor hero={hero} groups={groups} inventory={inventory} spells={spells} bundle={bundle} ac={derivedAc} />
      ) : null}

      {(editable || hero.status === "caido") && (
        <Panel title="Retrato" icon="visored-helm">
          <ImageStudio
            kind="portrait"
            action={uploadMediaAction}
            currentUrl={hero.portrait_url}
            hiddenFields={{ hero_id: hero.id }}
            label="Retrato del héroe"
          />
        </Panel>
      )}

      {editable && hero.status !== "caido" && (
        <Panel title="Rasgos" icon="spell-book">
          <HeroAbilitiesPanel hero={hero} title="" catalog={bundle.features} />
        </Panel>
      )}

      <Panel title="Destino del héroe" icon="hourglass">
        <div className="flex flex-wrap gap-4">
          {hero.status === "activo" && (
            <form action={retireHero}>
              <input type="hidden" name="hero_id" value={hero.id} />
              <SubmitButton variant="btn-ghost">
                <Icon name="beer-stein" /> Retirar al héroe
              </SubmitButton>
            </form>
          )}
          {hero.status === "retirado" && (
            <form action={unretireHero}>
              <input type="hidden" name="hero_id" value={hero.id} />
              <SubmitButton>
                <Icon name="crossed-swords" /> Volver a la aventura
              </SubmitButton>
            </form>
          )}
          {!hero.validated && hero.status !== "caido" && (
            <form action={deleteHero}>
              <input type="hidden" name="hero_id" value={hero.id} />
              <SubmitButton variant="btn-blood">Borrar héroe</SubmitButton>
            </form>
          )}
        </div>
        <p className="mt-4 text-sm text-muted-strong">
          La muerte en combate solo la certifica tu director al validar el informe de la misión.
        </p>
      </Panel>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Link href="/jugador" className="btn btn-ghost btn-sm mb-8">
        ← Mis héroes
      </Link>
      <Flash ok={sp.ok} err={sp.err} />

      <header className="mb-8">
        <h1 className="title-epic text-4xl md:text-5xl">{hero.name}</h1>
        <p className="mt-2 text-muted-strong">
          {heroIdentityLine({ game_system: hero.game_system, class: hero.class, ancestry: hero.ancestry })} · nivel {hero.level}
          {" · "}
          {fmtNum(hero.gold)} mo · {fmtNum(hero.xp)} PX
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={heroPublicPath(hero.slug)} className="btn btn-sm">
            Ver ficha pública
          </Link>
          <ShareMenu
            url={absoluteUrl(heroPublicPath(hero.slug))}
            title={heroShare.title}
            text={heroShare.text}
            textX={heroShare.textX}
            cardType="hero"
            cardId={hero.id}
          />
          <a href={`/api/heroes/${hero.id}/pdf`} className="btn btn-ghost btn-sm">
            PDF Liga
          </a>
          <a href={`/api/heroes/${hero.id}/foundry`} className="btn btn-ghost btn-sm" title="Exportar la ficha para Foundry VTT">
            Foundry VTT
          </a>
        </div>
      </header>

      <HeroSheetMode>
      {/* Clásico usa el ancho entero: la mesa no cabe en la columna junto al retrato. */}
      <HeroSheetViews
        classic={
          <div className="flex flex-col gap-8">
            <div className="flex flex-wrap items-center gap-2">
              <HeroStatusBadge status={hero.status} />
              <ValidatedBadge validated={hero.validated} />
              <SystemSeal system={hero.game_system} size="md" short />
            </div>
            {sheetBody}
          </div>
        }
        simple={
          <div className="grid gap-10 md:grid-cols-[240px_1fr]">
            <aside className="mx-auto flex w-full max-w-[220px] flex-col gap-4 md:max-w-none">
              <Portrait name={hero.name} url={hero.portrait_url} fallen={hero.status === "caido"} />
              <div className={`hp-bar ${hero.status === "caido" ? "hp-dead" : "hp-ok"}`}>
                <span style={{ width: `${hero.status === "caido" ? 100 : hpPct}%` }} />
              </div>
              <p className="text-center text-sm text-bone">
                {hero.hp}/{hero.hp_max} PG · CA {derivedAc ?? hero.ac ?? "—"}
              </p>
              <div className="flex flex-wrap gap-2">
                <HeroStatusBadge status={hero.status} />
                <ValidatedBadge validated={hero.validated} />
              </div>
              <SystemSeal system={hero.game_system} size="md" short />
              {/* En escritorio los atributos ya están en el formulario; en móvil el aside los muestra. */}
              <dl className="grid grid-cols-2 gap-x-4 text-sm md:hidden">
                {(
                  [
                    ["FUE", hero.attr_str],
                    ["DES", hero.attr_dex],
                    ["CON", hero.attr_con],
                    ["INT", hero.attr_int],
                    ["SAB", hero.attr_wis],
                    ["CAR", hero.attr_cha],
                  ] as const
                ).map(([l, v]) => (
                  <div key={l} className="stat-line">
                    <dt>{l}</dt>
                    <dd>
                      {v} ({attrMod(v) >= 0 ? "+" : ""}
                      {attrMod(v)})
                    </dd>
                  </div>
                ))}
              </dl>
            </aside>
            {sheetBody}
          </div>
        }
      />
      </HeroSheetMode>
    </div>
  );
}
