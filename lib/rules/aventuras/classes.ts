/**
 * Aventuras en la Marca del Este (Caja Roja + clases avanzadas): clases, alineamientos
 * y dinero inicial. Requisitos, dado de golpe y nivel máximo transcritos del libro;
 * los campos marcados como «supuesto» no se pudieron leer del OCR.
 * `features` resume rasgos de mesa (no sustituye el manual).
 */
import { attachProgression, AVENTURAS_PROGRESSION } from "../progression";
import type { ClassDef, SpeciesDef, StartingGold } from "../types";

/** Dinero inicial de AME: 3d8 × 10 monedas de oro para todas las clases (30-240 mo). */
export const aventurasStartingGold: StartingGold = { dice: "3d8x10", min: 30, max: 240 };

/** Alineamientos de AME. */
export const aventurasAlignments = ["Legal", "Neutral", "Caótico"];

const def = (c: Omit<ClassDef, "startingGold" | "startingGoldDice">): ClassDef => ({
  ...c,
  startingGold: aventurasStartingGold,
  startingGoldDice: aventurasStartingGold.dice,
});

const aventurasClassDefs: ClassDef[] = [
  // --- Básicas ---
  def({
    id: "clerigo",
    name: "Clérigo",
    hitDie: 6,
    primaries: ["wis"],
    minAttrs: { wis: 10 },
    spellLists: ["clerigo"],
    weapons: ["armas contundentes (maza, martillo, bastón…)"],
    armor: ["cualquier armadura y escudo"],
    features: [
      "Expulsa / controla muertos vivientes (Turn undead).",
      "Lanza conjuros divinos desde el nivel 1.",
      "Armas contundentes; armadura y escudo permitidos.",
    ],
  }),
  def({
    id: "elfo",
    name: "Elfo",
    hitDie: 6,
    primaries: ["dex", "int"],
    minAttrs: { int: 12, dex: 13 },
    maxLevel: 10,
    spellLists: ["mago"],
    raceAsClass: true,
    weapons: ["como guerrero y mago"],
    armor: ["cualquier armadura (conjurando con restricciones del manual)"],
    features: [
      "Raza-como-clase: combate y conjuros de mago.",
      "Infravisión; detectar puertas secretas.",
      "Inmunidad a la parálisis de necrófagos.",
      "Nivel máximo 10.",
    ],
  }),
  def({
    id: "enano",
    name: "Enano",
    hitDie: 8,
    primaries: ["str"],
    minAttrs: { con: 9 },
    maxLevel: 12,
    raceAsClass: true,
    weapons: ["cualquier arma"],
    armor: ["cualquier armadura y escudo"],
    features: [
      "Raza-como-clase de combate (dado d8).",
      "Infravisión; detectar trampas / desniveles en piedra.",
      "Bonificadores frente a gigantes y criaturas grandes (según manual).",
      "Nivel máximo 12.",
    ],
  }),
  def({
    id: "explorador",
    name: "Explorador",
    hitDie: 8,
    primaries: ["str", "wis"],
    minAttrs: { str: 12, dex: 9, wis: 12 },
    weapons: ["cualquier arma"],
    armor: ["armaduras ligeras / medias según manual"],
    features: [
      "Rastrear y sobrevivir en el yermo.",
      "Bonificadores contra humanoides / enemigos naturales (según nivel).",
      "Dado de golpe d8.",
    ],
  }),
  def({
    id: "guerrero",
    name: "Guerrero",
    hitDie: 8,
    primaries: ["str"],
    weapons: ["cualquier arma"],
    armor: ["cualquier armadura y escudo"],
    features: [
      "Mejor progresión de combate de las clases básicas.",
      "Cualquier arma y armadura.",
      "Dado de golpe d8.",
    ],
  }),
  def({
    id: "halfling",
    name: "Halfling",
    hitDie: 6,
    primaries: ["str", "dex"],
    minAttrs: { dex: 9, con: 9 },
    maxLevel: 8,
    raceAsClass: true,
    weapons: ["armas adecuadas a su tamaño; proyectiles"],
    armor: ["cualquier armadura (tamaño pequeño)"],
    features: [
      "Raza-como-clase de combate ágil (d6).",
      "Esconderse a la intemperie; bonificadores a proyectiles.",
      "CA mejorada frente a criaturas grandes (según manual).",
      "Nivel máximo 8.",
    ],
  }),
  def({
    id: "ladron",
    name: "Ladrón",
    hitDie: 4,
    primaries: ["dex"],
    minAttrs: { dex: 10 },
    weapons: ["armas ligeras / de ladrón"],
    armor: ["cuero (sin escudo habitualmente)"],
    features: [
      "Habilidades de ladrón (abrir cerraduras, trampas, sigilo, trepar, oír…).",
      "Ataque furtivo / backstab según reglas del manual.",
      "Dado de golpe d4; armadura ligera.",
    ],
  }),
  def({
    id: "mago",
    name: "Mago",
    hitDie: 4,
    primaries: ["int"],
    minAttrs: { int: 12 },
    spellLists: ["mago"],
    weapons: ["daga, bastón, dardo…"],
    armor: ["ninguna"],
    features: [
      "Lanza conjuros arcanos; libro de conjuros.",
      "Sin armadura; armas restringidas.",
      "Dado de golpe d4.",
    ],
  }),
  // --- Avanzadas ---
  def({
    id: "paladin",
    name: "Paladín",
    hitDie: 8,
    primaries: ["str", "cha"],
    minAttrs: { str: 12, wis: 12, cha: 12 },
    alignments: ["Legal"],
    spellLists: ["clerigo"],
    spellcastingStartLevel: 9,
    weapons: ["cualquier arma"],
    armor: ["cualquier armadura y escudo"],
    features: [
      "Solo alineamiento Legal.",
      "Detectar el mal; imposición de manos / curación (según manual).",
      "Lanza conjuros de clérigo desde el nivel 9 (sin pergaminos).",
      "Requisitos FUE/SAB/CAR 12.",
    ],
    notes: "Lanza conjuros de clérigo desde el nivel 9 (sin pergaminos). Requisitos FUE/SAB/CAR 12 (Caja Roja).",
  }),
  def({
    id: "asesino",
    name: "Asesino",
    hitDie: 4,
    primaries: ["dex"],
    minAttrs: { str: 12, dex: 12, int: 12 },
    maxLevel: 15,
    weapons: ["como ladrón / venenos según manual"],
    armor: ["cuero"],
    features: [
      "Habilidades de sigilo y asesinato (derivado de ladrón).",
      "Uso de venenos y disfraz (según manual).",
      "Requisitos FUE/DES/INT 12. Nivel máximo 15.",
    ],
    notes: "Requisitos FUE/DES/INT 12. El manual no marca característica principal (derivado de ladrón).",
  }),
  def({
    id: "barbaro",
    name: "Bárbaro",
    hitDie: 8,
    primaries: ["str"],
    minAttrs: { str: 14, con: 14 },
    maxLevel: 15,
    weapons: ["cualquier arma"],
    armor: ["armaduras no metálicas / según manual"],
    features: [
      "Furia / resistencia salvaje (según manual).",
      "Requisitos FUE y CON 14.",
      "Nivel máximo 15.",
    ],
  }),
  def({
    id: "bardo",
    name: "Bardo",
    hitDie: 6,
    primaries: ["cha"],
    minAttrs: { str: 12, int: 12, cha: 15 },
    maxLevel: 20,
    weapons: ["armas limitadas"],
    armor: ["armaduras ligeras"],
    features: [
      "Música / inspiración y conocimientos de lore.",
      "Habilidades mixtas de combate y magia (según manual).",
      "Requisito CAR 15. Nivel máximo 20.",
    ],
  }),
  def({
    id: "elfo-oscuro",
    name: "Elfo oscuro",
    hitDie: 6,
    primaries: ["str", "dex", "int"],
    minAttrs: { str: 10, dex: 10, int: 10, cha: 10 },
    maxLevel: 10,
    spellLists: ["mago"],
    raceAsClass: true,
    weapons: ["como elfo"],
    armor: ["como elfo"],
    features: [
      "Raza-como-clase: combate y magia.",
      "Infravisión / sentidos del Inframundo (según manual).",
      "Requisitos FUE/DES/INT/CAR 10. Nivel máximo 10.",
    ],
    notes: "Requisitos FUE/DES/INT/CAR 10; primarias FUE, DES e INT (Caja Roja).",
  }),
  def({
    id: "gnomo",
    name: "Gnomo",
    hitDie: 6,
    primaries: ["con"],
    minAttrs: { con: 9, dex: 9 },
    maxLevel: 10,
    raceAsClass: true,
    weapons: ["armas de tamaño adecuado"],
    armor: ["cualquier armadura (tamaño pequeño)"],
    features: [
      "Raza-como-clase; afinidad con ilusiones / ingeniería (según manual).",
      "Infravisión; trato con animales de madriguera.",
      "Nivel máximo 10.",
    ],
  }),
  def({
    id: "semielfo",
    name: "Semielfo",
    hitDie: 6,
    primaries: ["dex", "cha"],
    minAttrs: { dex: 10, int: 10, cha: 10 },
    maxLevel: 15,
    raceAsClass: true,
    weapons: ["amplia variedad"],
    armor: ["cualquier armadura"],
    features: [
      "Raza-como-clase versátil (combate y opciones híbridas).",
      "Infravisión parcial; detectar puertas secretas (según manual).",
      "Nivel máximo 15.",
    ],
  }),
  def({
    id: "semiorco",
    name: "Semiorco",
    hitDie: 8,
    primaries: ["str", "con"],
    minAttrs: { str: 12, con: 12 },
    maxLevel: 12,
    raceAsClass: true,
    weapons: ["cualquier arma"],
    armor: ["cualquier armadura"],
    features: [
      "Raza-como-clase de combate duro (d8).",
      "Infravisión; resistencia física (según manual).",
      "Nivel máximo 12.",
    ],
  }),
  def({
    id: "druida",
    name: "Druida",
    hitDie: 6,
    primaries: ["wis", "cha"],
    minAttrs: { wis: 12, cha: 15 },
    maxLevel: 14,
    spellLists: ["druida"],
    weapons: ["armas «naturales» (hoz, bastón, cimitarra…)"],
    armor: ["cuero; sin metal"],
    features: [
      "Conjuros druidicos; vínculo con la naturaleza.",
      "Forma animal / identificar plantas a niveles altos (según manual).",
      "Armadura no metálica. Nivel máximo 14.",
    ],
  }),
];

export const aventurasClasses: ClassDef[] = aventurasClassDefs.map((c) =>
  attachProgression(c, AVENTURAS_PROGRESSION[c.id]),
);

export const aventurasSpecies: SpeciesDef[] = [
  {
    id: "humano",
    name: "Humano",
    size: "mediano",
    movement: 12,
    notes: "En AME la raza suele ir ligada a la clase (humano = clases no raciales).",
    traits: ["Sin modificadores raciales; elige una clase no racial (guerrero, mago, clérigo…)."],
  },
  {
    id: "incluido-clase",
    name: "Según clase (raza-como-clase)",
    notes: "Elfo, enano, halfling y otras razas-clase eligen la «clase» racial; sus rasgos van en la ficha de clase.",
    traits: ["Los rasgos raciales se listan en la clase seleccionada (raza-como-clase)."],
  },
];
