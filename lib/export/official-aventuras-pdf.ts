/**
 * Overlay de texto sobre la hoja oficial de Aventuras (PDF sin AcroForm).
 * Coordenadas en PDF points (origen inferior-izquierdo), página A4-ish del template.
 */
import { readFile } from "fs/promises";
import path from "path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { attrModFor, findSpell, resolveGameSystem } from "@/lib/rules";
import type { HeroPdfInput } from "./hero-pdf";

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

  const draw = (
    page: (typeof pages)[0],
    text: string,
    x: number,
    y: number,
    size = 9,
    f = font,
  ) => {
    if (!text) return;
    page.drawText(String(text).slice(0, 80), { x, y, size, font: f, color: ink });
  };

  // Calibración aproximada sobre plantilla comprimida 2 páginas.
  draw(page1, hero.name, 120, 760, 12, bold);
  draw(page1, hero.class ?? "", 120, 735, 10);
  draw(page1, String(hero.level), 480, 735, 10);
  draw(page1, hero.alignment ?? "", 120, 712, 9);

  const attrs: [number, number][] = [
    [hero.attr_str, 70],
    [hero.attr_dex, 130],
    [hero.attr_con, 190],
    [hero.attr_int, 250],
    [hero.attr_wis, 310],
    [hero.attr_cha, 370],
  ];
  attrs.forEach(([score, x]) => {
    draw(page1, String(score), x, 640, 11, bold);
    const m = attrModFor(system, score);
    draw(page1, m >= 0 ? `+${m}` : String(m), x, 622, 8);
  });

  draw(page1, String(hero.hp_max), 480, 640, 10);
  draw(page1, String(hero.hp), 480, 620, 10);
  draw(page1, hero.ac != null ? String(hero.ac) : "", 480, 600, 10);
  draw(page1, String(Math.floor(Number(hero.gold) || 0)), 480, 580, 9);
  draw(page1, String(hero.xp), 480, 560, 9);
  if (ownerName) draw(page1, ownerName, 120, 50, 8);

  inventory.slice(0, 12).forEach((it, i) => {
    draw(page1, `${it.name}${it.qty > 1 ? ` ×${it.qty}` : ""}`, 60, 480 - i * 14, 8);
  });

  const bio = [hero.appearance, hero.backstory]
    .filter(Boolean)
    .join("\n")
    .replace(/<[^>]+>/g, "");
  bio.split(/\s+/).reduce<{ line: string; y: number }>(
    (acc, word) => {
      const next = acc.line ? `${acc.line} ${word}` : word;
      if (next.length > 85) {
        draw(page2, acc.line, 50, acc.y, 8);
        return { line: word, y: acc.y - 12 };
      }
      return { line: next, y: acc.y };
    },
    { line: "", y: 750 },
  );

  const spellNames = spells
    .slice(0, 20)
    .map((s) => findSpell(system, s.catalog_id)?.name ?? s.catalog_id)
    .join(", ");
  draw(page2, spellNames.slice(0, 200), 50, 400, 8);

  return doc.save();
}
