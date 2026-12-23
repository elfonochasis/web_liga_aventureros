import type { ReactNode } from "react";
import { HeroAttrSockets } from "@/components/HeroAttrSockets";
import { RichText } from "@/components/RichText";
import { heroFieldVisibility } from "@/lib/heroes/fields";
import type { Hero } from "@/lib/types";

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="stat-line">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Lectura de la hoja privada: valores a la vista, sin formulario bloqueado. */
export function HeroSheetReadout({
  hero,
  groupName,
  ac,
}: {
  hero: Hero;
  groupName?: string | null;
  ac?: number | null;
}) {
  const vis = heroFieldVisibility(hero.game_system);
  return (
    <div className="hero-readout flex flex-col gap-4">
      <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
        {vis.showAncestry && <Line label={vis.ancestryLabel}>{hero.ancestry ?? "—"}</Line>}
        <Line label={vis.classLabel}>{hero.class ?? "—"}</Line>
        <Line label="Nivel">{hero.level}</Line>
        <Line label="Alineamiento">{hero.alignment ?? "—"}</Line>
        {vis.showDeity && <Line label="Deidad">{hero.deity ?? "—"}</Line>}
        <Line label="Compañía">{groupName ?? "Errante"}</Line>
        <Line label="PG">
          {hero.hp}/{hero.hp_max}
        </Line>
        <Line label="CA">{ac ?? hero.ac ?? "—"}</Line>
        <Line label="Oro">{hero.gold} mo</Line>
        <Line label="PX">{hero.xp}</Line>
      </dl>
      <HeroAttrSockets hero={hero} />
      {hero.appearance?.trim() ? (
        <div>
          <h3 className="label mb-2">Apariencia</h3>
          <RichText text={hero.appearance} />
        </div>
      ) : null}
      {hero.backstory?.trim() ? (
        <div>
          <h3 className="label mb-2">Trasfondo</h3>
          <RichText text={hero.backstory} />
        </div>
      ) : null}
    </div>
  );
}
