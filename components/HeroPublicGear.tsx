"use client";

/**
 * Equipo y conjuros de la ficha pública.
 * Simple: cartas de catálogo. Clásico: huecos, mochila y libro.
 * `focus` parte la mesa clásica: el muñeco va en Hoja y la mochila en Equipo.
 */
import { Empty, Panel } from "@/components/ui";
import { GenericRuleCard, ItemRuleCard, SpellRuleCard } from "@/components/RuleCard";
import { HeroClassicSheet } from "@/components/HeroClassicSheet";
import { HeroLoadLine } from "@/components/HeroLoadLine";
import { useHeroSheetView } from "@/components/HeroSheetMode";
import { allItems, findItem, findSpell, resolveGameSystem } from "@/lib/rules";
import { matchKey } from "@/lib/rules/foundry/names";
import type { CatalogItem, Spell } from "@/lib/rules";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";

export function HeroPublicGear({
  hero,
  inventory,
  spells,
  catalogItems,
  catalogSpells,
  focus = "all",
}: {
  hero: Hero;
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
  catalogItems: CatalogItem[];
  catalogSpells: Spell[];
  focus?: "all" | "personaje" | "mochila";
}) {
  const view = useHeroSheetView();
  const system = resolveGameSystem(hero.game_system);
  const catalogOf = (it: HeroInventoryItem) =>
    (it.catalog_id ? catalogItems.find((c) => c.id === it.catalog_id) ?? findItem(system, it.catalog_id) : undefined) ??
    (catalogItems.length ? catalogItems : allItems(system)).find((c) => matchKey(c.name) === matchKey(it.name));
  const spellOf = (id: string) => catalogSpells.find((s) => s.id === id) ?? findSpell(system, id);

  if (view === "classic") {
    return (
      <HeroClassicSheet
        hero={hero}
        inventory={inventory}
        spells={spells}
        catalogOf={catalogOf}
        spellOf={spellOf}
        focus={focus}
      />
    );
  }

  const equipped = inventory.filter((i) => i.equipped);
  const pack = inventory.filter((i) => !i.equipped);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Panel title="Equipo">
        <HeroLoadLine hero={hero} inventory={inventory} catalogOf={catalogOf} />
        {inventory.length === 0 && <Empty>Sin equipo anotado.</Empty>}
        {equipped.length > 0 && <h3 className="label mb-2">Equipado</h3>}
        <ul className="flex flex-col gap-1">
          {equipped.map((it) => {
            const catalog = catalogOf(it);
            return (
              <li key={it.id}>
                {catalog ? (
                  <ItemRuleCard item={catalog} qty={it.qty} equipped />
                ) : (
                  <GenericRuleCard title={it.name} kind={it.kind} meta={`×${it.qty}`} description={it.notes} />
                )}
              </li>
            );
          })}
        </ul>
        {pack.length > 0 && <h3 className="label mb-2 mt-4">Mochila</h3>}
        <ul className="flex flex-col gap-1">
          {pack.map((it) => {
            const catalog = catalogOf(it);
            return (
              <li key={it.id}>
                {catalog ? (
                  <ItemRuleCard item={catalog} qty={it.qty} />
                ) : (
                  <GenericRuleCard title={it.name} kind={it.kind} meta={`×${it.qty}`} description={it.notes} />
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title="Conjuros conocidos">
        {spells.length === 0 && <Empty>Sin conjuros anotados.</Empty>}
        <ul className="flex flex-col gap-1">
          {spells.map((row) => {
            const sp = spellOf(row.catalog_id);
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
                  />
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
