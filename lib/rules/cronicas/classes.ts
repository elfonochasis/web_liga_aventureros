/**
 * Crónicas de la Marca del Este: especies, clases, alineamientos, dinero inicial
 * y ayudas de carga (límite de carga / valor de estorbo).
 * Fuente: Crónicas de la Marca del Este, caps. 2-5 (datos transcritos del libro).
 */
import { attachProgression, CRONICAS_PROGRESSION } from "../progression";
import type { ClassDef, SpeciesDef, StartingGold } from "../types";

const ALL_CLASSES = "todas" as const;

export const cronicasSpecies: SpeciesDef[] = [
  {
    id: "humano",
    name: "Humano",
    modifiers: {},
    languages: ["común", "lenguaje regional (a criterio del Narrador)"],
    size: "mediano",
    movement: 10,
    favoredClasses: ALL_CLASSES,
    notes: "Una característica primaria según la clase y dos de libre elección. Esperanza de vida hasta 70 años.",
    traits: [
      "Una característica primaria de la clase + dos de libre elección.",
      "Todas las clases son predilectas.",
      "Esperanza de vida hasta ~70 años.",
    ],
  },
  {
    id: "elfo",
    name: "Elfo",
    modifiers: { dex: 1, con: -1 },
    languages: ["elfo", "común", "enano", "orco", "goblin", "mediano", "dracónico"],
    size: "mediano",
    movement: 10,
    favoredClasses: ["bardo", "caballero", "druida", "explorador", "guerrero", "ladron", "mago"],
    skillNotes: [
      "Como explorador: +2 a moverse en silencio, +2 a encontrar trampas.",
      "Como asesino o ladrón: +2 a escuchar, +2 a moverse en silencio, +2 a encontrar trampas.",
    ],
    notes: "Esperanza de vida hasta 1.500 años. Sentidos afinados (+2 a escuchar) y resistencia al sueño.",
    traits: [
      "DES +1, CON −1.",
      "Sentidos afinados (+2 a escuchar); resistencia al sueño.",
      "Movimiento 10 m; tamaño mediano.",
    ],
  },
  {
    id: "elfo-oscuro",
    name: "Elfo oscuro",
    modifiers: { dex: 1, con: -1 },
    languages: ["elfo", "común", "enano", "orco", "goblin", "mediano", "dracónico"],
    size: "mediano",
    movement: 10,
    favoredClasses: ["asesino", "clerigo", "explorador", "guerrero", "ladron", "mago"],
    skillNotes: [
      "Como explorador: +2 a moverse en silencio, +2 a encontrar trampas.",
      "Como asesino o ladrón: +2 a escuchar, +2 a moverse en silencio, +2 a encontrar trampas.",
    ],
    notes: "Esperanza de vida hasta 1.500 años.",
    traits: ["DES +1, CON −1.", "Movimiento 10 m; tamaño mediano.", "Esperanza de vida hasta ~1.500 años."],
  },
  {
    id: "enano",
    name: "Enano",
    modifiers: { dex: -1, con: 1 },
    languages: ["enano", "común", "gnomo", "orco", "goblin", "mediano", "ogro", "gigante", "trol"],
    size: "pequeño",
    movement: 6,
    favoredClasses: ["barbaro", "bardo", "clerigo", "ladron", "guerrero"],
    skillNotes: ["Como asesino o ladrón: +2 a encontrar trampas en el interior de construcciones."],
    notes: "Esperanza de vida hasta 550 años.",
    traits: ["DES −1, CON +1.", "Tamaño pequeño; movimiento 6 m.", "Esperanza de vida hasta ~550 años."],
  },
  {
    id: "gnomo",
    name: "Gnomo",
    modifiers: { int: 1, str: -1 },
    languages: ["gnomo", "común", "enano", "elfo", "halfling", "kobold", "goblin"],
    size: "pequeño",
    movement: 6,
    favoredClasses: ["bardo", "druida", "ilusionista", "ladron"],
    skillNotes: ["Como asesino o ladrón: +3 a escuchar."],
    notes: "Esperanza de vida hasta 350 años.",
    traits: ["INT +1, FUE −1.", "Tamaño pequeño; movimiento 6 m.", "Esperanza de vida hasta ~350 años."],
  },
  {
    id: "halfling",
    name: "Halfling",
    modifiers: { dex: 1, str: -1 },
    languages: ["halfling", "común", "enano", "gnomo", "elfo", "goblin"],
    size: "pequeño",
    movement: 6,
    favoredClasses: ["bardo", "clerigo", "druida", "explorador", "guerrero", "ladron"],
    skillNotes: [
      "Como explorador: +2 a camuflaje, +2 a moverse en silencio.",
      "Como asesino o ladrón: +2 a moverse en silencio, +2 a esconderse.",
    ],
    notes: "Esperanza de vida hasta 100 años.",
    traits: ["DES +1, FUE −1.", "Tamaño pequeño; movimiento 6 m.", "Esperanza de vida hasta ~100 años."],
  },
  {
    id: "semielfo",
    name: "Semielfo",
    modifiers: { dex: 1, con: -1 },
    languages: ["común", "elfo", "mediano", "enano"],
    size: "mediano",
    movement: 10,
    favoredClasses: ALL_CLASSES,
    skillNotes: [
      "Como explorador: +2 a moverse en silencio, +2 a encontrar trampas.",
      "Como asesino o ladrón: +2 a escuchar, +2 a moverse en silencio, +2 a encontrar trampas.",
    ],
    notes: "Esperanza de vida hasta 200 años.",
    traits: ["DES +1, CON −1.", "Todas las clases predilectas.", "Movimiento 10 m; esperanza de vida ~200 años."],
  },
  {
    id: "semiorco",
    name: "Semiorco",
    modifiers: { str: 1, con: 1, cha: -2 },
    languages: ["común", "orco", "goblin"],
    size: "mediano",
    movement: 10,
    favoredClasses: ["asesino", "barbaro", "clerigo", "explorador", "guerrero", "ladron"],
    skillNotes: ["Como explorador: +2 a rastrear."],
    notes: "Esperanza de vida hasta 60 años.",
    traits: ["FUE +1, CON +1, CAR −2.", "Movimiento 10 m.", "Esperanza de vida hasta ~60 años."],
  },
];

/** Construye la fórmula de dinero inicial a partir de dados y rango del libro. */
const gold = (dice: string, min: number, max: number): StartingGold => ({ dice, min, max });
const G_FIGHTER = gold("3d8x10", 30, 240); // Explorador, Guerrero
const G_ROGUE = gold("3d4x10", 30, 120); // Asesino, Bardo, Ladrón
const G_WILD = gold("2d4x10", 20, 80); // Bárbaro, Místico
const G_ARCANE = gold("1d10x10", 10, 100); // Ilusionista, Mago
const G_DIVINE = gold("2d10x10", 20, 200); // Clérigo, Druida
const G_NOBLE = gold("6d4x10", 60, 240); // Caballero, Paladín

/** Tabla «dinero inicial» del libro, por clase. */
export const cronicasStartingGold: Record<string, StartingGold> = {
  explorador: G_FIGHTER,
  guerrero: G_FIGHTER,
  asesino: G_ROGUE,
  bardo: G_ROGUE,
  ladron: G_ROGUE,
  barbaro: G_WILD,
  mistico: G_WILD,
  ilusionista: G_ARCANE,
  mago: G_ARCANE,
  clerigo: G_DIVINE,
  druida: G_DIVINE,
  caballero: G_NOBLE,
  paladin: G_NOBLE,
};

const def = (c: Omit<ClassDef, "startingGold" | "startingGoldDice">): ClassDef => {
  const g = cronicasStartingGold[c.id];
  return { ...c, startingGold: g, startingGoldDice: g.dice };
};

const cronicasClassDefs: ClassDef[] = [
  def({
    id: "asesino",
    name: "Asesino",
    hitDie: 6,
    primaries: ["dex"],
    alignments: ["cualquiera no bueno"],
    weapons: ["cualquiera"],
    armor: ["armadura de cuero acolchado, endurecido o tachonado"],
    features: [
      "Habilidades de asesino (sigilo, trampas, venenos… según tabla de clase).",
      "Alineamiento: cualquiera no bueno.",
      "Armadura de cuero; armas cualquiera. DG d6.",
    ],
  }),
  def({
    id: "barbaro",
    name: "Bárbaro",
    hitDie: 12,
    primaries: ["con"],
    weapons: ["cualquiera"],
    armor: ["cualquiera"],
    features: [
      "Furia / resistencia salvaje (según manual).",
      "Cualquier arma y armadura. DG d12.",
      "Afinidad con el yermo y la supervivencia.",
    ],
  }),
  def({
    id: "bardo",
    name: "Bardo",
    hitDie: 10,
    primaries: ["cha"],
    weapons: [
      "arcos",
      "bastón",
      "cachiporra",
      "cerbatana",
      "cimitarra",
      "daga",
      "dardos",
      "espada corta",
      "espada larga",
      "hacha de mano",
      "jabalina",
      "lanza",
      "martillos",
    ],
    armor: [
      "armaduras de cuero",
      "armadura de anillas",
      "camisote de mallas",
      "cota de escamas",
      "armadura laminada",
      "peto de coraza",
    ],
    features: [
      "Música, lore e inspiración (habilidades de bardo).",
      "Armas y armaduras limitadas (lista de clase).",
      "Primaria CAR. DG d10.",
    ],
  }),
  def({
    id: "caballero",
    name: "Caballero",
    hitDie: 10,
    primaries: ["cha"],
    weapons: ["cualquiera salvo las prohibidas por su código de conducta"],
    armor: ["cualquiera"],
    features: [
      "Código de conducta / honor de caballería.",
      "Montura y liderazgo (según manual).",
      "Cualquier armadura; armas con restricciones del código. DG d10.",
    ],
  }),
  def({
    id: "clerigo",
    name: "Clérigo",
    hitDie: 8,
    primaries: ["wis"],
    spellLists: ["clerigo"],
    weapons: ["bastón", "cachiporra", "garrote", "honda", "lucero del alba", "martillo de guerra", "martillo ligero", "maza"],
    armor: ["cualquiera"],
    features: [
      "Conjuros divinos; vínculo con deidad.",
      "Expulsar / influir muertos vivientes (según manual).",
      "Armas contundentes de la lista; cualquier armadura. DG d8.",
    ],
  }),
  def({
    id: "druida",
    name: "Druida",
    hitDie: 8,
    primaries: ["wis"],
    spellLists: ["druida"],
    alignments: ["cualquiera neutral"],
    weapons: [
      "arcos",
      "bastón",
      "cimitarra",
      "daga",
      "espada corta",
      "espada larga",
      "garrote",
      "guadaña",
      "hacha de mano",
      "honda",
      "hoz",
      "martillos",
      "maza",
      "lanza",
    ],
    armor: ["solo armaduras de cuero"],
    features: [
      "Conjuros druidicos; alineamiento neutral.",
      "Solo armaduras de cuero; armas de la lista natural.",
      "Formas / poderes de la naturaleza a niveles altos (manual). DG d8.",
    ],
  }),
  def({
    id: "explorador",
    name: "Explorador",
    hitDie: 10,
    primaries: ["str"],
    weapons: ["cualquiera"],
    armor: [
      "armaduras de cuero",
      "armadura de anillas",
      "armadura de varillas",
      "cota de escamas",
      "cota de mallas",
      "peto de coraza",
    ],
    features: [
      "Rastrear, camuflaje y supervivencia.",
      "Armaduras medias/ligeras de la lista; cualquier arma. DG d10.",
      "Bonificadores raciales de especie si aplica (ver especie).",
    ],
  }),
  def({
    id: "guerrero",
    name: "Guerrero",
    hitDie: 10,
    primaries: ["str"],
    weapons: ["cualquiera"],
    armor: ["cualquiera"],
    features: [
      "Especialista en combate; mejor progresión marcial.",
      "Cualquier arma y armadura. DG d10.",
    ],
  }),
  def({
    id: "ilusionista",
    name: "Ilusionista",
    hitDie: 4,
    primaries: ["int"],
    spellLists: ["ilusionista"],
    weapons: ["bastón", "daga", "dardo", "garrote"],
    armor: ["ninguna"],
    features: [
      "Conjuros de ilusionista (lista propia).",
      "Sin armadura; armas ligeras. DG d4.",
    ],
  }),
  def({
    id: "ladron",
    name: "Ladrón",
    hitDie: 6,
    primaries: ["dex"],
    weapons: ["cualquiera"],
    armor: ["armadura de cuero acolchado, endurecido o tachonado"],
    features: [
      "Habilidades de ladrón (sigilo, trampas, abrir cerraduras…).",
      "Armadura de cuero; cualquier arma. DG d6.",
      "Bonificadores raciales de especie si aplica (ver especie).",
    ],
  }),
  def({
    id: "mago",
    name: "Mago",
    hitDie: 4,
    primaries: ["int"],
    spellLists: ["mago"],
    weapons: ["bastón", "daga", "dardo", "garrote"],
    armor: ["ninguna"],
    features: [
      "Conjuros arcanos; grimorio.",
      "Sin armadura; armas ligeras. DG d4.",
    ],
  }),
  def({
    id: "mistico",
    name: "Místico",
    hitDie: 12,
    primaries: ["con"],
    weapons: [
      "cualquiera salvo arcos, ballestas y armas muy pesadas a dos manos (espada bastarda, espada a dos manos, hacha de batalla, lanza de caballería, martillo de guerra, tridente y pica)",
    ],
    armor: ["ninguna"],
    features: [
      "Poderes místicos / ki (según manual).",
      "Sin armadura; armas restringidas (sin arcos ni armas muy pesadas). DG d12.",
    ],
  }),
  def({
    id: "paladin",
    name: "Paladín",
    hitDie: 10,
    primaries: ["cha"],
    alignments: ["legal bueno"],
    weapons: ["cualquiera"],
    armor: ["cualquiera"],
    features: [
      "Solo legal bueno; código sagrado.",
      "Poderes de imposición / aura (según manual).",
      "Cualquier arma y armadura. DG d10.",
    ],
  }),
];

export const cronicasClasses: ClassDef[] = cronicasClassDefs.map((c) =>
  attachProgression(c, CRONICAS_PROGRESSION[c.id]),
);

export const cronicasAlignments = [
  "Legal bueno",
  "Neutral bueno",
  "Caótico bueno",
  "Legal neutral",
  "Neutral",
  "Caótico neutral",
  "Legal maligno",
  "Neutral maligno",
  "Caótico maligno",
];

/* ------------------------------------------------------------------ */
/* Carga: límite de carga (LC) y valor de estorbo (VE)                 */
/* ------------------------------------------------------------------ */

/** Monedas que suman 1 VE. */
export const CRONICAS_COINS_PER_VE = 150;

/** VE aportado por `coins` monedas de cualquier tipo (1 VE por cada 150, redondeo hacia abajo). */
export function cronicasCoinEncumbrance(coins: number): number {
  return Math.floor(Math.max(0, coins) / CRONICAS_COINS_PER_VE);
}

/**
 * Límite de carga de un aventurero: FUE (+3 si FUE es primaria; +3 más si además CON es primaria).
 * Recibe las primarias de la clase para no repetir la regla en cada llamador.
 */
export function cronicasLoadLimitFor(str: number, primaries: ReadonlyArray<string> | undefined): number {
  const strP = !!primaries?.includes("str");
  const conP = !!primaries?.includes("con");
  return str + (strP ? 3 : 0) + (strP && conP ? 3 : 0);
}

export type CronicasLoadState = "ligera" | "media" | "sobrecargado";

/** Categoría de carga según el VE total acumulado (ligera ≤ LC, media ≤ LC×3, sobrecargado > LC×3). */
export function cronicasLoadState(totalVE: number, lc: number): CronicasLoadState {
  if (totalVE <= lc) return "ligera";
  if (totalVE <= lc * 3) return "media";
  return "sobrecargado";
}

/** Penalizador al movimiento (m/asalto) y a DES según la categoría; el movimiento nunca baja de 3. */
export function cronicasLoadEffects(state: CronicasLoadState, baseMovement: number) {
  if (state === "ligera") return { movement: baseMovement, dexRollPenalty: 0, dexRollsFail: false, loseDexAc: false };
  if (state === "media") return { movement: Math.max(3, baseMovement - 3), dexRollPenalty: -2, dexRollsFail: false, loseDexAc: false };
  return { movement: 3, dexRollPenalty: 0, dexRollsFail: true, loseDexAc: true };
}
