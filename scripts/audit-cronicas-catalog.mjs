/**
 * Auditoría Crónicas vs catálogos JSON: conteos, descripciones cortas y túnica.
 * Uso: node scripts/audit-cronicas-catalog.mjs [--fix]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const fix = process.argv.includes("--fix");

const base = path.join(root, "lib/rules/cronicas/catalogs");
const files = {
  spells: "spells.json",
  weapons: "weapons.json",
  armor: "armor.json",
  gear: "gear.json",
  magic: "magic-items.json",
};

const data = Object.fromEntries(
  Object.entries(files).map(([k, f]) => [k, JSON.parse(fs.readFileSync(path.join(base, f), "utf8"))]),
);

console.log("Crónicas counts:", {
  spells: data.spells.length,
  weapons: data.weapons.length,
  armor: data.armor.length,
  gear: data.gear.length,
  magic: data.magic.length,
});

const thinSpells = data.spells.filter((s) => !s.description || s.description.length < 40);
console.log("Thin spells:", thinSpells.length);
for (const s of thinSpells.slice(0, 20)) console.log(" ", s.id, s.name);

const tunica = data.magic.find((m) => /hipn/i.test(m.name));
if (tunica && (!tunica.notes || tunica.notes.length < 20)) {
  console.log("GAP magic:", tunica.id);
  if (fix) {
    tunica.notes =
      "Objeto maravilloso (tabla Crónicas, 27.000 mo). El OCR no conserva la descripción completa; patrones hipnóticos que pueden fascinar a quien mira al portador (detalle según el manual).";
    fs.writeFileSync(path.join(base, files.magic), JSON.stringify(data.magic, null, 2) + "\n");
    console.log("patched", tunica.id);
  }
}

console.log(fix ? "Done with --fix" : "Dry-run; pass --fix to write patches");
