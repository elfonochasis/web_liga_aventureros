/**
 * Aventuras en la Marca del Este (Caja Roja + clases avanzadas): clases, alineamientos
 * y dinero inicial. Requisitos, dado de golpe y nivel máximo transcritos del libro;
 * los campos marcados como «supuesto» no se pudieron leer del OCR.
 */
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

export const aventurasClasses: ClassDef[] = [
  // --- Básicas ---
  def({ id: "clerigo", name: "Clérigo", hitDie: 6, primaries: ["wis"], minAttrs: { wis: 10 }, spellLists: ["clerigo"] }),
  def({
    id: "elfo", name: "Elfo", hitDie: 6, primaries: ["dex", "int"], minAttrs: { int: 12, dex: 13 },
    maxLevel: 10, spellLists: ["mago"], raceAsClass: true,
  }),
  def({
    id: "enano", name: "Enano", hitDie: 8, primaries: ["str"], minAttrs: { con: 9 },
    maxLevel: 12, raceAsClass: true,
  }),
  def({ id: "explorador", name: "Explorador", hitDie: 8, primaries: ["str", "wis"], minAttrs: { str: 12, dex: 9, wis: 12 } }),
  def({ id: "guerrero", name: "Guerrero", hitDie: 8, primaries: ["str"] }),
  def({
    id: "halfling", name: "Halfling", hitDie: 6, primaries: ["str", "dex"], minAttrs: { dex: 9, con: 9 },
    maxLevel: 8, raceAsClass: true,
  }),
  def({ id: "ladron", name: "Ladrón", hitDie: 4, primaries: ["dex"], minAttrs: { dex: 10 } }),
  def({ id: "mago", name: "Mago", hitDie: 4, primaries: ["int"], minAttrs: { int: 12 }, spellLists: ["mago"] }),
  // --- Avanzadas ---
  def({
    id: "paladin", name: "Paladín", hitDie: 8, primaries: ["str", "cha"], minAttrs: { str: 12, wis: 12, cha: 12 },
    alignments: ["Legal"], spellLists: ["clerigo"], spellcastingStartLevel: 9,
    notes: "Lanza conjuros de clérigo desde el nivel 9 (sin pergaminos). Requisitos FUE/SAB/CAR 12 (Caja Roja).",
  }),
  def({
    id: "asesino", name: "Asesino", hitDie: 4, primaries: ["dex"], minAttrs: { str: 12, dex: 12, int: 12 },
    maxLevel: 15,
    notes: "Requisitos FUE/DES/INT 12. El manual no marca característica principal (derivado de ladrón).",
  }),
  def({ id: "barbaro", name: "Bárbaro", hitDie: 8, primaries: ["str"], minAttrs: { str: 14, con: 14 }, maxLevel: 15 }),
  def({ id: "bardo", name: "Bardo", hitDie: 6, primaries: ["cha"], minAttrs: { str: 12, int: 12, cha: 15 }, maxLevel: 20 }),
  def({
    id: "elfo-oscuro",
    name: "Elfo oscuro",
    hitDie: 6,
    primaries: ["str", "dex", "int"],
    minAttrs: { str: 10, dex: 10, int: 10, cha: 10 },
    maxLevel: 10,
    spellLists: ["mago"],
    raceAsClass: true,
    notes: "Requisitos FUE/DES/INT/CAR 10; primarias FUE, DES e INT (Caja Roja).",
  }),
  def({
    id: "gnomo", name: "Gnomo", hitDie: 6, primaries: ["con"], minAttrs: { con: 9, dex: 9 },
    maxLevel: 10, raceAsClass: true,
  }),
  def({
    id: "semielfo", name: "Semielfo", hitDie: 6, primaries: ["dex", "cha"], minAttrs: { dex: 10, int: 10, cha: 10 },
    maxLevel: 15, raceAsClass: true,
  }),
  def({
    id: "semiorco", name: "Semiorco", hitDie: 8, primaries: ["str", "con"], minAttrs: { str: 12, con: 12 },
    maxLevel: 12, raceAsClass: true,
  }),
  def({
    id: "druida", name: "Druida", hitDie: 6, primaries: ["wis", "cha"], minAttrs: { wis: 12, cha: 15 },
    maxLevel: 14, spellLists: ["druida"],
  }),
];

export const aventurasSpecies: SpeciesDef[] = [
  { id: "humano", name: "Humano" },
  { id: "incluido-clase", name: "Según clase (raza-como-clase)" },
];
