/**
 * Auditoría AME (Caja Roja) vs OCR/PDF: reporta huecos y aplica parches conocidos.
 * Uso: node scripts/audit-aventuras-catalog.mjs [--fix]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const spellsPath = path.join(root, "lib/rules/aventuras/catalogs/spells.json");
const magicPath = path.join(root, "lib/rules/aventuras/catalogs/magic-items.json");
const fix = process.argv.includes("--fix");

const spells = JSON.parse(fs.readFileSync(spellsPath, "utf8"));
const magic = JSON.parse(fs.readFileSync(magicPath, "utf8"));

const patches = {
  "ame-spell-hablar-con-los-muertos": {
    range: "Contacto",
    duration: "Especial",
    description:
      "El clérigo puede conversar con un cadáver o restos, formulando un máximo de tres preguntas que serán contestadas de manera muy simple. Debe poder comunicarse en el idioma que hablara la criatura en vida. Si la criatura era de alineamiento distinto al lanzador o en el momento de morir poseía un nivel o DG superior al del lanzador, tiene derecho a una tirada de salvación; si la supera, puede negarse a responder.",
  },
  "ame-spell-hablar-con-los-monstruos": {
    range: "10 metros",
    duration: "1 turno/nivel",
    description:
      "El lanzador puede comprender y hacerse entender por monstruos inteligentes (no animales ordinarios) en el alcance del conjuro. Las respuestas suelen ser breves; monstruos hostiles no están obligados a colaborar. El Narrador determina qué criaturas cuentan como monstruos a este efecto.",
  },
  "ame-spell-sanar": {
    range: "Contacto",
    duration: "Permanente",
    description:
      "Al tocar a una criatura, el lanzador cura todas sus heridas y elimina la mayoría de afecciones (ceguera, enfermedad, debilidad, etc., a criterio del Narrador). No recupera miembros seccionados ni resucita a los muertos. Versión reversible (Herir): la víctima debe superar una tirada de salvación contra muerte o muere; si la supera, sufre 6d8 puntos de golpe. Criaturas con más de 100 PG que fallen la tirada pierden como máximo 10d10 PG y no mueren automáticamente.",
  },
  "ame-spell-atrapar-el-alma": {
    range: "3 metros",
    duration: "Permanente",
    description:
      "La esencia vital de una criatura (incluyendo su cuerpo material) queda atrapada en una gema. La gema retiene el alma indefinidamente hasta que se rompa, liberando el alma y devolviendo el cuerpo a su estado natural. Se necesita una gema de al menos 1.000 mo por cada dado de golpe de la víctima. La criatura tiene derecho a una tirada de salvación; si la supera, la gema se resquebraja. La criatura atrapada no puede ser devuelta a la vida de ninguna manera, ni siquiera con Deseo.",
  },
};

const magicPatches = {
  "ame-magic-tunica-colores-hipnoticos": {
    notes:
      "Objeto maravilloso (tabla de tesoro AME, 27.000 mo). El OCR del PDF no conserva la descripción narrativa completa; efecto típico: patrones hipnóticos que pueden fascinar u obstaculizar a quienes miran al portador (detalle a discreción del Narrador según el manual).",
  },
};

let thin = 0;
for (const s of spells) {
  if (!s.description || s.description.length < 40 || !s.range) {
    thin++;
    console.log(`GAP spell ${s.id}: ${(s.description || "").slice(0, 60)}`);
  }
}

if (fix) {
  for (const [id, patch] of Object.entries(patches)) {
    const i = spells.findIndex((s) => s.id === id);
    if (i < 0) {
      console.warn("missing", id);
      continue;
    }
    spells[i] = { ...spells[i], ...patch };
    console.log("patched", id);
  }
  for (const [id, patch] of Object.entries(magicPatches)) {
    const i = magic.findIndex((m) => m.id === id);
    if (i < 0) continue;
    magic[i] = { ...magic[i], ...patch };
    console.log("patched", id);
  }
  fs.writeFileSync(spellsPath, JSON.stringify(spells, null, 2) + "\n");
  fs.writeFileSync(magicPath, JSON.stringify(magic, null, 2) + "\n");
}

console.log(`AME audit: ${spells.length} spells, ${thin} thin/missing fields${fix ? " (fixed)" : " (dry-run; use --fix)"}`);
