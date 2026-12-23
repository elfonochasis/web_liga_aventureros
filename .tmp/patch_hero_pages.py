from pathlib import Path

# --- public hero page ---
p = Path("app/heroes/[id]/page.tsx")
t = p.read_text(encoding="utf-8")
t = t.replace(
    'import { attrMod, findSpell, resolveGameSystem, weaponCombatLine } from "@/lib/rules";\n',
    'import { attrMod, findSpell, resolveGameSystem } from "@/lib/rules";\nimport { getBundleAsync, hydrateRules } from "@/lib/rules/db";\nimport { armorClassForHero } from "@/lib/rules/combat";\n',
)
t = t.replace(
    'import { findItem } from "@/lib/rules";\n',
    'import { findItem } from "@/lib/rules";\n',
)
if "await hydrateRules()" not in t:
    t = t.replace(
        "  if (!data) notFound();\n  const hero = data;\n",
        "  if (!data) notFound();\n  const hero = data;\n  await hydrateRules();\n  const bundle = await getBundleAsync(resolveGameSystem(hero.game_system));\n",
    )
t = t.replace(
    "  const equipped = inventory.filter((i) => i.equipped);\n  const knownSpells = (spellRows ?? []) as HeroSpellRow[];\n",
    "  const knownSpells = (spellRows ?? []) as HeroSpellRow[];\n  const derivedAc = armorClassForHero(resolveGameSystem(hero.game_system), hero, inventory);\n",
)
t = t.replace(
    '{hero.hp}/{hero.hp_max} PG · CA {hero.ac ?? "—"}',
    '{hero.hp}/{hero.hp_max} PG · CA {derivedAc ?? hero.ac ?? "—"}',
)
t = t.replace(
    "          <HeroAbilitiesPanel hero={hero} title=\"\" />\n",
    "          <HeroAbilitiesPanel hero={hero} title=\"\" catalog={bundle.features} />\n",
)
old_gear = '''        <Panel title="Equipo visible">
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
        </Panel>'''
new_gear = '''        <Panel title="Equipo">
          {inventory.length === 0 && <Empty>Sin equipo anotado.</Empty>}
          {inventory.filter((i) => i.equipped).length > 0 && <h3 className="label mb-2">Equipado</h3>}
          <ul className="flex flex-col gap-1">
            {inventory.filter((i) => i.equipped).map((it) => {
              const catalog = it.catalog_id ? findItem(system, it.catalog_id) : undefined;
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
          {inventory.filter((i) => !i.equipped).length > 0 && <h3 className="label mb-2 mt-4">Mochila</h3>}
          <ul className="flex flex-col gap-1">
            {inventory.filter((i) => !i.equipped).map((it) => {
              const catalog = it.catalog_id ? findItem(system, it.catalog_id) : undefined;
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
        </Panel>'''
if old_gear not in t:
    raise SystemExit("public gear block not found")
t = t.replace(old_gear, new_gear)
t = t.replace("{knownSpells.slice(0, 30).map((row) => {", "{knownSpells.map((row) => {")
t = t.replace(
'''                    <GenericRuleCard
                      title={row.catalog_id}
                      meta={row.prepared ? "Preparado" : undefined}
                      titleClassName="text-mana"
                      defaultOpen
                    />''',
'''                    <GenericRuleCard
                      title={row.catalog_id}
                      meta={row.prepared ? "Preparado" : undefined}
                      titleClassName="text-mana"
                    />''',
)
p.write_text(t, encoding="utf-8")
print("public page patched")

# --- private hero page ---
p = Path("app/jugador/heroes/[id]/page.tsx")
t = p.read_text(encoding="utf-8")
if "getBundleAsync" not in t:
    t = t.replace(
        'import { attrMod } from "@/lib/rules";\n',
        'import { attrMod, resolveGameSystem } from "@/lib/rules";\nimport { getBundleAsync } from "@/lib/rules/db";\nimport { armorClassForHero } from "@/lib/rules/combat";\n',
    )
t = t.replace(
    "  const inventory = (inv ?? []) as HeroInventoryItem[];\n  const spells = (spRows ?? []) as HeroSpellRow[];\n",
    "  const inventory = (inv ?? []) as HeroInventoryItem[];\n  const spells = (spRows ?? []) as HeroSpellRow[];\n  const bundle = await getBundleAsync(resolveGameSystem(hero.game_system));\n  const derivedAc = armorClassForHero(hero.game_system, hero, inventory);\n",
)
t = t.replace(
    '          <dl className="hidden text-sm md:block">',
    '          <dl className="grid grid-cols-2 gap-x-4 text-sm md:grid-cols-1">',
)
t = t.replace(
    '{hero.hp}/{hero.hp_max} PG · CA {hero.ac ?? "—"}',
    '{hero.hp}/{hero.hp_max} PG · CA {derivedAc ?? hero.ac ?? "—"}',
)
t = t.replace(
    "{editable ? <HeroSheetEditor hero={hero} groups={groups} inventory={inventory} spells={spells} /> : null}",
    "{editable ? <HeroSheetEditor hero={hero} groups={groups} inventory={inventory} spells={spells} bundle={bundle} /> : null}",
)
t = t.replace(
    '              <HeroAbilitiesPanel hero={hero} title="" />\n',
    '              <HeroAbilitiesPanel hero={hero} title="" catalog={bundle.features} />\n',
)
p.write_text(t, encoding="utf-8")
print("private page patched")
