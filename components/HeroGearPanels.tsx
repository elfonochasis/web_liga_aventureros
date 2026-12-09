import { findItem, findSpell, getCatalogs, resolveGameSystem, weaponCombatLine } from "@/lib/rules";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import { Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { GrimoirePicker } from "@/components/GrimoirePicker";
import { GenericRuleCard, ItemRuleCard, SpellRuleCard } from "@/components/RuleCard";
import { inventoryKindText } from "@/lib/format";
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
  locked = false,
}: {
  hero: Hero;
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
  /** Héroe validado: solo lectura. */
  locked?: boolean;
}) {
  const system = resolveGameSystem(hero.game_system);
  const catalogs = getCatalogs(system);
  const known = new Set(spells.map((s) => s.catalog_id));
  const allSpells = catalogs.spells;
  const catalogItems = [...catalogs.weapons, ...catalogs.armor, ...catalogs.gear, ...catalogs.magicItems];

  return (
    <>
      <Panel title="Inventario" icon="open-treasure-chest">
        <ul className="mb-4 flex flex-col gap-2">
          {inventory.length === 0 && <li className="text-muted-strong">Mochila vacía.</li>}
          {inventory.map((it) => {
            const catalog = it.catalog_id ? findItem(system, it.catalog_id) : undefined;
            const forms = locked ? undefined : inventoryForms(hero, it);
            const combat =
              it.kind === "weapon" ? weaponCombatLine(system, hero, it) : null;
            const combatMeta = combat
              ? `Ataque ${combat.attack} · Daño ${combat.damage} · Alcance ${combat.range}`
              : undefined;
            return (
              <li key={it.id}>
                {catalog ? (
                  <ItemRuleCard
                    item={catalog}
                    qty={it.qty}
                    equipped={it.equipped}
                    actions={forms}
                    extraMeta={combatMeta}
                  />
                ) : (
                  <GenericRuleCard
                    title={it.name}
                    kind={it.kind}
                    meta={[`×${it.qty}${it.equipped ? " · Equipado" : ""}`, combatMeta].filter(Boolean).join(" · ")}
                    actions={forms}
                  />
                )}
              </li>
            );
          })}
        </ul>
        {locked ? (
          <p className="text-sm text-muted-strong">Inventario bloqueado mientras la hoja esté validada.</p>
        ) : (
        <form action={addInventoryItem} className="grid gap-3 md:grid-cols-[1fr_auto]">
          <input type="hidden" name="hero_id" value={hero.id} />
          <label className="field">
            <span>Añadir del catálogo</span>
            <select className="input" name="catalog_id" required defaultValue="">
              <option value="" disabled>
                — Elige un objeto —
              </option>
              {catalogItems.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({inventoryKindText(i.kind)})
                </option>
              ))}
            </select>
          </label>
          <div className="self-end">
            <SubmitButton className="btn-sm">Añadir</SubmitButton>
          </div>
        </form>
        )}
        <p className="mt-2 text-sm text-muted-strong">
          Solo objetos del catálogo oficial. Los personalizados los crea el Gran Maestre en Administración → Reglas.
        </p>
      </Panel>

      <Panel title="Libro de conjuros" icon="spell-book">
        <p className="mb-3 text-sm text-muted-strong">
          Grimorio completo del sistema: {allSpells.length} conjuros. Conocidos: {spells.length}.
        </p>
        {spells.length > 0 && (
          <ul className="mb-6 flex flex-col gap-2">
            {spells.map((row) => {
              const sp = findSpell(system, row.catalog_id);
              const forgetForm = locked ? undefined : (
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
                          {row.prepared && <span className="badge badge-mana">Preparado</span>}
                          {forgetForm}
                        </>
                      }
                    />
                  ) : (
                    <GenericRuleCard
                      title={row.catalog_id}
                      meta={row.prepared ? "Preparado" : undefined}
                      titleClassName="text-mana"
                      actions={forgetForm}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {locked ? (
          <p className="text-sm text-muted-strong">Grimorio bloqueado mientras la hoja esté validada.</p>
        ) : (
          <GrimoirePicker heroId={hero.id} spells={allSpells} knownIds={[...known]} />
        )}
      </Panel>
    </>
  );
}
