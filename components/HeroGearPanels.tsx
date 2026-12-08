import { findItem, findSpell, getCatalogs, resolveGameSystem } from "@/lib/rules";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import { Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { GrimoirePicker } from "@/components/GrimoirePicker";
import { GenericRuleCard, ItemRuleCard, SpellRuleCard } from "@/components/RuleCard";
import {
  addInventoryItem,
  removeInventoryItem,
  toggleHeroSpell,
  toggleInventoryEquipped,
} from "@/app/jugador/actions";

function inventoryForms(hero: Hero, it: HeroInventoryItem) {
  return (
    <>
      <form action={toggleInventoryEquipped}>
        <input type="hidden" name="hero_id" value={hero.id} />
        <input type="hidden" name="item_id" value={it.id} />
        <input type="hidden" name="equipped" value={it.equipped ? "0" : "1"} />
        <SubmitButton variant="btn-ghost" className="btn-sm">
          {it.equipped ? "Guardar" : "Equipar"}
        </SubmitButton>
      </form>
      <form action={removeInventoryItem}>
        <input type="hidden" name="hero_id" value={hero.id} />
        <input type="hidden" name="item_id" value={it.id} />
        <SubmitButton variant="btn-blood" className="btn-sm">
          Quitar
        </SubmitButton>
      </form>
    </>
  );
}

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
          {inventory.map((it) => {
            const catalog = it.catalog_id ? findItem(system, it.catalog_id) : undefined;
            const forms = inventoryForms(hero, it);
            const qtyLine = (
              <span className="text-sm text-muted-strong tabular-nums">
                ×{it.qty}
                {it.equipped ? " · equipado" : ""}
              </span>
            );
            return (
              <li key={it.id}>
                {catalog ? (
                  <ItemRuleCard
                    item={catalog}
                    actions={
                      <>
                        {qtyLine}
                        {forms}
                      </>
                    }
                  />
                ) : (
                  <GenericRuleCard
                    title={it.name}
                    meta={`${it.kind} · ×${it.qty}${it.equipped ? " · equipado" : ""}`}
                    actions={forms}
                  />
                )}
              </li>
            );
          })}
        </ul>
        <form action={addInventoryItem} className="grid gap-3 md:grid-cols-[1fr_10rem_auto]">
          <input type="hidden" name="hero_id" value={hero.id} />
          <label className="field">
            <span>Añadir del catálogo o custom</span>
            <select className="input" name="catalog_id" defaultValue="">
              <option value="">— Objeto personalizado —</option>
              {[...catalogs.weapons, ...catalogs.armor, ...catalogs.gear, ...catalogs.magicItems].map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.kind})
                </option>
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
          <ul className="mb-6 flex flex-col gap-2">
            {spells.map((row) => {
              const sp = findSpell(system, row.catalog_id);
              const forgetForm = (
                <form action={toggleHeroSpell}>
                  <input type="hidden" name="hero_id" value={hero.id} />
                  <input type="hidden" name="catalog_id" value={row.catalog_id} />
                  <input type="hidden" name="known" value="0" />
                  <SubmitButton variant="btn-ghost" className="btn-sm">
                    Olvidar
                  </SubmitButton>
                </form>
              );
              return (
                <li key={row.id}>
                  {sp ? (
                    <SpellRuleCard
                      spell={sp}
                      actions={
                        <>
                          {row.prepared && (
                            <span className="text-sm text-muted-strong">preparado</span>
                          )}
                          {forgetForm}
                        </>
                      }
                    />
                  ) : (
                    <GenericRuleCard
                      title={row.catalog_id}
                      meta={row.prepared ? "preparado" : undefined}
                      titleClassName="text-mana"
                      actions={forgetForm}
                    />
                  )}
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