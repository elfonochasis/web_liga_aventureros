"use client";

import { allItems, findItem, findSpell, getCatalogs, resolveGameSystem } from "@/lib/rules";
import { HeroClassicSheet } from "@/components/HeroClassicSheet";
import { HeroLoadLine } from "@/components/HeroLoadLine";
import { useHeroSheetView } from "@/components/HeroSheetMode";
import { matchKey } from "@/lib/rules/foundry/names";
import type { CatalogItem, Spell } from "@/lib/rules";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import { Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { GrimoirePicker } from "@/components/GrimoirePicker";
import { CatalogAddSearch } from "@/components/CatalogAddSearch";
import { GenericRuleCard, ItemRuleCard, SpellRuleCard } from "@/components/RuleCard";
import {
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

function InventoryList({
  hero,
  items,
  locked,
  system,
  catalogItems,
}: {
  hero: Hero;
  items: HeroInventoryItem[];
  locked: boolean;
  system: ReturnType<typeof resolveGameSystem>;
  catalogItems?: CatalogItem[];
}) {
  if (!items.length) return <p className="mb-3 text-sm text-muted-strong">Nada aquí.</p>;
  return (
    <ul className="mb-4 flex flex-col gap-2">
      {items.map((it) => {
        const catalog =
          (it.catalog_id
            ? catalogItems?.find((c) => c.id === it.catalog_id) ?? findItem(system, it.catalog_id)
            : undefined) ??
          (catalogItems ?? allItems(system)).find((c) => matchKey(c.name) === matchKey(it.name));
        const forms = locked ? undefined : inventoryForms(hero, it);
        return (
          <li key={it.id}>
            {catalog ? (
              <ItemRuleCard item={catalog} qty={it.qty} equipped={it.equipped} actions={forms} />
            ) : (
              <GenericRuleCard
                title={it.name}
                kind={it.kind}
                meta={`×${it.qty}${it.equipped ? " · Equipado" : ""}`}
                actions={forms}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Inventario + grimorio en la ficha del jugador. */
export function HeroGearPanels({
  hero,
  inventory,
  spells,
  locked = false,
  catalogItems,
  catalogSpells,
  ac,
  showAttrs = true,
}: {
  hero: Hero;
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
  locked?: boolean;
  catalogItems?: CatalogItem[];
  catalogSpells?: Spell[];
  ac?: number | null;
  showAttrs?: boolean;
}) {
  const system = resolveGameSystem(hero.game_system);
  const catalogs = getCatalogs(system);
  const known = new Set(spells.map((s) => s.catalog_id));
  const allSpells = catalogSpells ?? catalogs.spells;
  const items = catalogItems ?? [...catalogs.weapons, ...catalogs.armor, ...catalogs.gear, ...catalogs.magicItems];
  const equipped = inventory.filter((i) => i.equipped);
  const pack = inventory.filter((i) => !i.equipped);
  const view = useHeroSheetView();
  const catalogOf = (it: HeroInventoryItem) =>
    (it.catalog_id ? catalogItems?.find((c) => c.id === it.catalog_id) ?? findItem(system, it.catalog_id) : undefined) ??
    (catalogItems ?? allItems(system)).find((c) => matchKey(c.name) === matchKey(it.name));

  if (view === "classic") {
    return (
      <>
      <HeroClassicSheet
        hero={hero}
        inventory={inventory}
        spells={spells}
        catalogOf={catalogOf}
        spellOf={(id) => (catalogSpells ?? catalogs.spells).find((s) => s.id === id) ?? findSpell(system, id)}
        itemActions={locked ? undefined : (it) => inventoryForms(hero, it)}
        spellActions={
          locked
            ? undefined
            : (row) => (
                <>
                  <form action={toggleHeroSpell}>
                    <input type="hidden" name="hero_id" value={hero.id} />
                    <input type="hidden" name="catalog_id" value={row.catalog_id} />
                    <input type="hidden" name="known" value="1" />
                    <input type="hidden" name="prepared" value={row.prepared ? "0" : "1"} />
                    <SubmitButton variant="btn-ghost" className="btn-sm">
                      {row.prepared ? "Guardar" : "Preparar"}
                    </SubmitButton>
                  </form>
                  <form action={toggleHeroSpell}>
                    <input type="hidden" name="hero_id" value={hero.id} />
                    <input type="hidden" name="catalog_id" value={row.catalog_id} />
                    <input type="hidden" name="known" value="0" />
                    <SubmitButton variant="btn-ghost" className="btn-sm">
                      Olvidar
                    </SubmitButton>
                  </form>
                </>
              )
        }
        ac={ac}
        showAttrs={showAttrs}
        spellFooter={
          locked ? (
            <p className="mt-3 text-sm text-muted-strong">Grimorio bloqueado mientras la hoja esté en consulta.</p>
          ) : (
            <GrimoirePicker heroId={hero.id} spells={allSpells} knownIds={[...known]} />
          )
        }
      />
      {!locked ? (
        <CatalogAddSearch heroId={hero.id} items={items.map((i) => ({ id: i.id, name: i.name, kind: i.kind }))} />
      ) : null}
    </>
    );
  }

  return (
    <>
      <Panel title="Inventario" icon="open-treasure-chest">
        <HeroLoadLine hero={hero} inventory={inventory} catalogOf={catalogOf} />
        {inventory.length === 0 && <p className="mb-3 text-muted-strong">Mochila vacía.</p>}
        {equipped.length > 0 && (
          <>
            <h3 className="label mb-2">Equipado</h3>
            <InventoryList hero={hero} items={equipped} locked={locked} system={system} catalogItems={catalogItems} />
          </>
        )}
        {pack.length > 0 && (
          <>
            <h3 className="label mb-2">Mochila</h3>
            <InventoryList hero={hero} items={pack} locked={locked} system={system} catalogItems={catalogItems} />
          </>
        )}
        {locked ? (
          <p className="text-sm text-muted-strong">Inventario bloqueado mientras la hoja esté en consulta.</p>
        ) : (
          <CatalogAddSearch
            heroId={hero.id}
            items={items.map((i) => ({ id: i.id, name: i.name, kind: i.kind }))}
          />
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
              const sp = (catalogSpells ?? catalogs.spells).find((s) => s.id === row.catalog_id) ?? findSpell(system, row.catalog_id);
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
              const prepForm = locked ? undefined : (
                <form action={toggleHeroSpell}>
                  <input type="hidden" name="hero_id" value={hero.id} />
                  <input type="hidden" name="catalog_id" value={row.catalog_id} />
                  <input type="hidden" name="known" value="1" />
                  <input type="hidden" name="prepared" value={row.prepared ? "0" : "1"} />
                  <SubmitButton variant="btn-ghost" className="btn-sm">
                    {row.prepared ? "Guardar" : "Preparar"}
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
                          {prepForm}
                          {forgetForm}
                        </>
                      }
                    />
                  ) : (
                    <GenericRuleCard
                      title={row.catalog_id}
                      meta={row.prepared ? "Preparado" : undefined}
                      titleClassName="text-mana"
                      actions={
                        <>
                          {prepForm}
                          {forgetForm}
                        </>
                      }
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {locked ? (
          <p className="text-sm text-muted-strong">Grimorio bloqueado mientras la hoja esté en consulta.</p>
        ) : (
          <GrimoirePicker heroId={hero.id} spells={allSpells} knownIds={[...known]} />
        )}
      </Panel>
    </>
  );
}
