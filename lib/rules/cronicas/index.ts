import type { SystemBundle } from "../types";
import { cronicasAlignments, cronicasClasses, cronicasSpecies } from "./classes";
import weapons from "./catalogs/weapons.json";
import armor from "./catalogs/armor.json";
import gear from "./catalogs/gear.json";
import magicItems from "./catalogs/magic-items.json";
import spells from "./catalogs/spells.json";

export * from "./classes";

export const cronicasBundle: SystemBundle = {
  id: "cronicas",
  label: "Crónicas de la Marca del Este",
  shortLabel: "Crónicas",
  classes: cronicasClasses,
  species: cronicasSpecies,
  features: [],
  alignments: cronicasAlignments,
  catalogs: {
    weapons: weapons as SystemBundle["catalogs"]["weapons"],
    armor: armor as SystemBundle["catalogs"]["armor"],
    gear: gear as SystemBundle["catalogs"]["gear"],
    magicItems: magicItems as SystemBundle["catalogs"]["magicItems"],
    spells: spells as SystemBundle["catalogs"]["spells"],
  },
};
