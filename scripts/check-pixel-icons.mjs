/**
 * Comprueba que el set pixelado distingue iconos y que los tamaños tocados
 * son múltiplos de la rejilla. Uso: node scripts/check-pixel-icons.mjs
 */
import { readFileSync } from "node:fs";

const src = readFileSync("lib/game-icons.ts", "utf8");
const block = src.match(/export const pixelIcons16 = (\{[\s\S]*?\n\}) as const/);
if (!block) {
  console.error("No está pixelIcons16");
  process.exit(1);
}
const icons = Function(`return (${block[1]})`)();
const seen = new Map();
for (const [name, path] of Object.entries(icons)) {
  if (!path) {
    console.error(`Icono vacío: ${name}`);
    process.exit(1);
  }
  const prev = seen.get(path);
  if (prev) {
    console.error(`Paths 16 px iguales: ${prev} y ${name}`);
    process.exit(1);
  }
  seen.set(path, name);
}
if (!src.includes("pixelIcons32") || src.includes("pixelIcons24")) {
  console.error("El set debe exportar pixelIcons32 y no pixelIcons24");
  process.exit(1);
}

const files = [
  "components/Icon.tsx",
  "components/ui.tsx",
  "components/HudBar.tsx",
  "components/GameIconPicker.tsx",
  "components/LeagueTabs.tsx",
  "components/RuleCard.tsx",
];
const sizeRe = /<Icon\b[^>]*\bsize=\{([^}]+)\}/g;
for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(sizeRe)) {
    const expr = m[1].trim();
    if (/^\d+$/.test(expr) && Number(expr) % 16 !== 0) {
      console.error(`${file}: tamaño ${expr} no es múltiplo de 16`);
      process.exit(1);
    }
  }
}

console.log(`OK: ${seen.size} iconos 16 px distintos`);
