/**
 * Rellena la hoja oficial AcroForm de Crónicas de la Marca.
 */
import { readFile } from "fs/promises";
import path from "path";
import { PDFDocument, PDFName, PDFNumber } from "pdf-lib";
import {
  allItems,
  attrModFor,
  classAttackBonus,
  cronicasCoinEncumbrance,
  findHeroClass,
  findItem,
  findSpell,
  initiativeForHero,
  resolveGameSystem,
  weaponCombatLine,
  xpToNextLevel,
} from "@/lib/rules";
import { resolveHeroAbilities } from "@/lib/heroes/abilities";
import { heroLoad, shownArmorClass } from "@/lib/heroes/load";
import { matchKey } from "@/lib/rules/foundry/names";
import type { HeroInventoryItem } from "@/lib/types";
import type { HeroPdfInput } from "./hero-pdf";

const RICH_TEXT = 1 << 25;

/** pdf-lib no lee campos RichText al aplanar o guardar; se pasan a texto plano. */
function unlockRichText(form: ReturnType<PDFDocument["getForm"]>) {
  for (const field of form.getFields()) {
    const dict = field.acroField.dict;
    const ff = dict.lookup(PDFName.of("Ff"));
    const flags = ff instanceof PDFNumber ? ff.asNumber() : 0;
    if (flags & RICH_TEXT) {
      dict.set(PDFName.of("Ff"), PDFNumber.of(flags & ~RICH_TEXT));
      dict.delete(PDFName.of("RV"));
    }
  }
}

function setText(form: ReturnType<PDFDocument["getForm"]>, name: string, value: string | number | null | undefined) {
  try {
    const field = form.getTextField(name);
    // La plantilla usa fuentes WinAnsi: el menos tipográfico y otros glifos raros tumban el guardado.
    const text = value == null ? "" : String(value).replace(/\u2212/g, "-").replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/g, "");
    field.setText(text);
  } catch {
    /* campo ausente */
  }
}

export async function buildCronicasOfficialPdf(input: HeroPdfInput): Promise<Uint8Array> {
  const { hero, inventory, spells, ownerName } = input;
  const system = resolveGameSystem(hero.game_system);
  const templatePath = path.join(process.cwd(), "assets", "templates", "cronicas-sheet.pdf");
  const bytes = await readFile(templatePath);
  const doc = await PDFDocument.load(bytes);
  const form = doc.getForm();
  unlockRichText(form);

  const mod = (score: number) => {
    const m = attrModFor(system, score);
    return m >= 0 ? `+${m}` : String(m);
  };

  const abilities = resolveHeroAbilities(hero);
  const cls = abilities.classDef ?? findHeroClass(system, hero.class);
  const sheet = (hero.sheet ?? {}) as {
    iniciativa?: string | number;
    initiative?: string | number;
  };

  setText(form, "NOMBRE", hero.name);
  setText(form, "ESPECIE", hero.ancestry);
  setText(form, "CLASE", hero.class);
  setText(form, "NIVEL", hero.level);
  setText(form, "ALINEAMIENTO", hero.alignment);
  setText(form, "DEIDAD", hero.deity);
  setText(form, "PX", hero.xp);
  const nextXp = cls ? xpToNextLevel(cls, hero.level) : null;
  setText(form, "SIGUIENTE NIVEL", nextXp ?? "");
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
  setText(form, "PGTOTALES", hero.hp_max);
  setText(form, "PGACTUALES", hero.hp);
  setText(form, "DG", cls?.hitDie ? `d${cls.hitDie}` : "");
  const catalogOf = (item: HeroInventoryItem) =>
    (item.catalog_id ? findItem(system, item.catalog_id) : undefined) ??
    allItems(system).find((c) => matchKey(c.name) === matchKey(item.name));
  const load = heroLoad(hero, inventory, catalogOf);
  setText(form, "ca", shownArmorClass(hero, inventory, catalogOf));
  setText(form, "movimiento", load.system === "cronicas" ? load.movement : "");
  setText(form, "iniciativa", initiativeForHero(system, hero.attr_dex, sheet.iniciativa ?? sheet.initiative));
  const bab = classAttackBonus(cls, hero.level);
  setText(form, "bono de ataque", bab >= 0 ? `+${bab}` : String(bab));
  setText(form, "ORO", Math.floor(Number(hero.gold) || 0));
  setText(
    form,
    "descripcion",
    [hero.appearance, hero.backstory].filter(Boolean).join("\n\n").replace(/<[^>]+>/g, "").slice(0, 1500),
  );

  const weapons = inventory.filter((i) => i.kind === "weapon").slice(0, 4);
  weapons.forEach((w, i) => {
    const n = i + 1;
    const line = weaponCombatLine(system, hero, w);
    setText(form, `ARMA ${n}`, line.name);
    setText(form, `DAÑO ${n}`, line.damage);
    setText(form, `BA ${n}`, line.attack);
    setText(form, `NOTAS ${n}`, [line.range !== "CaC" ? `Alcance ${line.range}` : null, w.notes].filter(Boolean).join(" · "));
  });

  const gear = inventory.slice(0, 7);
  gear.forEach((it, i) => {
    setText(form, `INVENTARIO ${i + 1}`, `${it.name}${it.qty > 1 ? ` ×${it.qty}` : ""}`);
    setText(form, `VE${i + 1}`, (catalogOf(it)?.encumbrance ?? 0) * it.qty);
  });
  if (load.system === "cronicas") {
    // La casilla dice «FUE:» dentro de VE; el 0 de la plantilla es VE de Fuerza, no la puntuación.
    setText(form, "FUEVE", 0);
    setText(form, "LIMCARGA", load.lc);
    setText(form, "VE", load.ve);
    setText(form, "ExtrasVE", cronicasCoinEncumbrance(Number(hero.gold) || 0));
  }

  const spellLines = spells
    .slice(0, 24)
    .map((s) => findSpell(system, s.catalog_id)?.name ?? s.catalog_id)
    .join(", ");
  setText(form, "hechizos y notas", spellLines.slice(0, 800));
  if (spellLines.length > 800) setText(form, "hechizos y notas 2", spellLines.slice(800, 1600));

  const skills = [
    abilities.classFeatures.length ? `Clase: ${abilities.classFeatures.join("; ")}` : "",
    abilities.speciesAll.length ? `Especie: ${abilities.speciesAll.join("; ")}` : "",
    ownerName ? `Jugador: ${ownerName}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  setText(form, "habilidades", skills.slice(0, 800));
  if (skills.length > 800) setText(form, "habilidades 2", skills.slice(800, 1600));

  try {
    form.flatten();
  } catch {
    /* algunos viewers fallan al aplanar */
  }
  return doc.save();
}
