/**
 * Rasteriza SVG Foundry a PNG 32 px. Los SVG compartidos no se usan en la carta:
 * la heurística de nombre distingue objetos que Foundry pinta igual.
 * Uso: node scripts/pixelize-foundry.mjs
 */
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import sharp from "sharp";

const dump = process.argv[2];
if (!dump) {
  console.error("Pasa el JSON de URLs Foundry.");
  process.exit(1);
}

const raw = readFileSync(dump, "utf8");
const match = raw.match(/\[\{[\s\S]*\}\]/);
if (!match) throw new Error("JSON de URLs no encontrado");
const rows = JSON.parse(match[0]);

const shared = [];
const unique = [];
for (const row of rows) {
  const path = String(row.url).split("/rule-assets/")[1];
  if (!path) continue;
  if (row.n > 1) shared.push(path);
  else unique.push({ path, url: row.url });
}

mkdirSync("public/rule-pixel", { recursive: true });
for (const row of unique) {
  const res = await fetch(row.url);
  if (!res.ok) throw new Error(`No se pudo bajar ${row.path}: ${res.status}`);
  const svg = Buffer.from(await res.arrayBuffer());
  const png = await sharp(svg, { density: 384 })
    .resize(32, 32, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: "nearest" })
    .png({ palette: true, colours: 32 })
    .toBuffer();
  const out = join("public/rule-pixel", row.path.replace(/\.svg$/i, ".png"));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, png);
  process.stdout.write(".");
}
process.stdout.write("\n");

const body = `/** Generado por scripts/pixelize-foundry.mjs. No editar a mano. */
export const sharedFoundrySvg = new Set(${JSON.stringify(shared, null, 2)});

export const uniqueFoundryPng = new Set(${JSON.stringify(unique.map((row) => row.path), null, 2)});

function assetPath(imageUrl: string): string | null {
  const mark = "/rule-assets/";
  const at = imageUrl.indexOf(mark);
  return at >= 0 ? imageUrl.slice(at + mark.length) : null;
}

/** PNG pixelado si el SVG es único; null si hay que usar la heurística o el SVG. */
export function foundryPixelSrc(imageUrl: string | undefined): string | null {
  if (!imageUrl) return null;
  const path = assetPath(imageUrl);
  if (!path || sharedFoundrySvg.has(path) || !uniqueFoundryPng.has(path)) return null;
  return "/rule-pixel/" + path.replace(/\\.svg$/i, ".png");
}

export function foundrySvgIsShared(imageUrl: string | undefined): boolean {
  if (!imageUrl) return false;
  const path = assetPath(imageUrl);
  return !!path && sharedFoundrySvg.has(path);
}
`;

writeFileSync("lib/rules/foundry/pixel-svgs.ts", body);
console.log(`OK: ${unique.length} SVG únicos pixelados, ${shared.length} compartidos`);
