/**
 * Visibilidad de campos de ficha según el sistema de juego.
 * Aventuras (AME): la «especie» va embebida en la clase (race-as-class); no hay deidad de ficha.
 * Crónicas: especie y deidad son campos propios.
 */
import { resolveGameSystem, type GameSystemId } from "@/lib/rules";

export type HeroFieldVisibility = {
  showAncestry: boolean;
  showDeity: boolean;
  /** Etiqueta del campo de clase en UI. */
  classLabel: string;
  /** Etiqueta del linaje cuando aplica. */
  ancestryLabel: string;
};

/** Reglas de qué campos mostrar en ficha / formulario. */
export function heroFieldVisibility(system: string | null | undefined): HeroFieldVisibility {
  const id = resolveGameSystem(system) as GameSystemId;
  if (id === "cronicas") {
    return {
      showAncestry: true,
      showDeity: true,
      classLabel: "Clase",
      ancestryLabel: "Especie",
    };
  }
  return {
    showAncestry: false,
    showDeity: false,
    classLabel: "Clase",
    ancestryLabel: "Linaje",
  };
}

/** Subtítulo compacto (clase · especie si aplica · nivel…). */
export function heroIdentityLine(opts: {
  game_system?: string | null;
  class?: string | null;
  ancestry?: string | null;
  extra?: (string | null | undefined)[];
}): string {
  const vis = heroFieldVisibility(opts.game_system);
  const bits: string[] = [];
  if (vis.showAncestry && opts.ancestry) bits.push(opts.ancestry);
  if (opts.class) bits.push(opts.class);
  for (const e of opts.extra ?? []) {
    if (e) bits.push(e);
  }
  return bits.join(" · ");
}
