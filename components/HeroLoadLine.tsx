/**
 * Línea de carga de la hoja. Crónicas: VE, LC y movimiento. Aventuras: kilos, estado y movimiento.
 */
import { heroLoad } from "@/lib/heroes/load";
import type { CatalogItem } from "@/lib/rules";
import type { Hero, HeroInventoryItem } from "@/lib/types";

export function HeroLoadLine({
  hero,
  inventory,
  catalogOf,
}: {
  hero: Hero;
  inventory: HeroInventoryItem[];
  catalogOf: (item: HeroInventoryItem) => CatalogItem | undefined;
}) {
  const load = heroLoad(hero, inventory, catalogOf);
  return <p className="hero-load text-sm text-bone tabular-nums">{load.label}</p>;
}
