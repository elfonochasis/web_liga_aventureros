/**
 * Asigna objetos equipados a los huecos de la hoja clásica.
 * Un `equip_slot` guardado y legal gana; si falta, se infiere al leer.
 */
import type { CatalogItem } from "@/lib/rules";
import type { HeroInventoryItem } from "@/lib/types";

export const EQUIP_SLOTS = ["head", "body", "feet", "main", "off", "cloak", "ring1", "ring2"] as const;
export type EquipSlotId = (typeof EQUIP_SLOTS)[number];

export const EQUIP_SLOT_LABEL: Record<EquipSlotId, string> = {
  head: "Yelmo",
  body: "Armadura",
  feet: "Botas",
  main: "Mano diestra",
  off: "Mano zurda",
  cloak: "Capa",
  ring1: "Anillo",
  ring2: "Anillo",
};

export type SlottedItem = {
  item: HeroInventoryItem;
  catalog?: CatalogItem;
};

export type EquipLayout = {
  slots: Partial<Record<EquipSlotId, SlottedItem>>;
  /** Equipado que no cabe en un hueco. */
  extra: SlottedItem[];
};

export type EquipPatch = {
  id: string;
  equipped: boolean;
  equip_slot: EquipSlotId | null;
};

function fold(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function haystack(row: SlottedItem): string {
  const cat = row.catalog;
  return fold([row.item.name, cat?.name ?? "", ...(cat?.tags ?? [])].join(" "));
}

export function isEquipSlot(value: string | null | undefined): value is EquipSlotId {
  return !!value && (EQUIP_SLOTS as readonly string[]).includes(value);
}

/** Arma que ocupa las dos manos. La versátil puede ir a una mano. */
export function isTwoHanded(row: SlottedItem): boolean {
  const text = haystack(row);
  if (/versatil|versatile/.test(text)) return false;
  if (row.catalog?.damageTwoHands) return true;
  return /dos manos|two[- ]hand|a dos manos/.test(text);
}

type Fit = EquipSlotId | "ring" | "hands" | null;

function fitOf(row: SlottedItem): Fit {
  const slot = row.catalog?.slot;
  const kind = row.catalog?.kind ?? row.item.kind;
  const text = haystack(row);
  if (slot === "helmet" || /\byelmo\b|\bcasco\b|\bhelm\b/.test(text)) return "head";
  if (slot === "body" || kind === "armor") return "body";
  if (/\bbotas\b|\bboots\b/.test(text)) return "feet";
  if (/\bcapa\b|\bcloak\b|\bmanto\b/.test(text)) return "cloak";
  if (/\banillo\b|\bring\b/.test(text)) return "ring";
  if (slot === "shield" || kind === "shield") return "off";
  if (kind === "weapon") return "hands";
  return null;
}

/** Huecos donde este objeto puede colocarse. Vacío: no va en la muñeca. */
export function legalSlotsFor(row: SlottedItem): EquipSlotId[] {
  const fit = fitOf(row);
  if (fit === "hands") return ["main", "off"];
  if (fit === "ring") return ["ring1", "ring2"];
  if (fit) return [fit];
  return [];
}

export function slotRejectReason(row: SlottedItem, slot: EquipSlotId): string | null {
  if (legalSlotsFor(row).includes(slot)) return null;
  const name = row.catalog?.name ?? row.item.name;
  return `${name} no va en ${EQUIP_SLOT_LABEL[slot].toLowerCase()}.`;
}

function place(layout: EquipLayout, id: EquipSlotId, row: SlottedItem): boolean {
  if (layout.slots[id]) return false;
  layout.slots[id] = row;
  return true;
}

function occupyHands(layout: EquipLayout, row: SlottedItem, prefer: EquipSlotId | null): boolean {
  if (isTwoHanded(row)) {
    if (layout.slots.main || layout.slots.off) return false;
    layout.slots.main = row;
    layout.slots.off = row;
    return true;
  }
  if (prefer === "off" || prefer === "main") return place(layout, prefer, row);
  return place(layout, "main", row) || place(layout, "off", row);
}

/**
 * Reparte el equipo marcado como equipado.
 * Primero respeta el hueco guardado; el resto sigue el orden fijo de siempre.
 */
export function assignEquipSlots(
  inventory: HeroInventoryItem[],
  catalogOf: (item: HeroInventoryItem) => CatalogItem | undefined,
): EquipLayout {
  const layout: EquipLayout = { slots: {}, extra: [] };
  const equipped = inventory.filter((item) => item.equipped).map((item) => ({ item, catalog: catalogOf(item) }));
  const placed = new Set<string>();
  const later: SlottedItem[] = [];

  for (const row of equipped) {
    const saved = row.item.equip_slot;
    if (!isEquipSlot(saved) || !legalSlotsFor(row).includes(saved)) continue;
    const fit = fitOf(row);
    let ok = false;
    if (fit === "hands") ok = occupyHands(layout, row, saved);
    else if (fit === "ring") ok = place(layout, saved, row);
    else ok = place(layout, saved, row);
    if (ok) placed.add(row.item.id);
  }

  for (const row of equipped) {
    if (placed.has(row.item.id)) continue;
    const fit = fitOf(row);
    if (fit === "hands" || fit === "ring") {
      later.push(row);
      continue;
    }
    if (!fit || !place(layout, fit, row)) layout.extra.push(row);
    else placed.add(row.item.id);
  }

  for (const row of later) {
    const fit = fitOf(row);
    if (fit === "ring") {
      if (!place(layout, "ring1", row) && !place(layout, "ring2", row)) layout.extra.push(row);
      continue;
    }
    if (!occupyHands(layout, row, null)) layout.extra.push(row);
  }

  return layout;
}

function occupantIds(layout: EquipLayout, slots: EquipSlotId[]): string[] {
  const ids = new Set<string>();
  for (const slot of slots) {
    const row = layout.slots[slot];
    if (row) ids.add(row.item.id);
  }
  return [...ids];
}

/**
 * Decide el hueco al equipar. Si el hueco está lleno, el ocupante vuelve a la mochila.
 * `wanted` nulo elige el primer hueco libre y, si no hay, el primero legal.
 */
export function planEquipChange(
  inventory: HeroInventoryItem[],
  catalogOf: (item: HeroInventoryItem) => CatalogItem | undefined,
  itemId: string,
  equipped: boolean,
  wanted?: string | null,
): { ok: true; patches: EquipPatch[] } | { ok: false; reason: string } {
  const item = inventory.find((row) => row.id === itemId);
  if (!item) return { ok: false, reason: "Ese objeto no está en el inventario." };

  if (!equipped) {
    return { ok: true, patches: [{ id: item.id, equipped: false, equip_slot: null }] };
  }

  const row: SlottedItem = { item, catalog: catalogOf(item) };
  const legal = legalSlotsFor(row);
  if (wanted && !isEquipSlot(wanted)) return { ok: false, reason: "Ese hueco no existe." };
  if (wanted && isEquipSlot(wanted)) {
    const reason = slotRejectReason(row, wanted);
    if (reason) return { ok: false, reason };
  }

  if (!legal.length) {
    if (wanted) return { ok: false, reason: `${item.name} no se puede colocar en un hueco.` };
    return { ok: true, patches: [{ id: item.id, equipped: true, equip_slot: null }] };
  }

  const others = inventory.filter((entry) => entry.id !== item.id);
  const layout = assignEquipSlots(others, catalogOf);
  const two = fitOf(row) === "hands" && isTwoHanded(row);

  let target: EquipSlotId;
  if (wanted && isEquipSlot(wanted)) target = wanted;
  else {
    const free = legal.find((slot) => (two ? !layout.slots.main && !layout.slots.off : !layout.slots[slot]));
    target = free ?? legal[0];
  }

  const needed: EquipSlotId[] = two ? ["main", "off"] : [target];
  const bumped = occupantIds(layout, needed).filter((id) => id !== item.id);
  const patches: EquipPatch[] = bumped.map((id) => ({ id, equipped: false, equip_slot: null }));
  patches.push({ id: item.id, equipped: true, equip_slot: two ? "main" : target });
  return { ok: true, patches };
}
