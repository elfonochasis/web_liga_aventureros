from pathlib import Path

p = Path("components/HeroGearPanels.tsx")
t = p.read_text(encoding="utf-8")
t = t.replace(
"""import {
  addInventoryItem,
  removeInventoryItem,
  toggleHeroSpell,
  toggleInventoryEquipped,
} from "@/app/jugador/actions";
""",
"""import {
  removeInventoryItem,
  toggleHeroSpell,
  toggleInventoryEquipped,
} from "@/app/jugador/actions";
""",
)
t = t.replace(
"""function InventoryList({
  hero,
  items,
  locked,
  system,
}: {
  hero: Hero;
  items: HeroInventoryItem[];
  locked: boolean;
  system: ReturnType<typeof resolveGameSystem>;
}) {
  if (!items.length) return <p className="mb-3 text-sm text-muted-strong">Nada aquí.</p>;
  return (
    <ul className="mb-4 flex flex-col gap-2">
      {items.map((it) => {
        const catalog = it.catalog_id ? findItem(system, it.catalog_id) : undefined;
""",
"""function InventoryList({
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
        const catalog = it.catalog_id
          ? catalogItems?.find((c) => c.id === it.catalog_id) ?? findItem(system, it.catalog_id)
          : undefined;
""",
)
t = t.replace(
"""            <InventoryList hero={hero} items={equipped} locked={locked} system={system} />
""",
"""            <InventoryList hero={hero} items={equipped} locked={locked} system={system} catalogItems={catalogItems} />
""",
)
t = t.replace(
"""            <InventoryList hero={hero} items={pack} locked={locked} system={system} />
""",
"""            <InventoryList hero={hero} items={pack} locked={locked} system={system} catalogItems={catalogItems} />
""",
)
p.write_text(t, encoding="utf-8")
print("gear patched")
