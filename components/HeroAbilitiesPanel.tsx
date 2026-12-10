/**
 * Lista rasgos de clase y especie (ficha pública / jugador / PDF alineados vía resolveHeroAbilities).
 */
import { resolveHeroAbilities } from "@/lib/heroes/abilities";
import { heroFieldVisibility } from "@/lib/heroes/fields";
import type { Hero } from "@/lib/types";

export function HeroAbilitiesPanel({
  hero,
  title = "Rasgos",
}: {
  hero: Pick<Hero, "game_system" | "class" | "ancestry" | "level" | "sheet">;
  title?: string;
}) {
  const vis = heroFieldVisibility(hero.game_system);
  const { classFeatures, speciesAll } = resolveHeroAbilities(hero);
  const showSpecies = vis.showAncestry && speciesAll.length > 0;
  if (!classFeatures.length && !showSpecies) {
    return <p className="text-sm text-muted">Sin rasgos en hoja ni catálogo para esta clase/especie.</p>;
  }

  return (
    <section className={title ? "mt-6" : undefined}>
      {title ? <h3 className="label mb-2">{title}</h3> : null}
      {classFeatures.length > 0 && (
        <>
          <p className="mb-1 text-xs uppercase tracking-wide text-muted">Clase</p>
          <ul className="mb-3 list-disc space-y-1 pl-5 text-sm text-bone">
            {classFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </>
      )}
      {showSpecies && (
        <>
          <p className="mb-1 text-xs uppercase tracking-wide text-muted">{vis.ancestryLabel}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-strong">
            {speciesAll.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
