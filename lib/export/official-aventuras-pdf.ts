/**
 * Overlay de texto sobre la hoja oficial de Aventuras (PDF raster sin AcroForm).
 */
import { readFile } from "fs/promises";
import path from "path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { resolveHeroAbilities } from "@/lib/heroes/abilities";
import {
  allItems,
  attrModFor,
  findItem,
  findSpell,
  initiativeForHero,
  resolveGameSystem,
  rollToHitAc,
  SAVE_ORDER,
  savesForClass,
  thac0ForClass,
  weaponCombatLine,
} from "@/lib/rules";
import { heroLoad } from "@/lib/heroes/load";
import { matchKey } from "@/lib/rules/foundry/names";
import type { HeroInventoryItem } from "@/lib/types";
import type { HeroPdfInput } from "./hero-pdf";
import { AVENTURAS_FIELDS, type FieldPt } from "./aventuras-field-map";

function wrapWords(text: string, maxChars: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

export async function buildAventurasOfficialPdf(input: HeroPdfInput): Promise<Uint8Array> {
  const { hero, inventory, spells, ownerName } = input;
  const system = resolveGameSystem(hero.game_system);
  const templatePath = path.join(process.cwd(), "assets", "templates", "aventuras-sheet.pdf");
  const bytes = await readFile(templatePath);
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();
  const page1 = pages[0];
  const page2 = pages[1] ?? pages[0];
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.05, 0.05, 0.05);

  const pageOf = (p: 0 | 1) => (p === 0 ? page1 : page2);

  const drawAt = (field: FieldPt, text: string, fnt: PDFFont = font) => {
    if (!text) return;
    const t = String(text).slice(0, field.maxLen ?? 80);
    let x = field.x;
    if (field.center) {
      x = field.x - fnt.widthOfTextAtSize(t, field.size) / 2;
    }
    const y = field.y + (field.baselineNudge ?? 0);
    pageOf(field.page).drawText(t, { x, y, size: field.size, font: fnt, color: ink });
  };

  const drawBlock = (
    page: PDFPage,
    text: string,
    x: number,
    startY: number,
    size: number,
    maxWidth: number,
    lineH: number,
    maxLines: number,
  ) => {
    const approxChars = Math.max(20, Math.floor(maxWidth / (size * 0.5)));
    const lines = wrapWords(text.replace(/<[^>]+>/g, ""), approxChars).slice(0, maxLines);
    lines.forEach((line, i) => {
      page.drawText(line, { x, y: startY - i * lineH, size, font, color: ink });
    });
  };

  const F = AVENTURAS_FIELDS;
  const sheet = (hero.sheet ?? {}) as {
    species_languages?: string[];
    languages?: string[];
    iniciativa?: string | number;
    initiative?: string | number;
  };

  const abilities = resolveHeroAbilities(hero);
  const cls = abilities.classDef;

  drawAt(F.nombre, hero.name, bold);
  drawAt(F.clase, hero.class ?? "", bold);
  drawAt(F.nivel, String(hero.level));
  drawAt(F.px, String(hero.xp));
  drawAt(F.alineamiento, hero.alignment ?? "");
  const catalogOf = (item: HeroInventoryItem) =>
    (item.catalog_id ? findItem(system, item.catalog_id) : undefined) ??
    allItems(system).find((c) => matchKey(c.name) === matchKey(item.name));
  const load = heroLoad(hero, inventory, catalogOf);
  drawAt(F.movimiento, String(load.movement));
  drawAt(F.iniciativa, initiativeForHero(system, hero.attr_dex, sheet.iniciativa ?? sheet.initiative));

  if (hero.ac != null) drawAt(F.ca, String(hero.ac), bold);
  drawAt(F.pgActual, String(hero.hp), bold);
  drawAt(F.pgMax, String(hero.hp_max), bold);
  if (cls?.hitDie) drawAt(F.dadoGolpe, `d${cls.hitDie}`);

  const scores = [hero.attr_str, hero.attr_dex, hero.attr_con, hero.attr_int, hero.attr_wis, hero.attr_cha];
  scores.forEach((score, i) => {
    drawAt(F.attrs[i], String(score), bold);
    const m = attrModFor(system, score);
    drawAt(F.mods[i], m >= 0 ? `+${m}` : String(m));
  });

  const saves = savesForClass(cls, hero.level);
  SAVE_ORDER.forEach((key, i) => drawAt(F.saves[i], String(saves[key]), bold));

  const weapons = inventory.filter((it) => it.kind === "weapon").slice(0, 4);
  weapons.forEach((w, i) => {
    const line = weaponCombatLine(system, hero, w);
    drawAt(F.armaName[i], line.name);
    drawAt(F.armaAtaque[i], line.attack);
    drawAt(F.armaDano[i], line.damage);
    drawAt(F.armaAlcance[i], line.range);
  });

  const thac0 = thac0ForClass(cls, hero.level);
  for (let ac = 9; ac >= 0; ac--) {
    drawAt(F.toHit[9 - ac], String(rollToHitAc(thac0, ac)), bold);
  }

  const langs = [...(sheet.species_languages ?? []), ...(sheet.languages ?? [])].filter(Boolean);
  if (langs.length) drawAt(F.idiomas, langs.join(", "));
  if (ownerName) drawAt(F.jugador, ownerName);

  const skillLines = [
    abilities.classFeatures.length ? `Clase: ${abilities.classFeatures.join("; ")}` : "",
    abilities.speciesAll.length ? `Especie: ${abilities.speciesAll.join("; ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  drawBlock(
    page2,
    skillLines || "—",
    F.habilidades.x,
    F.habilidades.y,
    F.habilidades.size,
    F.habilidades.maxWidth,
    F.habilidades.lineH,
    F.habilidades.maxLines,
  );

  const spellNames = spells
    .slice(0, 24)
    .map((s) => findSpell(system, s.catalog_id)?.name ?? s.catalog_id)
    .join(", ");
  if (spellNames) {
    drawBlock(
      page2,
      `Conjuros: ${spellNames}`,
      F.conjuros.x,
      F.conjuros.y,
      F.conjuros.size,
      F.conjuros.maxWidth,
      F.conjuros.lineH,
      F.conjuros.maxLines,
    );
  }

  const gear = inventory
    .slice(0, 30)
    .map((it) => `${it.name}${it.qty > 1 ? ` ×${it.qty}` : ""}`)
    .join(", ");
  const oro = `Oro: ${Math.floor(Number(hero.gold) || 0)}`;
  drawBlock(
    page2,
    [oro, gear].filter(Boolean).join("\n"),
    F.equipo.x,
    F.equipo.y,
    F.equipo.size,
    F.equipo.maxWidth,
    F.equipo.lineH,
    F.equipo.maxLines,
  );

  const notes = [hero.appearance, hero.backstory]
    .filter(Boolean)
    .join("\n\n")
    .replace(/<[^>]+>/g, "");
  if (notes) {
    drawBlock(page2, notes, F.notas.x, F.notas.y, F.notas.size, F.notas.maxWidth, F.notas.lineH, F.notas.maxLines);
  }

  return doc.save();
}
