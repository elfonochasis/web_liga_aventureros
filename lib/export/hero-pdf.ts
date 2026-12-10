/**
 * Export PDF de héroe: plantillas oficiales por sistema (fallback layout Liga).
 */
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { resolveHeroAbilities } from "@/lib/heroes/abilities";
import { attrModFor, findSpell, resolveGameSystem } from "@/lib/rules";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import { buildCronicasOfficialPdf } from "./official-cronicas-pdf";
import { buildAventurasOfficialPdf } from "./official-aventuras-pdf";

export type HeroPdfInput = {
  hero: Hero;
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
  ownerName?: string | null;
};

/** Elige plantilla oficial según game_system; si falla, layout propio. */
export async function buildHeroPdf(input: HeroPdfInput): Promise<Uint8Array> {
  const system = resolveGameSystem(input.hero.game_system);
  try {
    if (system === "cronicas") return await buildCronicasOfficialPdf(input);
    return await buildAventurasOfficialPdf(input);
  } catch (e) {
    console.warn("official pdf fallback", e);
    return buildHeroPdfLegacy(input);
  }
}

function line(text: string, max = 90): string[] {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max) {
      if (cur) out.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out.length ? out : [""];
}

/** Layout programático de respaldo (una página A4). */
async function buildHeroPdfLegacy(input: HeroPdfInput): Promise<Uint8Array> {
  const { hero, inventory, spells, ownerName } = input;
  const system = resolveGameSystem(hero.game_system);
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const ink = rgb(0.12, 0.1, 0.08);
  const gold = rgb(0.45, 0.32, 0.12);
  let y = 800;

  const draw = (t: string, size = 11, f = font, color = ink) => {
    page.drawText(t.slice(0, 110), { x: 48, y, size, font: f, color });
    y -= size + 4;
  };

  draw("LA LIGA DE AVENTUREROS", 9, bold, gold);
  draw(hero.name, 22, bold);
  draw(
    [[hero.ancestry, hero.class].filter(Boolean).join(" "), `Nivel ${hero.level}`, system === "cronicas" ? "Crónicas" : "Aventuras"]
      .filter(Boolean)
      .join(" · "),
    11,
  );
  if (ownerName) draw(`Jugador: ${ownerName}`, 10);
  y -= 6;

  draw("Características", 13, bold, gold);
  const attrs = [
    ["FUE", hero.attr_str],
    ["DES", hero.attr_dex],
    ["CON", hero.attr_con],
    ["INT", hero.attr_int],
    ["SAB", hero.attr_wis],
    ["CAR", hero.attr_cha],
  ] as const;
  draw(
    attrs
      .map(([l, v]) => {
        const m = attrModFor(system, v);
        return `${l} ${v} (${m >= 0 ? "+" : ""}${m})`;
      })
      .join("   "),
    10,
  );
  draw(`PG ${hero.hp}/${hero.hp_max}   CA ${hero.ac ?? "—"}   PX ${hero.xp}   Oro ${hero.gold} mo`, 10);
  if (hero.alignment) draw(`Alineamiento: ${hero.alignment}`, 10);
  y -= 4;

  const abilities = resolveHeroAbilities(hero);
  if (abilities.classFeatures.length) {
    draw("Rasgos de clase", 13, bold, gold);
    for (const f of abilities.classFeatures.slice(0, 12)) {
      for (const ln of line(`• ${f}`, 95)) draw(ln, 9);
    }
    y -= 2;
  }
  if (abilities.speciesAll.length) {
    draw("Rasgos de especie", 13, bold, gold);
    for (const f of abilities.speciesAll.slice(0, 8)) {
      for (const ln of line(`• ${f}`, 95)) draw(ln, 9);
    }
    y -= 2;
  }

  if (inventory.length) {
    draw("Equipo", 13, bold, gold);
    for (const it of inventory.slice(0, 24)) {
      draw(`• ${it.qty}× ${it.name}${it.equipped ? " (equipado)" : ""}`, 9);
      if (y < 80) break;
    }
    y -= 2;
  }

  if (spells.length) {
    draw("Conjuros", 13, bold, gold);
    for (const s of spells.slice(0, 20)) {
      const def = findSpell(system, s.catalog_id);
      draw(`• ${def?.name ?? s.catalog_id}${s.prepared ? " ★" : ""}`, 9);
      if (y < 60) break;
    }
  }

  if (hero.backstory && y > 100) {
    y -= 4;
    draw("Historia", 13, bold, gold);
    for (const ln of line(hero.backstory.replace(/<[^>]+>/g, ""), 95).slice(0, 8)) draw(ln, 9);
  }

  page.drawText("Liga de Aventureros — ficha exportada", {
    x: 48,
    y: 36,
    size: 8,
    font,
    color: gold,
  });

  return doc.save();
}
