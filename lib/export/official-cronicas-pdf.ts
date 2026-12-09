/**
 * Rellena la hoja oficial AcroForm de Crónicas de la Marca.
 */
import { readFile } from "fs/promises";
import path from "path";
import { PDFDocument } from "pdf-lib";
import { attrModFor, findSpell, resolveGameSystem } from "@/lib/rules";
import type { HeroPdfInput } from "./hero-pdf";

function setText(form: ReturnType<PDFDocument["getForm"]>, name: string, value: string | number | null | undefined) {
  try {
    const field = form.getTextField(name);
    field.setText(value == null ? "" : String(value).slice(0, 200));
  } catch {
    /* campo ausente */
  }
}

export async function buildCronicasOfficialPdf(input: HeroPdfInput): Promise<Uint8Array> {
  const { hero, inventory, spells } = input;
  const system = resolveGameSystem(hero.game_system);
  const templatePath = path.join(process.cwd(), "assets", "templates", "cronicas-sheet.pdf");
  const bytes = await readFile(templatePath);
  const doc = await PDFDocument.load(bytes);
  const form = doc.getForm();

  const mod = (score: number) => {
    const m = attrModFor(system, score);
    return m >= 0 ? `+${m}` : String(m);
  };

  setText(form, "NOMBRE", hero.name);
  setText(form, "ESPECIE", hero.ancestry);
  setText(form, "CLASE", hero.class);
  setText(form, "NIVEL", hero.level);
  setText(form, "ALINEAMIENTO", hero.alignment);
  setText(form, "DEIDAD", hero.deity);
  setText(form, "PX", hero.xp);
  setText(form, "fuerza", hero.attr_str);
  setText(form, "destreza", hero.attr_dex);
  setText(form, "constitucion", hero.attr_con);
  setText(form, "inteligencia", hero.attr_int);
  setText(form, "sabiduria", hero.attr_wis);
  setText(form, "carisma", hero.attr_cha);
  setText(form, "modiffue", mod(hero.attr_str));
  setText(form, "modifdes", mod(hero.attr_dex));
  setText(form, "modifcon", mod(hero.attr_con));
  setText(form, "modifint", mod(hero.attr_int));
  setText(form, "modifsab", mod(hero.attr_wis));
  setText(form, "modifcar", mod(hero.attr_cha));
  setText(form, "ca", hero.ac);
  setText(form, "PGTOTALES", hero.hp_max);
  setText(form, "PGACTUALES", hero.hp);
  setText(form, "ORO", Math.floor(Number(hero.gold) || 0));
  setText(form, "descripcion", [hero.appearance, hero.backstory].filter(Boolean).join("\n\n").replace(/<[^>]+>/g, "").slice(0, 1500));

  const weapons = inventory.filter((i) => i.kind === "weapon").slice(0, 4);
  weapons.forEach((w, i) => {
    const n = i + 1;
    setText(form, `ARMA ${n}`, w.name);
    setText(form, `NOTAS ${n}`, w.notes ?? "");
  });

  const gear = inventory.slice(0, 7);
  gear.forEach((it, i) => {
    setText(form, `INVENTARIO ${i + 1}`, `${it.name}${it.qty > 1 ? ` ×${it.qty}` : ""}`);
  });

  const spellLines = spells
    .slice(0, 24)
    .map((s) => findSpell(system, s.catalog_id)?.name ?? s.catalog_id)
    .join(", ");
  setText(form, "hechizos y notas", spellLines.slice(0, 800));

  const sheet = (hero.sheet ?? {}) as { class_features?: string[]; species_traits?: string[] };
  const skills = [...(sheet.class_features ?? []), ...(sheet.species_traits ?? [])].join("; ");
  setText(form, "habilidades", skills.slice(0, 800));

  try {
    form.flatten();
  } catch {
    /* algunos viewers fallan al aplanar */
  }
  return doc.save();
}
