/**
 * Comprueba si un personaje puede usar un objeto (clase + requisitos del ítem).
 */
import type { AttrBlock, AttrKey, CatalogItem, ClassDef, ItemRequirements } from "./types";
import { classMatchesToken } from "./foundry/names";

export type UseBlockReason = { ok: false; reason: string } | { ok: true };

function fold(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Infieres modos de proficiencia desde textos legacy del seed. */
export function inferProficiencyModes(cls: ClassDef): ClassDef {
  const weaponText = (cls.weapons ?? []).join(" ").toLowerCase();
  const armorText = (cls.armor ?? []).join(" ").toLowerCase();
  let weaponMode = cls.weaponMode;
  let armorMode = cls.armorMode;
  if (!weaponMode) {
    if (!weaponText || weaponText.includes("cualquiera")) weaponMode = "all";
    else if (weaponText.includes("ninguna") || weaponText.includes("ninguno")) weaponMode = "none";
    else weaponMode = "list";
  }
  if (!armorMode) {
    if (!armorText || armorText.includes("cualquiera")) armorMode = "all";
    else if (armorText.includes("ninguna") || armorText.includes("ninguno")) armorMode = "none";
    else armorMode = "list";
  }
  return { ...cls, weaponMode, armorMode, xpTable: cls.xpTable };
}

function meetsMinAttrs(attrs: AttrBlock, min?: Partial<AttrBlock>): string | null {
  if (!min) return null;
  for (const [k, v] of Object.entries(min) as [AttrKey, number | undefined][]) {
    if (v != null && attrs[k] < v) return `Requiere ${k.toUpperCase()} ${v} (tienes ${attrs[k]})`;
  }
  return null;
}

function classAllowsWeapon(cls: ClassDef, item: CatalogItem): string | null {
  const mode = cls.weaponMode ?? "all";
  if (mode === "all") return null;
  if (mode === "none") return `${cls.name} no usa armas`;
  const tags = new Set((cls.weaponTags ?? []).map(fold));
  const itemTags = (item.tags ?? []).map(fold);
  const name = fold(item.name);
  if (tags.size === 0) {
    // Lista textual: coincidencia aproximada con weapons[]
    const allowed = (cls.weapons ?? []).map(fold);
    if (allowed.some((a) => a.includes("cualquiera"))) return null;
    if (allowed.some((a) => name.includes(a) || a.includes(name) || itemTags.some((t) => a.includes(t)))) return null;
    return `${cls.name} no está entrenado con «${item.name}»`;
  }
  if (itemTags.some((t) => tags.has(t))) return null;
  return `${cls.name} no permite este tipo de arma`;
}

function classAllowsArmor(cls: ClassDef, item: CatalogItem): string | null {
  const mode = cls.armorMode ?? "all";
  if (mode === "all") return null;
  if (mode === "none") return `${cls.name} no usa armadura`;
  const tags = new Set((cls.armorTags ?? []).map(fold));
  const itemTags = (item.tags ?? []).map(fold);
  const name = fold(item.name);
  const allowed = (cls.armor ?? []).map(fold);
  if (tags.size === 0) {
    if (allowed.some((a) => a.includes("cualquiera"))) return null;
    if (allowed.some((a) => a.includes("cuero")) && name.includes("cuero")) return null;
    if (allowed.some((a) => name.includes(a) || a.includes(name) || itemTags.some((t) => a.includes(t)))) return null;
    // Escudos: si la lista menciona escudo o armadura permitida genérica
    if (item.kind === "shield" && allowed.some((a) => a.includes("escudo") || a.includes("cualquiera"))) return null;
    if (item.kind === "shield" && mode === "list" && allowed.length && !allowed.some((a) => a.includes("escudo"))) {
      // muchas clases con "solo cuero" no llevan escudo metálico — permitir escudo si no dice lo contrario
      if (!allowed.some((a) => a.includes("sin escudo"))) return null;
    }
    return `${cls.name} no puede usar «${item.name}»`;
  }
  if (itemTags.some((t) => tags.has(t))) return null;
  return `${cls.name} no permite este tipo de armadura`;
}

function tokenHitsClass(cls: ClassDef, token: string): boolean {
  return token === cls.id || classMatchesToken(cls, token);
}

function checkItemRequirements(
  item: CatalogItem,
  attrs: AttrBlock,
  cls: ClassDef,
): string | null {
  const req: ItemRequirements | undefined = item.requirements;
  if (!req) return null;
  const attrFail = meetsMinAttrs(attrs, req.minAttrs);
  if (attrFail) return attrFail;
  if (req.forbiddenClassIds?.some((id) => tokenHitsClass(cls, id))) return `Prohibido para esta clase`;
  if (req.allowedClassIds?.length && !req.allowedClassIds.some((id) => tokenHitsClass(cls, id))) {
    return `Solo permitido a ciertas clases`;
  }
  return null;
}

/** ¿Puede este personaje usar el objeto? */
export function canUseItem(
  item: CatalogItem,
  cls: ClassDef | undefined,
  attrs: AttrBlock,
): UseBlockReason {
  if (!cls) return { ok: false, reason: "Elige clase primero" };
  const reqFail = checkItemRequirements(item, attrs, cls);
  if (reqFail) return { ok: false, reason: reqFail };

  if (item.kind === "weapon") {
    const w = classAllowsWeapon(cls, item);
    if (w) return { ok: false, reason: w };
  }
  if (item.kind === "armor" || item.kind === "shield") {
    const a = classAllowsArmor(cls, item);
    if (a) return { ok: false, reason: a };
  }
  return { ok: true };
}
