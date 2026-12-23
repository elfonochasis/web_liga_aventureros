/**
 * Fixtures mínimos del mapper (Alabarda, cuero, Abrir, Guerrero, Elfo).
 * Recortes reales del repo foundryvtt_marcadeleste.
 */
import type { FoundryDoc } from "./map";

export const FIXTURE_ALABARDA: FoundryDoc = {
  _id: "NmMRjgpWkL0LqqvB",
  name: "Alabarda",
  type: "weapon",
  img: "systems/marca-del-este/icons/gi/weapon/halberd.svg",
  system: {
    ruleset: "aventuras",
    description: " Cuerpo a cuerpo ",
    weight: 5,
    ve: 0,
    cost: 8,
    damage: "1d8",
    ranged: false,
    thrown: false,
    range: "",
    properties: "Cuerpo a cuerpo",
  },
};

export const FIXTURE_CUERO: FoundryDoc = {
  _id: "wJt5IoQYt6JXi0c9",
  name: "Armadura de cuero",
  type: "armor",
  img: "systems/marca-del-este/icons/gi/armor/leather-armor.svg",
  system: {
    ruleset: "aventuras",
    description: " CA 7 [12]. ",
    weight: 8,
    ve: 0,
    cost: 20,
    acBonus: 2,
    maxDex: 99,
    checkPenalty: 0,
    forbidden: "Mago",
    onlyFor: "",
    slot: "body",
  },
};

export const FIXTURE_ABRIR: FoundryDoc = {
  _id: "PSz3IR0HSYt2pNvm",
  name: "Abrir / Cerrar",
  type: "spell",
  img: "systems/marca-del-este/icons/gi/arcane/padlock-open.svg",
  system: {
    ruleset: "cronicas",
    description: " El conjurador podrá abrir una puerta o recipiente cerrado normalmente. ",
    level: 0,
    school: "",
    castingTime: "1 asalto",
    range: "8 metros",
    duration: "-",
    save: "No",
    type: "arcane",
    classes: "Mago",
  },
};

export const FIXTURE_GUERRERO: FoundryDoc = {
  _id: "pjbwl8lsYL0Eyl9k",
  name: "Guerrero",
  type: "class",
  img: "systems/marca-del-este/icons/gi/class/crossed-swords.svg",
  system: {
    ruleset: "aventuras",
    description: "Combatiente por excelencia.",
    hitDie: 8,
    primaryAbility: "fue",
    requirements: { fue: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
    casting: "",
    armorText: "Cualquier arma y armadura.",
    weaponText: "Cualquiera",
    maxLevel: 20,
    progression: [
      { level: 1, xp: 0, ba: 0, thac0: 19, saves: [12, 13, 14, 15, 16], slots: [], features: "" },
      { level: 2, xp: 2000, ba: 1, thac0: 18, saves: [12, 13, 14, 15, 16], slots: [], features: "" },
    ],
    features: [
      {
        name: "Ataques adicionales",
        description: "A nivel 5 obtiene un ataque adicional por asalto.",
        level: 5,
      },
    ],
  },
};

export const FIXTURE_ELFO: FoundryDoc = {
  _id: "HjU7aF186gpKroDc",
  name: "Elfo",
  type: "species",
  img: "systems/marca-del-este/icons/gi/species/elf-helmet.svg",
  system: {
    ruleset: "cronicas",
    description: "Velocidad: 10 m.",
    abilityMods: { fue: 0, des: 1, con: -1, int: 0, sab: 0, car: 0 },
    size: "Mediana",
    movement: 10,
    languages: "Elfo, común, enano, orco, goblin, mediano, dracónico",
    features: [
      {
        name: "Visión en la penumbra",
        description: "Ven en la noche iluminada solo por la luna o las estrellas.",
        level: 1,
      },
    ],
  },
};
