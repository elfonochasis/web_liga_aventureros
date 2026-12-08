import { findSpell, getCatalogs, resolveGameSystem } from "@/lib/rules";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import { Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { GrimoirePicker } from "@/components/GrimoirePicker";
import {
  addInventoryItem,
  removeInventoryItem,
  toggleHeroSpell,
  toggleInventoryEquipped,
} from "@/app/jugador/actions";

/** Inventario + grimoire en la ficha del jugador. */
export function HeroGearPanels({
  hero,
  inventory,
  spells,
}: {
  hero: Hero;
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
}) {
  const system = resolveGameSystem(hero.game_system);
  const catalogs = getCatalogs(system);
  const known = new Set(spells.map((s) => s.catalog_id));
  const allSpells = catalogs.spells;

  return (
    <>
      <Panel title="Inventario" icon="open-treasure-chest">
        <ul className="mb-4 flex flex-col gap-2">
          {inventory.length === 0 && <li className="text-muted-strong">Mochila vacía.</li>}
          {inventory.map((it) => (
            <li key={it.id} className="catalog-row flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-heading text-gold">{it.name}</span>
                <span className="text-sm text-muted-strong"> · {it.kind} · ×{it.qty}{it.equipped ? " · equipado" : ""}</span>
              </div>
              <div className="flex gap-2">
                <form action={toggleInventoryEquipped}>
                  <input type="hidden" name="hero_id" value={hero.id} />
                  <input type="hidden" name="item_id" value={it.id} />
                  <input type="hidden" name="equipped" value={it.equipped ? "0" : "1"} />
                  <SubmitButton variant="btn-ghost" className="btn-sm">{it.equipped ? "Guardar" : "Equipar"}</SubmitButton>
                </form>
                <form action={removeInventoryItem}>
                  <input type="hidden" name="hero_id" value={hero.id} />
                  <input type="hidden" name="item_id" value={it.id} />
                  <SubmitButton variant="btn-blood" className="btn-sm">Quitar</SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
        <form action={addInventoryItem} className="grid gap-3 md:grid-cols-[1fr_10rem_auto]">
          <input type="hidden" name="hero_id" value={hero.id} />
          <label className="field">
            <span>Añadir del catálogo o custom</span>
            <select className="input" name="catalog_id" defaultValue="">
              <option value="">— Objeto personalizado —</option>
              {[...catalogs.weapons, ...catalogs.armor, ...catalogs.gear, ...catalogs.magicItems].map((i) => (
                <option key={i.id} value={i.id}>{i.name} ({i.kind})</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Nombre (si custom)</span>
            <input className="input" name="name" placeholder="Nombre" />
          </label>
          <input type="hidden" name="kind" value="custom" />
          <div className="self-end">
            <SubmitButton className="btn-sm">Añadir</SubmitButton>
          </div>
        </form>
        <p className="mt-2 text-sm text-muted-strong">Si eliges del catálogo, el nombre se toma del ítem al guardar… usa el campo nombre para custom.</p>
      </Panel>

      <Panel title="Libro de conjuros" icon="spell-book">
        <p className="mb-3 text-sm text-muted-strong">
          Grimoire completo del sistema: {allSpells.length} conjuros. Conocidos: {spells.length}.
        </p>
        {spells.length > 0 && (
          <ul className="mb-6 flex flex-col gap-3">
            {spells.map((row) => {
              const sp = findSpell(system, row.catalog_id);
              return (
                <li key={row.id} className="catalog-row">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-heading text-mana">{sp?.name ?? row.catalog_id}</p>
                      <p className="text-sm text-muted-strong">
                        nv {sp?.level ?? "?"} · {(sp?.lists ?? []).join(", ")}
                        {row.prepared ? " · preparado" : ""}
                      </p>
                      {sp?.description && <p className="mt-1 text-sm text-bone whitespace-pre-wrap">{sp.description.slice(0, 600)}{sp.description.length > 600 ? "…" : ""}</p>}
                    </div>
                    <form action={toggleHeroSpell}>
                      <input type="hidden" name="hero_id" value={hero.id} />
                      <input type="hidden" name="catalog_id" value={row.catalog_id} />
                      <input type="hidden" name="known" value="0" />
                      <SubmitButton variant="btn-ghost" className="btn-sm">Olvidar</SubmitButton>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <GrimoirePicker heroId={hero.id} spells={allSpells} knownIds={[...known]} />
      </Panel>
    </>
  );
}
