/**
 * Rasgos de clase y especie como tarjetas completas (estilo hoja Foundry).
 */
import { FeatureRuleCard } from "@/components/RuleCard";
import { resolveHeroFeatureCards, type FeatureCardModel } from "@/lib/heroes/abilities";
import { heroFieldVisibility } from "@/lib/heroes/fields";
import type { FeatureDef } from "@/lib/rules";
import type { Hero } from "@/lib/types";

export function HeroAbilitiesPanel({
  hero,
  title = "Rasgos",
  catalog,
  classCards,
  speciesCards,
  defaultOpen = false,
}: {
  hero: Pick<Hero, "game_system" | "class" | "ancestry" | "level" | "sheet">;
  title?: string;
  /** Catálogo opcional (p. ej. getBundleAsync().features). */
  catalog?: FeatureDef[];
  /** Si se pasan, no se recalcula desde el héroe. */
  classCards?: FeatureCardModel[];
  speciesCards?: FeatureCardModel[];
  defaultOpen?: boolean;
}) {
  const vis = heroFieldVisibility(hero.game_system);
  const resolved =
    classCards || speciesCards
      ? { classCards: classCards ?? [], speciesCards: speciesCards ?? [] }
      : resolveHeroFeatureCards(hero, catalog);
  const showSpecies = vis.showAncestry && resolved.speciesCards.length > 0;
  if (!resolved.classCards.length && !showSpecies) {
    return <p className="text-sm text-muted">Sin rasgos en hoja ni catálogo para esta clase/especie.</p>;
  }

  return (
    <section className={title ? "mt-6" : undefined}>
      {title ? <h3 className="label mb-2">{title}</h3> : null}
      {resolved.classCards.length > 0 && (
        <div className="mb-4">
          <p className="mb-2 text-xs uppercase tracking-wide text-muted">Clase</p>
          <ul className="flex flex-col gap-1">
            {resolved.classCards.map((c) => (
              <li key={c.id}>
                <FeatureRuleCard
                  title={c.title}
                  description={c.description}
                  source={c.source}
                  level={c.level}
                  gameIcon={c.gameIcon}
                  imageUrl={c.imageUrl}
                  defaultOpen={defaultOpen}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
      {showSpecies && (
        <div>
          <p className="mb-2 text-xs uppercase tracking-wide text-muted">{vis.ancestryLabel}</p>
          <ul className="flex flex-col gap-1">
            {resolved.speciesCards.map((c) => (
              <li key={c.id}>
                <FeatureRuleCard
                  title={c.title}
                  description={c.description}
                  source={c.source}
                  level={c.level}
                  gameIcon={c.gameIcon}
                  imageUrl={c.imageUrl}
                  defaultOpen={defaultOpen}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
