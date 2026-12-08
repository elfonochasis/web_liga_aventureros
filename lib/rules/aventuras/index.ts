import type { SystemBundle } from "../types";
import { aventurasAlignments, aventurasClasses, aventurasSpecies } from "./classes";
import weapons from "./catalogs/weapons.json";
import armor from "./catalogs/armor.json";
import gear from "./catalogs/gear.json";
import magicItems from "./catalogs/magic-items.json";
import spells from "./catalogs/spells.json";

export * from "./classes";

export const aventurasBundle: SystemBundle = {
  id: "aventuras",
  label: "Aventuras en la Marca del Este",
  shortLabel: "Aventuras (Caja Roja)",
  classes: aventurasClasses,
  species: aventurasSpecies,
  features: [],
  alignments: aventurasAlignments,
  catalogs: {
    weapons: weapons as SystemBundle["catalogs"]["weapons"],
    armor: armor as SystemBundle["catalogs"]["armor"],
    gear: gear as SystemBundle["catalogs"]["gear"],
    magicItems: magicItems as SystemBundle["catalogs"]["magicItems"],
    spells: spells as SystemBundle["catalogs"]["spells"],
  },
};
