/**
 * Rasgos de clase y especie del héroe, en rejilla compacta.
 */
import { TraitGrid } from "@/components/TraitGrid";
import { resolveHeroFeatureCards } from "@/lib/heroes/abilities";
import { heroFieldVisibility } from "@/lib/heroes/fields";
import type { FeatureDef } from "@/lib/rules";
import type { Hero } from "@/lib/types";

export function HeroAbilitiesPanel({
  hero,
  catalog,
}: {
  hero: Pick<Hero, "game_system" | "class" | "ancestry" | "level" | "sheet">;
  /** Catálogo opcional (p. ej. getBundleAsync().features). */
  catalog?: FeatureDef[];
}) {
  const vis = heroFieldVisibility(hero.game_system);
  const { classCards, speciesCards } = resolveHeroFeatureCards(hero, catalog);
  return (
    <TraitGrid
      empty="Sin rasgos en la hoja ni en el catálogo para esta clase."
      groups={[
        { label: "Clase", items: classCards },
        { label: vis.ancestryLabel, items: vis.showAncestry ? speciesCards : [] },
      ]}
    />
  );
}
