/**
 * Asserts del mapper Foundry. Ejecutar: npx --yes tsx lib/rules/foundry/selfcheck.ts
 */
import { classifyPackFolder } from "./packs";
import { foundryImgToZipPath, mapFoundryDoc } from "./map";
import { matchKey, preferImportedRows, spellMatchKey } from "./names";
import {
  FIXTURE_ABRIR,
  FIXTURE_ALABARDA,
  FIXTURE_CUERO,
  FIXTURE_ELFO,
  FIXTURE_GUERRERO,
} from "./fixtures";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

const alabarda = mapFoundryDoc(FIXTURE_ALABARDA, "aventuras", "weapon");
assert(alabarda?.item?.id === "NmMRjgpWkL0LqqvB", "Alabarda conserva _id Foundry");
assert(alabarda?.item?.damage === "1d8", "Alabarda daño 1d8");
assert(alabarda?.item?.kind === "weapon", "Alabarda es arma");
assert(foundryImgToZipPath(FIXTURE_ALABARDA.img) === "icons/gi/weapon/halberd.svg", "Ruta de icono Alabarda");

const cuero = mapFoundryDoc(FIXTURE_CUERO, "aventuras", "armor");
assert(cuero?.item?.acAme === 7 && cuero.item.acAmeAlt === 12, "Cuero CA 7 [12]");
assert(cuero?.item?.acBonus === 2, "Cuero acBonus 2");
assert(cuero?.item?.requirements?.forbiddenClassIds?.includes("Mago"), "Cuero prohibido a Mago");
assert(cuero?.item?.maxDex === 99, "Cuero maxDex");

const abrir = mapFoundryDoc(FIXTURE_ABRIR, "cronicas", "spell");
assert(abrir?.spell?.level === 0, "Abrir nivel 0");
assert(abrir?.spell?.lists.includes("mago"), "Abrir lista mago");
assert(abrir?.spell?.range === "8 metros", "Abrir alcance");

const guerrero = mapFoundryDoc(FIXTURE_GUERRERO, "aventuras", "class");
assert(guerrero?.cls?.hitDie === 8, "Guerrero DG 8");
assert(guerrero?.cls?.progression?.[0]?.thac0 === 19, "Guerrero THAC0 nv1");
assert(guerrero?.cls?.progression?.[1]?.ba === 1, "Guerrero BA nv2");
assert(guerrero?.cls?.primaries?.[0] === "str", "Guerrero primaria FUE");

const elfo = mapFoundryDoc(FIXTURE_ELFO, "cronicas", "species");
assert(elfo?.species?.movement === 10, "Elfo movimiento 10");
assert(elfo?.species?.modifiers?.dex === 1 && elfo.species.modifiers.con === -1, "Elfo mods DES/CON");
assert(elfo?.species?.size === "mediano", "Elfo tamaño");

assert(classifyPackFolder("cronicas-especies")?.kind === "species", "Pack especies");
assert(classifyPackFolder("aventuras-bestiario") == null, "Bestiario fuera");
assert(classifyPackFolder("estelar-armas") == null, "Estelar fuera");
assert(matchKey("Maga") === "mago", "Alias Maga/Mago");
assert(spellMatchKey("Detectar Magia (Mago, Elfo)") === spellMatchKey("Detectar magia"), "Conjuro sin sufijo de clase");
assert(
  preferImportedRows(
    [
      { id: "ame-spell-detectar", name: "Detectar magia" },
      { id: "JzC6qmvY4Z01Yh52", name: "Detectar Magia (Mago, Elfo)" },
    ],
    spellMatchKey,
  ).length === 1,
  "Picker oculta conjuro legado si hay Foundry",
);
assert(
  preferImportedRows([{ id: "ame-house-rule", name: "Regla de casa" }]).length === 1,
  "Picker conserva fila admin sin pareja",
);

console.log("foundry mapper selfcheck ok");
