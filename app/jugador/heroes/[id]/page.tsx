import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import { Flash, HeroStatusBadge, Panel, Portrait, ValidatedBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { HeroFormFields } from "@/components/HeroForm";
import { HeroGearPanels } from "@/components/HeroGearPanels";
import { SystemSeal } from "@/components/SystemSeal";
import { attrMod } from "@/lib/rules";
import { deleteHero, requestHeroUnlock, retireHero, setEpitaph, unretireHero, updateHero } from "../../actions";
import { isHeroLocked } from "@/lib/heroes/editable";
import { fmtDate, fmtNum } from "@/lib/format";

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

  const hpPct = hero.hp_max > 0 ? Math.min(100, Math.round((hero.hp / hero.hp_max) * 100)) : 0;
  const locked = isHeroLocked(hero);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Link href="/jugador" className="btn btn-ghost btn-sm mb-8">← Mis héroes</Link>
      <Flash ok={sp.ok} err={sp.err} />

      <div className="grid gap-10 md:grid-cols-[240px_1fr]">
        <aside className="mx-auto flex w-full max-w-[220px] flex-col gap-4 md:max-w-none">
          <Portrait name={hero.name} url={hero.portrait_url} fallen={hero.status === "caido"} />
          <div className={`hp-bar ${hero.status === "caido" ? "hp-dead" : "hp-ok"}`}>
            <span style={{ width: `${hero.status === "caido" ? 100 : hpPct}%` }} />
          </div>
          <p className="text-center text-sm text-bone">{hero.hp}/{hero.hp_max} PG · CA {hero.ac ?? "—"}</p>
          <div className="flex flex-wrap gap-2">
            <HeroStatusBadge status={hero.status} />
            <ValidatedBadge validated={hero.validated} />
          </div>
          <SystemSeal system={hero.game_system} short />
          <p className="text-sm text-muted-strong">Nivel {hero.level} · {fmtNum(hero.gold)} mo · {fmtNum(hero.xp)} PX</p>
          <dl className="text-sm">
            {([
              ["FUE", hero.attr_str],
              ["DES", hero.attr_dex],
              ["CON", hero.attr_con],
              ["INT", hero.attr_int],
              ["SAB", hero.attr_wis],
              ["CAR", hero.attr_cha],
            ] as const).map(([l, v]) => (
              <div key={l} className="stat-line">
                <dt>{l}</dt>
                <dd>{v} ({attrMod(v) >= 0 ? "+" : ""}{attrMod(v)})</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2">
            <Link href={`/heroes/${hero.id}`} className="btn btn-ghost btn-sm">
              Ver ficha pública
            </Link>
            {!locked && (
              <Link href={`/jugador/heroes/${hero.id}/nivel`} className="btn btn-sm">
                Subida de nivel
              </Link>
            )}
            <a href={`/api/heroes/${hero.id}/pdf`} className="btn btn-ghost btn-sm">
              PDF Liga
            </a>
            <a href={`/api/heroes/${hero.id}/foundry`} className="btn btn-ghost btn-sm">
              JSON Foundry
            </a>
          </div>
        </aside>

        <div className="flex flex-col gap-10">
          <h1 className="title-epic text-4xl">{hero.name}</h1>

          {hero.status === "caido" ? (
            <Panel title="Lápida" icon="tombstone" className="graveyard">
              <p className="subtitle-flavor mb-5">
                {hero.name} cayó el {fmtDate(hero.died_at)}{hero.death_cause ? `: ${hero.death_cause}` : ""}. Puedes honrar su memoria.
              </p>
              <form action={setEpitaph} className="flex flex-col gap-4">
                <input type="hidden" name="hero_id" value={hero.id} />
                <label className="field">
                  <span>Epitafio</span>
                  <input className="input" name="epitaph" maxLength={200} defaultValue={hero.epitaph ?? ""} placeholder="Aquí yace quien nunca dio un paso atrás…" />
                </label>
                <label className="field">
                  <span>URL del retrato</span>
                  <input className="input" type="url" name="portrait_url" defaultValue={hero.portrait_url ?? ""} />
                </label>
                <label className="field">
                  <span>Trasfondo / memorias</span>
                  <textarea className="input" name="backstory" rows={5} defaultValue={hero.backstory ?? ""} />
                </label>
                <div className="text-right"><SubmitButton>Grabar en la piedra</SubmitButton></div>
              </form>
            </Panel>
          ) : (
            <>
              <Panel title="Hoja de personaje" icon="spell-book">
                {locked ? (
                  <div className="flex flex-col gap-4">
                    <p className="dialog-box text-sm">
                      <span className="dialog-icon"><Icon name="checked-shield" size={16} /></span>
                      Hoja validada: no puedes editar ficha, equipo, tienda ni nivel hasta que tu Director abra la edición
                      o se selle el informe de la misión.
                    </p>
                    <form action={requestHeroUnlock}>
                      <input type="hidden" name="hero_id" value={hero.id} />
                      <SubmitButton variant="btn-ghost">Solicitar cambios al Director</SubmitButton>
                    </form>
                    <fieldset disabled className="pointer-events-none opacity-70">
                      <HeroFormFields hero={hero} groups={groups} />
                    </fieldset>
                  </div>
                ) : (
                  <form action={updateHero} className="flex flex-col gap-5">
                    <input type="hidden" name="hero_id" value={hero.id} />
                    <HeroFormFields hero={hero} groups={groups} />
                    <div className="text-right"><SubmitButton>Guardar cambios</SubmitButton></div>
                  </form>
                )}
              </Panel>
              <HeroGearPanels hero={hero} inventory={inventory} spells={spells} locked={locked} />
            </>
          )}

          <Panel title="Destino del héroe" icon="hourglass">
            <div className="flex flex-wrap gap-4">
              {hero.status === "activo" && (
                <form action={retireHero}>
                  <input type="hidden" name="hero_id" value={hero.id} />
                  <SubmitButton variant="btn-ghost"><Icon name="beer-stein" /> Retirar al héroe</SubmitButton>
                </form>
              )}
              {hero.status === "retirado" && (
                <form action={unretireHero}>
                  <input type="hidden" name="hero_id" value={hero.id} />
                  <SubmitButton><Icon name="crossed-swords" /> Volver a la aventura</SubmitButton>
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
      </div>
    </div>
  );
}
