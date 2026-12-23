import { attrModFor, resolveGameSystem } from "@/lib/rules";
import type { Hero } from "@/lib/types";

const ATTRS = [
  ["FUE", "attr_str"],
  ["DES", "attr_dex"],
  ["CON", "attr_con"],
  ["INT", "attr_int"],
  ["SAB", "attr_wis"],
  ["CAR", "attr_cha"],
] as const;

/** Atributos en zócalos, con modificador, para leerlos de un vistazo. */
export function HeroAttrSockets({ hero }: { hero: Hero }) {
  const system = resolveGameSystem(hero.game_system);
  return (
    <div className="hero-attrs">
      {ATTRS.map(([label, key]) => {
        const value = hero[key];
        const mod = attrModFor(system, value);
        return (
          <div key={key} className="socket hero-attrs__cell">
            <span className="hero-attrs__label">{label}</span>
            <strong className="tabular-nums">{value}</strong>
            <span className="hero-attrs__mod tabular-nums">
              {mod >= 0 ? "+" : ""}
              {mod}
            </span>
          </div>
        );
      })}
    </div>
  );
}
