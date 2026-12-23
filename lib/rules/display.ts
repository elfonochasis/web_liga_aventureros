/**
 * Meta legible para tarjetas de catálogo (ítems, conjuros, rasgos).
 */
import { inventoryKindText } from "@/lib/format";
import type { CatalogItem, Spell } from "@/lib/rules/types";

/** Fragmentos de meta tipados (para badges + negrita en la UI). */
export type ItemMetaChip = {
  key: string;
  label: string;
  /** Valor enfatizado (p. ej. daño, coste). */
  emphasize?: boolean;
  /** Estilo badge semántico. */
  badge?: "kind" | "equipped" | "muted";
};

/** Chips de meta para un ítem (castellano). */
export function itemMetaChips(item: CatalogItem, opts?: { equipped?: boolean; qty?: number }): ItemMetaChip[] {
  const chips: ItemMetaChip[] = [];
  if (item.kind) chips.push({ key: "kind", label: inventoryKindText(item.kind), badge: "kind" });
  if (opts?.qty != null && opts.qty > 0) {
    chips.push({ key: "qty", label: `×${opts.qty}`, emphasize: true });
  }
  if (opts?.equipped) chips.push({ key: "eq", label: "Equipado", badge: "equipped" });
  if (item.costGold != null) chips.push({ key: "cost", label: `${item.costGold} mo`, emphasize: true });
  else if (item.cost) chips.push({ key: "cost", label: item.cost, emphasize: true });
  if (item.damage) chips.push({ key: "dmg", label: item.damage, emphasize: true });
  if (item.rangeM != null) chips.push({ key: "rng", label: `${item.rangeM} m`, emphasize: true });
  // AME usa CA descendente; el +N de Crónicas solo si no hay CA AME.
  if (item.acAme != null) {
    chips.push({
      key: "aca",
      label: item.acAmeAlt != null ? `CA ${item.acAme} [${item.acAmeAlt}]` : `CA ${item.acAme}`,
      emphasize: true,
    });
  } else if (item.acBonus) {
    chips.push({ key: "acb", label: `CA +${item.acBonus}`, emphasize: true });
  }
  if (item.encumbrance) chips.push({ key: "enc", label: `Estorbo ${item.encumbrance}`, badge: "muted" });
  return chips;
}

/** Línea corta de meta para un ítem (coste, daño, CA…). */
export function itemMetaLine(item: CatalogItem): string {
  return itemMetaChips(item)
    .filter((c) => c.key !== "kind")
    .map((c) => c.label)
    .join(" · ");
}

/** Campos secundarios del ítem para el cuerpo expandido. */
export function itemDetailLines(item: CatalogItem): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (item.category) rows.push({ label: "Categoría", value: item.category });
  if (item.damageTwoHands) rows.push({ label: "Dos manos", value: item.damageTwoHands });
  if (item.rangeM != null) rows.push({ label: "Alcance", value: `${item.rangeM} m` });
  if (item.weightKg != null) rows.push({ label: "Peso", value: `${item.weightKg} kg` });
  if (item.maxDex != null && item.maxDex < 99) rows.push({ label: "DES máx.", value: String(item.maxDex) });
  if (item.checkPenalty) rows.push({ label: "Penalizador", value: String(item.checkPenalty) });
  if (item.requirements?.forbiddenClassIds?.length) {
    rows.push({ label: "Prohibido", value: item.requirements.forbiddenClassIds.join(", ") });
  }
  if (item.requirements?.allowedClassIds?.length) {
    rows.push({ label: "Solo para", value: item.requirements.allowedClassIds.join(", ") });
  }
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
  if (spell.range) parts.push(spell.range);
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
