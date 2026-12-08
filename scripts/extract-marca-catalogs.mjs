#!/usr/bin/env node
/**
 * extract-marca-catalogs.mjs
 * ---------------------------------------------------------------------------
 * Genera los catálogos de reglas (JSON) de «La Liga de Aventureros» a partir
 * del texto OCR (markdown) de los dos manuales:
 *
 *   - Aventuras en la Marca del Este (caja roja)  -> sistema `aventuras`, prefijo `ame`
 *   - Crónicas de la Marca del Este               -> sistema `cronicas`,  prefijo `crm`
 *
 * Salida (sobrescribe): lib/rules/<sistema>/catalogs/{spells,weapons,armor,gear,magic-items}.json
 *
 * Uso:
 *   node scripts/extract-marca-catalogs.mjs                       # todo
 *   node scripts/extract-marca-catalogs.mjs --only spells         # spells | equipment | magic
 *   node scripts/extract-marca-catalogs.mjs --system cronicas     # aventuras | cronicas
 *   MARCA_SOURCES=<carpeta con los .md> node scripts/extract-marca-catalogs.mjs
 *
 * Estrategia (módulos en scripts/marca/):
 *   - common.mjs        lectura de fuentes, slugs, vocabulario para reparar cabeceras con
 *                       letras espaciadas del OCR de AME («Ala r ma»).
 *   - spells-cronicas.mjs  ancla en la línea de estadísticas «TL: … Alcance: … Duración: …».
 *   - spells-ame.mjs    ancla en cabeceras `#####` + líneas «Alcance/Duración»; fusiona
 *                       conjuros repetidos entre listas (campo `levels` por lista).
 *       spells-ame-data.mjs    correcciones de nombres / secciones por nivel.
 *       spells-ame-manual.mjs  conjuros cuyas columnas el OCR entremezcló (reconstruidos a mano).
 *   - equipment.mjs     tablas de armas, armaduras y equipo (+ descripciones como `notes`).
 *   - magic-items.mjs   tablas de valor de objetos mágicos + descripciones; tesoro no mágico.
 *
 * Los JSON resultantes son datos de solo lectura para la app; si se corrige a mano algo,
 * hay que volcarlo en estos módulos o se perderá al regenerar.
 */
import { PREFIX, buildVocab, readAmeLines, readCronicasLines, writeCatalog } from "./marca/common.mjs";
import { extractAmeSpells } from "./marca/spells-ame.mjs";
import { extractCronicasSpells } from "./marca/spells-cronicas.mjs";
import { extractAmeEquipment, extractCronicasEquipment } from "./marca/equipment.mjs";
import { extractAmeMagic, extractCronicasMagic, extractTreasure } from "./marca/magic-items.mjs";

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const only = opt("only");
const onlySystem = opt("system");
const want = (part) => !only || only === part;
const wantSystem = (id) => !onlySystem || onlySystem === id;

if (only && !["spells", "equipment", "magic"].includes(only)) {
  console.error("--only debe ser spells | equipment | magic");
  process.exit(1);
}

const gaps = [];
const counts = [];
const L = { aventuras: readAmeLines(), cronicas: readCronicasLines() };
// El vocabulario se construye con ambos libros (el de Crónicas está limpio).
buildVocab([L.aventuras, L.cronicas]);

/** Comprueba ids únicos y descripciones vacías antes de escribir. */
function validate(system, name, items, descKey) {
  const seen = new Set();
  for (const it of items) {
    if (seen.has(it.id)) gaps.push(`[${system}/${name}] id duplicado: ${it.id}`);
    seen.add(it.id);
    if (descKey && !it[descKey]?.trim()) gaps.push(`[${system}/${name}] sin ${descKey}: ${it.name}`);
  }
}

function emit(system, name, items, descKey) {
  validate(system, name, items, descKey);
  writeCatalog(system, name, items);
  counts.push(`${system}/${name}: ${items.length}`);
}

if (wantSystem("aventuras")) {
  if (want("spells")) {
    const spells = extractAmeSpells(L.aventuras);
    emit("aventuras", "spells", spells, "description");
    for (const s of spells) if (!s.range || !s.duration) gaps.push(`[aventuras/spells] sin alcance/duración: ${s.name}`);
  }
  if (want("equipment")) {
    const eq = extractAmeEquipment(L.aventuras);
    emit("aventuras", "weapons", eq.weapons);
    emit("aventuras", "armor", eq.armor);
    emit("aventuras", "gear", [...eq.gear, ...extractTreasure(L.cronicas, PREFIX.aventuras)]);
  }
  if (want("magic")) emit("aventuras", "magic-items", extractAmeMagic(L.aventuras, gaps));
}

if (wantSystem("cronicas")) {
  if (want("spells")) {
    const spells = extractCronicasSpells(L.cronicas);
    emit("cronicas", "spells", spells, "description");
    for (const s of spells) if (!s.range || !s.duration) gaps.push(`[cronicas/spells] sin alcance/duración: ${s.name}`);
  }
  if (want("equipment")) {
    const eq = extractCronicasEquipment(L.cronicas, gaps);
    emit("cronicas", "weapons", eq.weapons);
    emit("cronicas", "armor", eq.armor);
    emit("cronicas", "gear", [...eq.gear, ...extractTreasure(L.cronicas, PREFIX.cronicas)]);
  }
  if (want("magic")) emit("cronicas", "magic-items", extractCronicasMagic(L.cronicas, gaps));
}

console.log(counts.join("\n"));
if (gaps.length) console.log(`\nHuecos / avisos (${gaps.length}):\n- ${gaps.join("\n- ")}`);
