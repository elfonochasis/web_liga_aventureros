/**
 * Crónicas de la Marca del Este: especies, clases, alineamientos, dinero inicial
 * y ayudas de carga (límite de carga / valor de estorbo).
 * Fuente: Crónicas de la Marca del Este, caps. 2-5 (datos transcritos del libro).
 * Rasgos: «Título | Descripción» vía `feat` para rule_features.
 */
import { feat } from "../feature-text";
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
      feat(
        "Características flexibles",
        "Una característica primaria de la clase + dos de libre elección.",
      ),
      feat("Clases predilectas", "Todas las clases son predilectas."),
      feat("Longevidad", "Esperanza de vida hasta ~70 años."),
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
      feat(
        "Pericias (explorador)",
        "Como explorador: +2 a moverse en silencio, +2 a encontrar trampas.",
      ),
      feat(
        "Pericias (asesino/ladrón)",
        "Como asesino o ladrón: +2 a escuchar, +2 a moverse en silencio, +2 a encontrar trampas.",
      ),
    ],
    notes: "Esperanza de vida hasta 1.500 años. Sentidos afinados (+2 a escuchar) y resistencia al sueño.",
    traits: [
      feat("Modificadores", "DES +1, CON −1."),
      feat(
        "Sentidos élficos",
        "Sentidos afinados (+2 a escuchar); resistencia al sueño.",
      ),
      feat("Tamaño y marcha", "Movimiento 10 m; tamaño mediano."),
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
      feat(
        "Pericias (explorador)",
        "Como explorador: +2 a moverse en silencio, +2 a encontrar trampas.",
      ),
      feat(
        "Pericias (asesino/ladrón)",
        "Como asesino o ladrón: +2 a escuchar, +2 a moverse en silencio, +2 a encontrar trampas.",
      ),
    ],
    notes: "Esperanza de vida hasta 1.500 años.",
    traits: [
      feat("Modificadores", "DES +1, CON −1."),
      feat("Tamaño y marcha", "Movimiento 10 m; tamaño mediano."),
      feat("Longevidad", "Esperanza de vida hasta ~1.500 años."),
    ],
  },
  {
    id: "enano",
    name: "Enano",
    modifiers: { dex: -1, con: 1 },
    languages: ["enano", "común", "gnomo", "orco", "goblin", "mediano", "ogro", "gigante", "trol"],
    size: "pequeño",
    movement: 6,
    favoredClasses: ["barbaro", "bardo", "clerigo", "ladron", "guerrero"],
    skillNotes: [
      feat(
        "Trampas en piedra",
        "Como asesino o ladrón: +2 a encontrar trampas en el interior de construcciones.",
      ),
    ],
    notes: "Esperanza de vida hasta 550 años.",
    traits: [
      feat("Modificadores", "DES −1, CON +1."),
      feat("Tamaño y marcha", "Tamaño pequeño; movimiento 6 m."),
      feat("Longevidad", "Esperanza de vida hasta ~550 años."),
    ],
  },
  {
    id: "gnomo",
    name: "Gnomo",
    modifiers: { int: 1, str: -1 },
    languages: ["gnomo", "común", "enano", "elfo", "halfling", "kobold", "goblin"],
    size: "pequeño",
    movement: 6,
    favoredClasses: ["bardo", "druida", "ilusionista", "ladron"],
    skillNotes: [feat("Escuchar", "Como asesino o ladrón: +3 a escuchar.")],
    notes: "Esperanza de vida hasta 350 años.",
    traits: [
      feat("Modificadores", "INT +1, FUE −1."),
      feat("Tamaño y marcha", "Tamaño pequeño; movimiento 6 m."),
      feat("Longevidad", "Esperanza de vida hasta ~350 años."),
    ],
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
      feat(
        "Pericias (explorador)",
        "Como explorador: +2 a camuflaje, +2 a moverse en silencio.",
      ),
      feat(
        "Pericias (asesino/ladrón)",
        "Como asesino o ladrón: +2 a moverse en silencio, +2 a esconderse.",
      ),
    ],
    notes: "Esperanza de vida hasta 100 años.",
    traits: [
      feat("Modificadores", "DES +1, FUE −1."),
      feat("Tamaño y marcha", "Tamaño pequeño; movimiento 6 m."),
      feat("Longevidad", "Esperanza de vida hasta ~100 años."),
    ],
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
      feat(
        "Pericias (explorador)",
        "Como explorador: +2 a moverse en silencio, +2 a encontrar trampas.",
      ),
      feat(
        "Pericias (asesino/ladrón)",
        "Como asesino o ladrón: +2 a escuchar, +2 a moverse en silencio, +2 a encontrar trampas.",
      ),
    ],
    notes: "Esperanza de vida hasta 200 años.",
    traits: [
      feat("Modificadores", "DES +1, CON −1."),
      feat("Clases predilectas", "Todas las clases predilectas."),
      feat("Tamaño y longevidad", "Movimiento 10 m; esperanza de vida ~200 años."),
    ],
  },
  {
    id: "semiorco",
    name: "Semiorco",
    modifiers: { str: 1, con: 1, cha: -2 },
    languages: ["común", "orco", "goblin"],
    size: "mediano",
    movement: 10,
    favoredClasses: ["asesino", "barbaro", "clerigo", "explorador", "guerrero", "ladron"],
    skillNotes: [feat("Rastrear", "Como explorador: +2 a rastrear.")],
    notes: "Esperanza de vida hasta 60 años.",
    traits: [
      feat("Modificadores", "FUE +1, CON +1, CAR −2."),
      feat("Tamaño y marcha", "Movimiento 10 m."),
      feat("Longevidad", "Esperanza de vida hasta ~60 años."),
    ],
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
      feat(
        "Habilidades de asesino",
        "Sigilo, trampas, venenos… según la tabla de clase.",
      ),
      feat("Alineamiento", "Alineamiento: cualquiera no bueno."),
      feat("Equipo y DG", "Armadura de cuero; armas cualquiera. DG d6."),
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
      feat("Furia salvaje", "Furia / resistencia salvaje según el manual."),
      feat("Arsenal completo", "Cualquier arma y armadura. DG d12."),
      feat("Yermo", "Afinidad con el yermo y la supervivencia."),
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
      feat("Música y lore", "Música, lore e inspiración (habilidades de bardo)."),
      feat(
        "Equipo limitado",
        "Armas y armaduras limitadas (lista de clase).",
      ),
      feat("Primaria CAR", "Primaria CAR. DG d10."),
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
      feat("Código de conducta", "Código de conducta / honor de caballería."),
      feat("Montura y liderazgo", "Montura y liderazgo según el manual."),
      feat(
        "Equipo y código",
        "Cualquier armadura; armas con restricciones del código. DG d10.",
      ),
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
      feat("Conjuros divinos", "Conjuros divinos; vínculo con deidad."),
      feat(
        "Expulsar muertos vivientes",
        "Expulsar / influir muertos vivientes según el manual.",
      ),
      feat(
        "Armamento sagrado",
        "Armas contundentes de la lista; cualquier armadura. DG d8.",
      ),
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
      feat("Conjuros druidicos", "Conjuros druidicos; alineamiento neutral."),
      feat(
        "Equipo natural",
        "Solo armaduras de cuero; armas de la lista natural.",
      ),
      feat(
        "Formas de la naturaleza",
        "Formas / poderes de la naturaleza a niveles altos (manual). DG d8.",
      ),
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
      feat("Supervivencia", "Rastrear, camuflaje y supervivencia."),
      feat(
        "Equipo de campo",
        "Armaduras medias/ligeras de la lista; cualquier arma. DG d10.",
      ),
      feat(
        "Bonos de especie",
        "Bonificadores raciales de especie si aplica (ver especie).",
      ),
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
      feat(
        "Especialista en combate",
        "Especialista en combate; mejor progresión marcial.",
      ),
      feat("Arsenal completo", "Cualquier arma y armadura. DG d10."),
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
      feat("Conjuros de ilusión", "Conjuros de ilusionista (lista propia)."),
      feat("Sin armadura", "Sin armadura; armas ligeras. DG d4."),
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
      feat(
        "Habilidades de ladrón",
        "Sigilo, trampas, abrir cerraduras… según la tabla de clase.",
      ),
      feat("Equipo ligero", "Armadura de cuero; cualquier arma. DG d6."),
      feat(
        "Bonos de especie",
        "Bonificadores raciales de especie si aplica (ver especie).",
      ),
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
      feat("Conjuros arcanos", "Conjuros arcanos; grimorio."),
      feat("Sin armadura", "Sin armadura; armas ligeras. DG d4."),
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
      feat("Poderes místicos", "Poderes místicos / ki según el manual."),
      feat(
        "Sin armadura",
        "Sin armadura; armas restringidas (sin arcos ni armas muy pesadas). DG d12.",
      ),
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
      feat("Código sagrado", "Solo legal bueno; código sagrado."),
      feat(
        "Imposición y aura",
        "Poderes de imposición / aura según el manual.",
      ),
      feat("Arsenal completo", "Cualquier arma y armadura. DG d10."),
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
