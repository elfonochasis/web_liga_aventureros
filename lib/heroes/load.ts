/**
 * Carga de la hoja: VE y monedas en Crónicas; kilos y umbral racial en Aventuras.
 * Fuente: Crónicas cap. 5; Aventuras, «Carga soportable» (Caja Roja).
 */
import {
  cronicasCoinEncumbrance,
  cronicasLoadEffects,
  cronicasLoadLimitFor,
  cronicasLoadState,
  findHeroClass,
  movementForHero,
  resolveGameSystem,
  type CatalogItem,
} from "@/lib/rules";
import { matchKey } from "@/lib/rules/foundry/names";
import type { Hero, HeroInventoryItem } from "@/lib/types";

export type HeroLoad =
  | {
      system: "cronicas";
      ve: number;
      lc: number;
      state: "ligera" | "media" | "sobrecargado";
      movement: number;
      label: string;
    }
  | {
      system: "aventuras";
      kg: number;
      state: "ligera" | "pesada" | "excesiva";
      movement: number;
      label: string;
    };

/** Kilos a partir de los cuales Aventuras considera carga pesada. Más de 80 es excesiva. */
export function aventurasHeavyFromKg(ancestry: string | null | undefined): number {
  const key = matchKey(ancestry ?? "");
  if (/^(elfo|halfling|mediano)/.test(key) || key.includes("elfo")) return 30;
  if (/^(enano|gnomo)/.test(key)) return 50;
  return 40;
}

function baseMovement(
  system: "aventuras" | "cronicas",
  hero: Pick<Hero, "ancestry" | "sheet">,
): number {
  const sheet = (hero.sheet ?? {}) as { movement?: string | number };
  const fallback = system === "cronicas" ? 9 : 12;
  return Number.parseFloat(movementForHero(system, hero.ancestry, sheet.movement)) || fallback;
}

/** Suma lo que lleva el héroe, equipado o en la mochila. */
export function heroLoad(
  hero: Pick<Hero, "game_system" | "class" | "ancestry" | "gold" | "sheet" | "attr_str">,
  inventory: HeroInventoryItem[],
  catalogOf: (item: HeroInventoryItem) => CatalogItem | undefined,
): HeroLoad {
  const system = resolveGameSystem(hero.game_system);
  if (system === "aventuras") {
    let kg = 0;
    for (const item of inventory) {
      // shortcut: sin peso de catálogo suma 0; las monedas de Aventuras no tienen kg en estas reglas.
      kg += (catalogOf(item)?.weightKg ?? 0) * item.qty;
    }
    const rounded = Math.round(kg * 10) / 10;
    const heavyFrom = aventurasHeavyFromKg(hero.ancestry);
    const state = rounded > 80 ? "excesiva" : rounded >= heavyFrom ? "pesada" : "ligera";
    const base = baseMovement(system, hero);
    const movement = state === "ligera" ? base : base / 2;
    const stateLabel = state === "ligera" ? "Carga ligera" : state === "pesada" ? "Carga pesada" : "Carga excesiva";
    return {
      system,
      kg: rounded,
      state,
      movement,
      label: `${stateLabel} · ${rounded} kg · ${movement} m`,
    };
  }

  let ve = cronicasCoinEncumbrance(Number(hero.gold) || 0);
  for (const item of inventory) {
    const cat = catalogOf(item);
    // shortcut: sin catálogo el VE queda en 0; al importar pesos de objetos sueltos, sumarlos aquí.
    ve += (cat?.encumbrance ?? 0) * item.qty;
  }
  const cls = findHeroClass(system, hero.class);
  const lc = cronicasLoadLimitFor(hero.attr_str, cls?.primaries);
  const state = cronicasLoadState(ve, lc);
  const effects = cronicasLoadEffects(state, baseMovement(system, hero));
  const stateLabel = state === "ligera" ? "Carga ligera" : state === "media" ? "Carga media" : "Sobrecargado";
  const dex = effects.dexRollsFail ? " · DES falla" : effects.dexRollPenalty ? " · -2 DES" : "";
  return {
    system,
    ve,
    lc,
    state,
    movement: effects.movement,
    label: `${stateLabel} · ${ve} VE (LC ${lc}) · ${effects.movement} m${dex}`,
  };
}

/** Crónicas: no se añade ni se equipa si el total superaría LC×3. Aventuras no bloquea: el manual reduce el movimiento. */
export function loadBlocksCarry(load: HeroLoad): string | null {
  if (load.system !== "cronicas" || load.state !== "sobrecargado") return null;
  return `Sobrecargado: ${load.ve} VE supera el triple del límite (${load.lc * 3}).`;
}
