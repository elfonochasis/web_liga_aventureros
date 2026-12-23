/**
 * Mapea documentos Foundry (`type` + `system`) al catálogo `rule_*`.
 * No inventa reglas: solo copia campos jugables y sanitiza texto.
 */
import { resolveCatalogIcon } from "../icons";
import type {
  AttrBlock,
  AttrKey,
  CatalogItem,
  ClassDef,
  ClassProgressionRow,
  FeatureDef,
  GameSystemId,
  ItemKind,
  Spell,
  SpeciesDef,
} from "../types";
import { foldName, matchKey, splitClassList } from "./names";
import type { FoundryPackKind } from "./packs";

export type FoundryDoc = {
  _id?: string;
  name?: string;
  type?: string;
  img?: string;
  system?: Record<string, unknown>;
};

export type MappedRow = {
  table: "rule_items" | "rule_spells" | "rule_classes" | "rule_species" | "rule_features";
  system: GameSystemId;
  id: string;
  name: string;
  img: string | null;
  gameIcon: string;
  item?: CatalogItem;
  spell?: Spell;
  cls?: ClassDef;
  species?: SpeciesDef;
  feature?: FeatureDef;
};

const ATTR_FROM_FOUNDRY: Record<string, AttrKey> = {
  fue: "str",
  des: "dex",
  con: "con",
  int: "int",
  sab: "wis",
  car: "cha",
  str: "str",
  dex: "dex",
  wis: "wis",
  cha: "cha",
};

const RACE_AS_CLASS = new Set([
  "elfo",
  "enano",
  "halfling",
  "mediano",
  "elfo oscuro",
  "gnomo",
  "semielfo",
  "semiorco",
]);

/** Texto plano: sin HTML ni el `%` residual de algunos rasgos Foundry. */
export function plainText(raw: unknown): string {
  return String(raw ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/%+\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function num(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && Number.isFinite(Number(v))) return Number(v);
  return undefined;
}

function str(v: unknown): string | undefined {
  const t = plainText(v);
  return t || undefined;
}

/** `systems/marca-del-este/icons/gi/weapon/halberd.svg` → ruta dentro del zip. */
export function foundryImgToZipPath(img: string | null | undefined): string | null {
  if (!img) return null;
  const norm = img.replace(/\\/g, "/");
  const marker = "/icons/";
  const i = norm.indexOf(marker);
  if (i >= 0) return `icons/${norm.slice(i + marker.length)}`;
  if (norm.startsWith("icons/")) return norm;
  return null;
}

/** Último segmento del SVG (`halberd`) como respaldo game-icons. */
export function gameIconFromImg(img: string | null | undefined): string | undefined {
  if (!img) return undefined;
  const base = img.replace(/\\/g, "/").split("/").pop() ?? "";
  const name = base.replace(/\.svg$/i, "");
  return name || undefined;
}

function parseRangeM(raw: unknown): number | undefined {
  const t = String(raw ?? "");
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*m/i);
  if (m) return Number(m[1].replace(",", "."));
  const n = num(raw);
  return n;
}

function parseAmeAc(text: string): { acAme?: number; acAmeAlt?: number } {
  const m = text.match(/CA\s*(\d+)\s*\[(\d+)\]/i);
  if (!m) return {};
  return { acAme: Number(m[1]), acAmeAlt: Number(m[2]) };
}

function attrBlock(raw: unknown): Partial<AttrBlock> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Partial<AttrBlock> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = ATTR_FROM_FOUNDRY[k.toLowerCase()];
    const n = num(v);
    if (key && n != null && n !== 0) out[key] = n;
  }
  return Object.keys(out).length ? out : undefined;
}

function featureLines(raw: unknown): { name: string; description: string; level?: number }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((f) => {
      if (typeof f === "string") return { name: plainText(f), description: plainText(f) };
      if (!f || typeof f !== "object") return null;
      const o = f as Record<string, unknown>;
      const name = plainText(o.name);
      const description = plainText(o.description) || name;
      const level = num(o.level);
      if (!name) return null;
      return { name, description, ...(level && level > 1 ? { level } : {}) };
    })
    .filter((x): x is { name: string; description: string; level?: number } => !!x);
}

function mapProgression(raw: unknown): ClassProgressionRow[] | undefined {
  if (!Array.isArray(raw) || !raw.length) return undefined;
  return raw.map((row) => {
    const r = (row ?? {}) as Record<string, unknown>;
    const featuresText = str(r.features);
    const out: ClassProgressionRow = {
      level: num(r.level) ?? 1,
      xp: num(r.xp) ?? 0,
    };
    if (num(r.ba) != null) out.ba = num(r.ba);
    if (num(r.thac0) != null) out.thac0 = num(r.thac0);
    if (Array.isArray(r.saves) && r.saves.length) out.saves = r.saves.map((n) => Number(n));
    if (Array.isArray(r.slots) && r.slots.length) out.slots = r.slots.map((n) => Number(n));
    if (featuresText) out.features = [featuresText];
    return out;
  });
}

function iconFor(kind: ItemKind | "spell" | "class" | "species" | "feature", name: string, img: string | null) {
  const fromImg = gameIconFromImg(img);
  if (kind === "spell") return resolveCatalogIcon({ gameIcon: fromImg, spell: true, name });
  if (kind === "class" || kind === "species" || kind === "feature") {
    return fromImg ?? "sparkles";
  }
  return resolveCatalogIcon({ gameIcon: fromImg, kind, name });
}

function mapItem(doc: FoundryDoc, system: GameSystemId, packKind: FoundryPackKind): MappedRow | null {
  const id = String(doc._id ?? "").trim();
  const name = plainText(doc.name);
  if (!id || !name) return null;
  const sys = doc.system ?? {};
  const img = typeof doc.img === "string" ? doc.img : null;
  const desc = plainText(sys.description);
  const slot = str(sys.slot);
  let kind: ItemKind =
    packKind === "weapon" ? "weapon" : packKind === "magic" ? "magic" : packKind === "armor" ? "armor" : "gear";
  if (kind === "armor" && (slot === "shield" || foldName(name).includes("escudo"))) kind = "shield";

  const ranged = sys.ranged === true;
  const thrown = sys.thrown === true;
  const category =
    kind === "weapon"
      ? thrown
        ? "arrojadiza"
        : ranged
          ? "distancia"
          : "cuerpo a cuerpo"
      : kind === "shield"
        ? "escudo"
        : undefined;

  const props = str(sys.properties);
  const tags = [category, props, thrown ? "thrown" : null, ranged ? "distancia" : null]
    .filter((t): t is string => !!t)
    .flatMap((t) => t.split(/[;,]/).map((x) => x.trim()).filter(Boolean));

  const forbidden = splitClassList(str(sys.forbidden));
  const onlyFor = splitClassList(str(sys.onlyFor));
  const ame = parseAmeAc(desc);
  const costGold = num(sys.cost);
  const item: CatalogItem = {
    id,
    name,
    kind,
    category,
    costGold,
    cost: costGold != null ? `${costGold} mo` : undefined,
    weightKg: num(sys.weight),
    encumbrance: num(sys.ve),
    damage: str(sys.damage),
    acBonus: num(sys.acBonus),
    acAme: ame.acAme,
    acAmeAlt: ame.acAmeAlt,
    rangeM: parseRangeM(sys.range),
    maxDex: num(sys.maxDex),
    checkPenalty: num(sys.checkPenalty),
    slot,
    notes: desc || props,
    tags: tags.length ? [...new Set(tags)] : undefined,
    gameIcon: iconFor(kind, name, img),
    requirements:
      forbidden.length || onlyFor.length
        ? {
            ...(forbidden.length ? { forbiddenClassIds: forbidden } : {}),
            ...(onlyFor.length ? { allowedClassIds: onlyFor } : {}),
          }
        : undefined,
  };

  return {
    table: "rule_items",
    system,
    id,
    name,
    img,
    gameIcon: item.gameIcon ?? "backpack",
    item,
  };
}

function mapSpell(doc: FoundryDoc, system: GameSystemId): MappedRow | null {
  const id = String(doc._id ?? "").trim();
  const name = plainText(doc.name);
  if (!id || !name) return null;
  const sys = doc.system ?? {};
  const img = typeof doc.img === "string" ? doc.img : null;
  const lists = splitClassList(str(sys.classes)).map((c) => matchKey(c));
  const level = num(sys.level) ?? 0;
  const spell: Spell = {
    id,
    name,
    level,
    lists,
    castingTime: str(sys.castingTime),
    range: str(sys.range),
    duration: str(sys.duration),
    save: str(sys.save),
    description: plainText(sys.description),
    gameIcon: iconFor("spell", name, img),
  };
  const school = str(sys.school) || str(sys.type);
  if (school) (spell as Spell & { school?: string }).school = school;
  return { table: "rule_spells", system, id, name, img, gameIcon: spell.gameIcon ?? "spell-book", spell };
}

function mapClass(doc: FoundryDoc, system: GameSystemId): MappedRow | null {
  const id = String(doc._id ?? "").trim();
  const name = plainText(doc.name);
  if (!id || !name) return null;
  const sys = doc.system ?? {};
  const img = typeof doc.img === "string" ? doc.img : null;
  const feats = featureLines(sys.features);
  const progression = mapProgression(sys.progression);
  const xpTable = progression?.map((r) => r.xp);
  const casting = str(sys.casting);
  const spellLists = casting
    ? splitClassList(casting).map((c) => matchKey(c))
    : feats.some((f) => /conjuro/i.test(f.name + f.description))
      ? [matchKey(name)]
      : undefined;
  const primary = ATTR_FROM_FOUNDRY[String(sys.primaryAbility ?? "").toLowerCase()];
  const cls: ClassDef = {
    id,
    name,
    hitDie: num(sys.hitDie) ?? 8,
    primaries: primary ? [primary] : undefined,
    minAttrs: attrBlock(sys.requirements),
    maxLevel: num(sys.maxLevel),
    weapons: str(sys.weaponText) ? [plainText(sys.weaponText)] : undefined,
    armor: str(sys.armorText) ? [plainText(sys.armorText)] : undefined,
    notes: plainText(sys.description),
    raceAsClass: system === "aventuras" && RACE_AS_CLASS.has(foldName(name)),
    features: feats.map((f) => (f.description && f.description !== f.name ? `${f.name} | ${f.description}` : f.name)),
    progression,
    xpTable,
    spellLists,
    gameIcon: iconFor("class", name, img),
  };
  if (progression) {
    for (const row of progression) {
      const gained = feats.filter((f) => (f.level ?? 1) === row.level).map((f) => `${f.name} | ${f.description}`);
      if (gained.length) row.features = [...(row.features ?? []), ...gained];
    }
  }
  return { table: "rule_classes", system, id, name, img, gameIcon: cls.gameIcon ?? "crossed-swords", cls };
}

function mapSpecies(doc: FoundryDoc, system: GameSystemId): MappedRow | null {
  const id = String(doc._id ?? "").trim();
  const name = plainText(doc.name);
  if (!id || !name) return null;
  const sys = doc.system ?? {};
  const img = typeof doc.img === "string" ? doc.img : null;
  const sizeRaw = foldName(String(sys.size ?? ""));
  const size = sizeRaw.startsWith("peq")
    ? "pequeño"
    : sizeRaw.startsWith("gran")
      ? "grande"
      : sizeRaw
        ? "mediano"
        : undefined;
  const langs = splitClassList(String(sys.languages ?? "").replace(/,/g, ","));
  const feats = featureLines(sys.features);
  const species: SpeciesDef = {
    id,
    name,
    notes: plainText(sys.description),
    modifiers: attrBlock(sys.abilityMods),
    languages: langs.length ? langs : undefined,
    size,
    movement: num(sys.movement),
    traits: feats.map((f) => (f.description && f.description !== f.name ? `${f.name} | ${f.description}` : f.name)),
    gameIcon: iconFor("species", name, img),
  };
  return { table: "rule_species", system, id, name, img, gameIcon: species.gameIcon ?? "elf-helmet", species };
}

function featureSource(raw: string | undefined): FeatureDef["source"] {
  const t = foldName(raw ?? "");
  if (t.includes("especie") || t.includes("raza")) return "species";
  if (t.includes("clase")) return "class";
  return "general";
}

function mapFeature(doc: FoundryDoc, system: GameSystemId): MappedRow | null {
  const id = String(doc._id ?? "").trim();
  const name = plainText(doc.name);
  if (!id || !name) return null;
  const sys = doc.system ?? {};
  const img = typeof doc.img === "string" ? doc.img : null;
  const level = num(sys.level);
  const feature: FeatureDef = {
    id,
    name,
    description: plainText(sys.description) || name,
    source: featureSource(str(sys.source)),
    ...(level && level > 0 ? { level } : {}),
    gameIcon: iconFor("feature", name, img),
  };
  return { table: "rule_features", system, id, name, img, gameIcon: feature.gameIcon ?? "sparkles", feature };
}

/** Mapea un JSON de pack jugable. Devuelve null si falta id/nombre. */
export function mapFoundryDoc(
  doc: FoundryDoc,
  system: GameSystemId,
  packKind: FoundryPackKind,
): MappedRow | null {
  if (packKind === "spell" || doc.type === "spell") return mapSpell(doc, system);
  if (packKind === "class" || doc.type === "class") return mapClass(doc, system);
  if (packKind === "species" || doc.type === "species") return mapSpecies(doc, system);
  if (packKind === "feature" || doc.type === "feature") return mapFeature(doc, system);
  return mapItem(doc, system, packKind);
}
