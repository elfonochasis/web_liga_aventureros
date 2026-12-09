/**
 * Overlay de texto sobre la hoja oficial de Aventuras (PDF raster sin AcroForm).
 * Coordenadas en lib/export/aventuras-field-map.ts (calibradas sobre la plantilla).
 */
import { readFile } from "fs/promises";
import path from "path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { attrModFor, findSpell, getClasses, resolveGameSystem } from "@/lib/rules";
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

  const drawAt = (field: FieldPt, text: string, f: PDFFont = font) => {
    if (!text) return;
    const t = String(text).slice(0, field.maxLen ?? 80);
    pageOf(field.page).drawText(t, { x: field.x, y: field.y, size: field.size, font: f, color: ink });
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
    class_features?: string[];
    species_traits?: string[];
    species_languages?: string[];
    movement?: string | number;
    iniciativa?: string | number;
    initiative?: string | number;
  };

  drawAt(F.nombre, hero.name, bold);
  drawAt(F.clase, hero.class ?? "", bold);
  drawAt(F.nivel, String(hero.level));
  drawAt(F.px, String(hero.xp));
  drawAt(F.alineamiento, hero.alignment ?? "");

  const mov = sheet.movement != null ? String(sheet.movement) : "";
  drawAt(F.movimiento, mov);
  const ini = sheet.iniciativa ?? sheet.initiative;
  drawAt(F.iniciativa, ini != null ? String(ini) : "");

  if (hero.ac != null) drawAt(F.ca, String(hero.ac), bold);
  drawAt(F.pgActual, String(hero.hp), bold);
  drawAt(F.pgMax, String(hero.hp_max), bold);

  const cls = hero.class
    ? getClasses(system).find((c) => c.id === hero.class || c.name === hero.class)
    : undefined;
  if (cls?.hitDie) drawAt(F.dadoGolpe, `d${cls.hitDie}`);

  const scores = [hero.attr_str, hero.attr_dex, hero.attr_con, hero.attr_int, hero.attr_wis, hero.attr_cha];
  scores.forEach((score, i) => {
    drawAt(F.attrs[i], String(score), bold);
    const m = attrModFor(system, score);
    drawAt(F.mods[i], m >= 0 ? `+${m}` : String(m));
  });

  const weapons = inventory.filter((it) => it.kind === "weapon").slice(0, 4);
  weapons.forEach((w, i) => {
    drawAt(F.armaName[i], w.name);
    drawAt(F.armaAtaque[i], "");
    drawAt(F.armaDano[i], (w.notes ?? "").slice(0, 12));
  });

  const langs = [
    ...(sheet.species_languages ?? []),
    typeof sheet === "object" && Array.isArray((sheet as { languages?: string[] }).languages)
      ? ((sheet as { languages?: string[] }).languages ?? [])
      : [],
  ]
    .flat()
    .filter(Boolean);
  if (langs.length) drawAt(F.idiomas, langs.join(", "));

  if (ownerName) drawAt(F.jugador, ownerName);

  const skills = [...(sheet.class_features ?? []), ...(sheet.species_traits ?? [])].join("; ");
  const spellNames = spells
    .slice(0, 24)
    .map((s) => findSpell(system, s.catalog_id)?.name ?? s.catalog_id)
    .join(", ");
  const habText = [skills, spellNames ? `Conjuros: ${spellNames}` : "", hero.appearance?.replace(/<[^>]+>/g, ""), hero.backstory?.replace(/<[^>]+>/g, "")]
    .filter(Boolean)
    .join("\n\n");
  drawBlock(page2, habText, F.habilidades.x, F.habilidades.y, F.habilidades.size, F.habilidades.maxWidth, F.habilidades.lineH, 28);

  const gear = inventory
    .slice(0, 30)
    .map((it) => `${it.name}${it.qty > 1 ? ` ×${it.qty}` : ""}`)
    .join(", ");
  const oro = `Oro: ${Math.floor(Number(hero.gold) || 0)}`;
  drawBlock(page2, [oro, gear].filter(Boolean).join("\n"), F.equipo.x, F.equipo.y, F.equipo.size, F.equipo.maxWidth, F.equipo.lineH, 24);

  return doc.save();
}
