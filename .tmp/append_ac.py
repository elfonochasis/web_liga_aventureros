from pathlib import Path

p = Path("lib/rules/combat.ts")
t = p.read_text(encoding="utf-8")
if "armorClassForHero" in t:
    print("already present")
    raise SystemExit(0)

t = t.replace(
'''  return getClasses(resolveGameSystem(system)).find((c) => c.id === className || c.name === className);
}
''',
'''  return getClasses(resolveGameSystem(system)).find(
    (c) => c.id === className || c.name === className || c.name.toLowerCase() === className.toLowerCase(),
  );
}

/**
 * CA derivada del equipo importado. Si no hay armadura/escudo con dato, null
 * (la hoja sigue mostrando `hero.ac`).
 */
export function armorClassForHero(
  system: GameSystemId | string | null | undefined,
  hero: { attr_dex: number; ac?: number | null },
  inventory: HeroInventoryItem[],
): number | null {
  const sys = resolveGameSystem(system);
  const equipped = inventory.filter((i) => i.equipped);
  const pieces = equipped
    .map((it) => (it.catalog_id ? findItem(sys, it.catalog_id) : undefined))
    .filter((c): c is CatalogItem => !!c && (c.kind === "armor" || c.kind === "shield"));
  if (!pieces.length) return null;

  const armor = pieces.find((c) => c.kind === "armor");
  const shield = pieces.find((c) => c.kind === "shield");
  const dex = attrModFor(sys, hero.attr_dex);

  if (sys === "aventuras") {
    const base = armor?.acAme;
    if (base == null && shield?.acAme == null && shield?.acBonus == null) return null;
    let ac = base ?? 9;
    if (shield) ac -= shield.acBonus != null ? shield.acBonus : 1;
    return ac;
  }

  const bonus = (armor?.acBonus ?? 0) + (shield?.acBonus ?? 0);
  const cap = armor?.maxDex;
  const dexUse = cap != null && cap < 99 ? Math.min(dex, cap) : dex;
  return 10 + bonus + dexUse;
}
''',
)
p.write_text(t, encoding="utf-8")
print("appended")
