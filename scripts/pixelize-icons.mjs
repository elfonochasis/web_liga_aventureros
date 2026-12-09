/**
 * Rasteriza iconos de @iconify-json/game-icons a paths 16/24 px.
 * Uso: node scripts/pixelize-icons.mjs
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const allicons = require("@iconify-json/game-icons/icons.json").icons;

/** Set curado: UI + catálogo (armas, armaduras, equipo, magia). */
const NAMES = [
  "anvil-impact",
  "arrow-flights",
  "backpack",
  "battle-axe",
  "beer-stein",
  "black-flag",
  "boomerang",
  "book-cover",
  "bookmarklet",
  "boots",
  "bow-arrow",
  "bread",
  "broadsword",
  "campfire",
  "cancel",
  "candle-light",
  "castle",
  "castle-ruins",
  "chain-mail",
  "checked-shield",
  "chest-armor",
  "compass",
  "cracked-shield",
  "crossbow",
  "crossed-sabres",
  "crossed-swords",
  "crown",
  "crowned-skull",
  "crystal-ball",
  "death-skull",
  "dice-twenty-faces-twenty",
  "dragon-head",
  "dungeon-gate",
  "emerald",
  "entry-door",
  "exit-door",
  "fire-bottle",
  "fire-ring",
  "flame",
  "flanged-mace",
  "frozen-arrow",
  "gems",
  "gladius",
  "graveyard",
  "grim-reaper",
  "halberd",
  "hammer-drop",
  "helmet",
  "holy-grail",
  "holy-symbol",
  "hood",
  "horned-helm",
  "horse-head",
  "hourglass",
  "key",
  "knight-banner",
  "lantern",
  "laurels-trophy",
  "leather-armor",
  "locked-chest",
  "mace-head",
  "magic-portal",
  "magic-swirl",
  "medal",
  "open-book",
  "open-treasure-chest",
  "party-flags",
  "pentacle",
  "plain-dagger",
  "podium",
  "pointy-sword",
  "potion-ball",
  "quill-ink",
  "ring",
  "rolling-dices",
  "rope-coil",
  "round-shield",
  "rune-stone",
  "sabers-choc",
  "scroll-quill",
  "scroll-unfurled",
  "skull-crossed-bones",
  "sling",
  "sparkles",
  "spell-book",
  "stiletto",
  "stone-tablet",
  "sword-brandish",
  "swords-emblem",
  "three-friends",
  "thor-hammer",
  "tied-scroll",
  "tombstone",
  "torch",
  "tower-flag",
  "treasure-map",
  "trident",
  "trophy",
  "two-coins",
  "upgrade",
  "visored-helm",
  "war-axe",
  "warhammer",
  "wax-seal",
  "whip",
  "wizard-staff",
  "wood-club",
];

const missing = NAMES.filter((n) => !allicons[n]);
if (missing.length) {
  console.error("Iconos no encontrados:", missing.join(", "));
  process.exit(1);
}

const THRESH = 0.42;

async function rasterize(name, body, n) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${n * 8}" height="${n * 8}">${body.replace(/currentColor/g, "#000")}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width;
  const rows = [];
  for (let y = 0; y < n; y++) {
    let row = "";
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (let yy = 0; yy < 8; yy++) {
        for (let xx = 0; xx < 8; xx++) {
          const px = (y * 8 + yy) * w + (x * 8 + xx);
          s += data[px * 4 + 3];
        }
      }
      row += s / (64 * 255) > THRESH ? "#" : ".";
    }
    rows.push(row);
  }
  return rows;
}

function toPath(rows) {
  const parts = [];
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    const re = /#+/g;
    let m;
    while ((m = re.exec(row))) {
      const len = m[0].length;
      parts.push(`M${m.index} ${y}h${len}v1h-${len}z`);
    }
  }
  return parts.join("");
}

const out16 = {};
const out24 = {};
for (const name of NAMES) {
  const body = allicons[name].body;
  const r16 = await rasterize(name, body, 16);
  const r24 = await rasterize(name, body, 24);
  out16[name] = toPath(r16);
  out24[name] = toPath(r24);
  process.stdout.write(".");
}
process.stdout.write("\n");

const header = `// Iconos de game-icons.net (https://game-icons.net), licencia CC BY 3.0.
// Autores: Lorc, Delapouite y colaboradores.
// Rasterizados a rejillas de 16x16 y 24x24 píxeles para un acabado pixel art
// (generado con scripts/pixelize-icons.mjs a partir de @iconify-json/game-icons).

`;

const ts =
  header +
  `export const pixelIcons16 = ${JSON.stringify(out16, null, 1)} as const;\n\n` +
  `export const pixelIcons24 = ${JSON.stringify(out24, null, 1)} as const;\n\n` +
  `export type GameIconName = keyof typeof pixelIcons16;\n`;

writeFileSync("lib/game-icons.ts", ts);
console.log(`OK: ${NAMES.length} iconos → lib/game-icons.ts`);
