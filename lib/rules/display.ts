/**
 * Meta legible para tarjetas de catálogo (ítems, conjuros, rasgos).
 */
import type { CatalogItem, Spell } from "@/lib/rules/types";

/** Línea corta de meta para un ítem (coste, daño, CA…). */
export function itemMetaLine(item: CatalogItem): string {
  const parts: string[] = [];
  if (item.costGold != null) parts.push(`${item.costGold} mo`);
  else if (item.cost) parts.push(item.cost);
  if (item.damage) parts.push(item.damage);
  if (item.acBonus != null) parts.push(`CA +${item.acBonus}`);
  if (item.acAme != null) parts.push(`CA ${item.acAme}`);
  if (item.encumbrance != null) parts.push(`estorbo ${item.encumbrance}`);
  if (item.kind) parts.push(item.kind);
  return parts.join(" · ");
}

/** Campos secundarios del ítem para el cuerpo expandido. */
export function itemDetailLines(item: CatalogItem): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (item.category) rows.push({ label: "Categoría", value: item.category });
  if (item.damageTwoHands) rows.push({ label: "Dos manos", value: item.damageTwoHands });
  if (item.rangeM != null) rows.push({ label: "Alcance", value: `${item.rangeM} m` });
  if (item.weightKg != null) rows.push({ label: "Peso", value: `${item.weightKg} kg` });
  if (item.capacity != null) rows.push({ label: "Capacidad", value: String(item.capacity) });
  if (item.tags?.length) rows.push({ label: "Etiquetas", value: item.tags.join(", ") });
  if (item.requirements?.minAttrs) {
    const req = Object.entries(item.requirements.minAttrs)
      .filter(([, v]) => v != null)
      .map(([k, v]) => `${k.toUpperCase()} ${v}`)
      .join(", ");
    if (req) rows.push({ label: "Requisitos", value: req });
  }
  return rows;
}

/** Meta corta de conjuro. */
export function spellMetaLine(spell: Spell): string {
  const parts = [`nv ${spell.level}`];
  if (spell.lists?.length) parts.push(spell.lists.join(", "));
  if (spell.castingTime) parts.push(spell.castingTime);
  return parts.join(" · ");
}

/** Detalle expandido de conjuro. */
export function spellDetailLines(spell: Spell): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (spell.range) rows.push({ label: "Alcance", value: spell.range });
  if (spell.duration) rows.push({ label: "Duración", value: spell.duration });
  if (spell.components) rows.push({ label: "Componentes", value: spell.components });
  if (spell.save) rows.push({ label: "Salvación", value: spell.save });
  if (spell.resistance) rows.push({ label: "RM", value: spell.resistance });
  return rows;
}

/** Recorta texto para preview sin cortar a mitad de palabra. */
export function clipText(raw: string | null | undefined, max = 280): string {
  const t = (raw ?? "").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > 40 ? cut.slice(0, sp) : cut).trim()}…`;
}
