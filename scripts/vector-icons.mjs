/**
 * Genera public/icons/game-icons.svg: sprite con los mismos iconos de game-icons.net en vector (512×512),
 * para el estilo de grabado. Uso: node scripts/vector-icons.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const all = require("@iconify-json/game-icons/icons.json").icons;
const names = [...readFileSync("lib/game-icons.ts", "utf8").split("export const pixelIcons32")[0].matchAll(/^ "([a-z0-9-]+)":/gm)].map((m) => m[1]);
const out = {};
for (const n of names) {
  const body = all[n]?.body;
  if (!body) throw new Error(`falta ${n}`);
  out[n] = [...body.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(" ")
    // 2 decimales; el espacio delante evita que «.04.5» quede como «00.5» y se coma una coordenada.
    .replace(/-?\d*\.\d+/g, (x) => " " + (Math.round(Number(x) * 100) / 100));
}
// Sprite estático: una descarga cacheada en vez de 140 KB de paths en el JS del cliente.
const symbols = Object.entries(out).map(([n, d]) => `<symbol id="${n}" viewBox="0 0 512 512"><path d="${d}"/></symbol>`).join("");
writeFileSync(
  "public/icons/game-icons.svg",
  `<svg xmlns="http://www.w3.org/2000/svg"><!-- game-icons.net, CC BY 3.0 (Lorc, Delapouite y colaboradores) -->${symbols}</svg>`,
);
console.log(names.length, "iconos");
