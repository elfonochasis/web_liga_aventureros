/**
 * Aventuras en la Marca del Este (Caja Roja + clases avanzadas): clases, alineamientos
 * y dinero inicial. Requisitos, dado de golpe y nivel máximo transcritos del libro;
 * los campos marcados como «supuesto» no se pudieron leer del OCR.
 * `features` usa «Título | Descripción» (`feat`) para rule_features.
 */
import { feat } from "../feature-text";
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
      feat(
        "Expulsar muertos vivientes",
        "Expulsa o controla muertos vivientes según la tabla del clérigo (Turn undead).",
      ),
      feat("Conjuros divinos", "Lanza conjuros divinos desde el nivel 1 (lista de clérigo)."),
      feat(
        "Armamento sagrado",
        "Armas contundentes; cualquier armadura y escudo permitidos.",
      ),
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
      feat("Raza-como-clase", "Combina combate y conjuros de mago en una sola progresión."),
      feat("Infravisión y secretos", "Infravisión; detectar puertas secretas."),
      feat(
        "Inmunidad a necrófagos",
        "Inmunidad a la parálisis de necrófagos según el manual.",
      ),
      feat("Tope de nivel", "Nivel máximo 10."),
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
      feat("Raza-como-clase", "Clase de combate racial con dado de golpe d8."),
      feat(
        "Piedra y trampas",
        "Infravisión; detectar trampas / desniveles en entornos de piedra.",
      ),
      feat(
        "Contra gigantes",
        "Bonificadores frente a gigantes y criaturas grandes según el manual.",
      ),
      feat("Tope de nivel", "Nivel máximo 12."),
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
      feat("Yermo", "Rastrear y sobrevivir en el yermo."),
      feat(
        "Enemigos naturales",
        "Bonificadores contra humanoides / enemigos naturales según el nivel.",
      ),
      feat("Dado de golpe", "Dado de golpe d8."),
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
      feat(
        "Progresión de combate",
        "Mejor progresión de combate de las clases básicas.",
      ),
      feat("Arsenal completo", "Cualquier arma y armadura."),
      feat("Dado de golpe", "Dado de golpe d8."),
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
      feat("Raza-como-clase", "Combate ágil racial con dado de golpe d6."),
      feat(
        "Sigilo y proyectiles",
        "Esconderse a la intemperie; bonificadores a proyectiles.",
      ),
      feat(
        "CA frente a grandes",
        "CA mejorada frente a criaturas grandes según el manual.",
      ),
      feat("Tope de nivel", "Nivel máximo 8."),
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
      feat(
        "Habilidades de ladrón",
        "Abrir cerraduras, trampas, sigilo, trepar, oír… según la tabla de clase.",
      ),
      feat(
        "Ataque furtivo",
        "Ataque furtivo / backstab según las reglas del manual.",
      ),
      feat("Armadura ligera", "Dado de golpe d4; armadura ligera habitual."),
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
      feat("Conjuros arcanos", "Lanza conjuros arcanos; mantiene un libro de conjuros."),
      feat("Sin armadura", "Sin armadura; armas restringidas (daga, bastón, dardo…)."),
      feat("Dado de golpe", "Dado de golpe d4."),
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
      feat("Alineamiento Legal", "Solo alineamiento Legal."),
      feat(
        "Poderes sagrados",
        "Detectar el mal; imposición de manos / curación según el manual.",
      ),
      feat(
        "Conjuros (nv. 9+)",
        "Lanza conjuros de clérigo desde el nivel 9 (sin pergaminos).",
      ),
      feat("Requisitos", "Requiere FUE, SAB y CAR 12."),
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
      feat(
        "Sigilo y asesinato",
        "Habilidades de sigilo y asesinato (derivado de ladrón).",
      ),
      feat("Venenos y disfraz", "Uso de venenos y disfraz según el manual."),
      feat("Requisitos y tope", "Requiere FUE/DES/INT 12. Nivel máximo 15."),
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
      feat("Furia salvaje", "Furia / resistencia salvaje según el manual."),
      feat("Requisitos", "Requiere FUE y CON 14."),
      feat("Tope de nivel", "Nivel máximo 15."),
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
      feat("Música y lore", "Música / inspiración y conocimientos de lore."),
      feat(
        "Artes mixtas",
        "Habilidades mixtas de combate y magia según el manual.",
      ),
      feat("Requisito y tope", "Requiere CAR 15. Nivel máximo 20."),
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
      feat("Raza-como-clase", "Combate y magia en progresión racial."),
      feat(
        "Inframundo",
        "Infravisión / sentidos del Inframundo según el manual.",
      ),
      feat("Requisitos y tope", "Requiere FUE/DES/INT/CAR 10. Nivel máximo 10."),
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
      feat(
        "Raza-como-clase",
        "Afinidad con ilusiones / ingeniería según el manual.",
      ),
      feat(
        "Infravisión y madrigueras",
        "Infravisión; trato con animales de madriguera.",
      ),
      feat("Tope de nivel", "Nivel máximo 10."),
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
      feat(
        "Raza-como-clase",
        "Progresión versátil (combate y opciones híbridas).",
      ),
      feat(
        "Infravisión parcial",
        "Infravisión parcial; detectar puertas secretas según el manual.",
      ),
      feat("Tope de nivel", "Nivel máximo 15."),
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
      feat("Raza-como-clase", "Combate duro racial con dado de golpe d8."),
      feat(
        "Infravisión y aguante",
        "Infravisión; resistencia física según el manual.",
      ),
      feat("Tope de nivel", "Nivel máximo 12."),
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
      feat("Conjuros druidicos", "Conjuros druidicos; vínculo con la naturaleza."),
      feat(
        "Forma y plantas",
        "Forma animal / identificar plantas a niveles altos según el manual.",
      ),
      feat("Sin metal", "Armadura no metálica. Nivel máximo 14."),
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
    traits: [
      feat(
        "Sin modificadores raciales",
        "Elige una clase no racial (guerrero, mago, clérigo…). Sin bonos/penalizaciones de especie.",
      ),
    ],
  },
  {
    id: "incluido-clase",
    name: "Según clase (raza-como-clase)",
    notes: "Elfo, enano, halfling y otras razas-clase eligen la «clase» racial; sus rasgos van en la ficha de clase.",
    traits: [
      feat(
        "Rasgos en la clase",
        "Los rasgos raciales se listan en la clase seleccionada (raza-como-clase).",
      ),
    ],
  },
];
