/**
 * Tipos del módulo de reglas de la Marca del Este.
 * Fuente de verdad en runtime: tablas rule_* (Postgres).
 * Los JSON/TS en lib/rules sirven solo como seed/importación.
 */

/** Identificador canónico de sistema de juego de la Marca. */
export type GameSystemId = "aventuras" | "cronicas";

export type ItemKind = "weapon" | "armor" | "shield" | "gear" | "magic" | "custom";

export type ProficiencyMode = "all" | "none" | "list";

export interface AttrBlock {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export type AttrKey = keyof AttrBlock;

/** Modificadores resueltos de un bloque de características (según la tabla del sistema). */
export type AttrMods = Record<AttrKey, number>;

/** Fila de una tabla de modificadores: puntuaciones `min`..`max` (ambas incluidas) → `mod`. */
export interface AttrModRow {
  min: number;
  max: number;
  mod: number;
}

/** Fórmula de dinero inicial, p. ej. `3d8x10` (monedas de oro). */
export interface StartingGold {
  /** Expresión de dados, compatible con `parseDiceExpr` ("3d8x10"). */
  dice: string;
  /** Rango mínimo-máximo de monedas de oro resultante. */
  min: number;
  max: number;
}

/** Nivel de progresión de clase (XP acumulada para alcanzar ese nivel). */
export interface ClassProgressionRow {
  level: number;
  /** PX totales necesarios para este nivel (desde 0). */
  xp: number;
  featureIds?: string[];
  /** Texto de rasgos que se ganan al llegar. */
  features?: string[];
  /** Bono de ataque de clase (Foundry `ba`). */
  ba?: number;
  /** THAC0 AME del nivel (Foundry `thac0`). */
  thac0?: number;
  /** Salvaciones: veneno, varitas, parálisis, aliento, conjuros. */
  saves?: number[];
  /** Espacios de conjuro por nivel de conjuro. */
  slots?: number[];
}

/** Rasgo / habilidad de catálogo (rule_features). */
export interface FeatureDef {
  id: string;
  name: string;
  description?: string;
  source: "class" | "species" | "general";
  /** Nivel mínimo si aplica. */
  level?: number;
  /** Nombre de icono game-icons (set pixelizado del proyecto). */
  gameIcon?: string;
  /** URL pública del SVG Foundry, si se importó. */
  imageUrl?: string;
}

/** Requisitos para usar/equipar un objeto. */
export interface ItemRequirements {
  minAttrs?: Partial<AttrBlock>;
  allowedClassIds?: string[];
  forbiddenClassIds?: string[];
  /** Tags que la clase debe permitir (p. ej. "metal", "ranged"). */
  requiredTags?: string[];
}

export interface ClassDef {
  id: string;
  name: string;
  hitDie: number;
  /** Características primarias (Crónicas) o destacadas (AME). */
  primaries?: AttrKey[];
  /** Puntuaciones mínimas exigidas (AME). */
  minAttrs?: Partial<AttrBlock>;
  /** Nivel máximo de la clase (undefined = sin límite). */
  maxLevel?: number;
  /** Alineamientos permitidos (si no se indica: cualquiera). */
  alignments?: string[];
  /** Texto legacy de armas (mostrar); la regla dura usa weaponMode. */
  weapons?: string[];
  armor?: string[];
  weaponMode?: ProficiencyMode;
  armorMode?: ProficiencyMode;
  /** Tags de arma permitidos si weaponMode=list. */
  weaponTags?: string[];
  armorTags?: string[];
  /** Listas de conjuros (ids de `Spell.lists`). */
  spellLists?: string[];
  /** Nivel de personaje a partir del cual lanza conjuros (por defecto 1). */
  spellcastingStartLevel?: number;
  /** Compatibilidad: expresión de dados del dinero inicial ("3d8x10"). */
  startingGoldDice?: string;
  startingGold?: StartingGold;
  notes?: string;
  /** En AME, algunas «clases» son raza-como-clase. */
  raceAsClass?: boolean;
  /** Rasgos embebidos (texto) — preferir featureIds. */
  features?: string[];
  featureIds?: string[];
  /** Tabla de progresión XP (nivel → px acumulados). */
  progression?: ClassProgressionRow[];
  /** Atajo: PX por nivel [nv1=0, nv2, …]. */
  xpTable?: number[];
  gameIcon?: string;
  imageUrl?: string;
}

export interface SpeciesDef {
  id: string;
  name: string;
  notes?: string;
  /** Modificadores a características (p. ej. `{ dex: 1, con: -1 }`). */
  modifiers?: Partial<AttrBlock>;
  languages?: string[];
  size?: "pequeño" | "mediano" | "grande";
  /** Movimiento base en metros. */
  movement?: number;
  /** Clases predilectas (ids de clase); `"todas"` si no hay restricción. */
  favoredClasses?: string[] | "todas";
  /** Texto de bonificadores a habilidades (explorador, asesino/ladrón…). */
  skillNotes?: string[];
  /** Rasgos raciales / de especie (resumen para forja / ficha). */
  traits?: string[];
  featureIds?: string[];
  gameIcon?: string;
  imageUrl?: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  kind: ItemKind;
  /** Subtipo dentro del catálogo (cuerpo a cuerpo, distancia, escudo, montura…). */
  category?: string;
  /** Precio tal como aparece en el libro ("15 mo", "5 mp"). */
  cost?: string;
  costGold?: number;
  weightKg?: number;
  /** Valor de estorbo (Crónicas). */
  encumbrance?: number;
  damage?: string;
  /** Daño a dos manos (Crónicas, armas versátiles). */
  damageTwoHands?: string;
  /** Bonificador de CA aditiva (Crónicas). */
  acBonus?: number;
  /** Bonificador de CA de los yelmos (Crónicas). */
  acBonusHead?: number;
  /** CA absoluta AME descendente (p. ej. 7 cuero); la ascendente va en `acAmeAlt`. */
  acAme?: number;
  acAmeAlt?: number;
  rangeM?: number;
  /** Tope de DES aplicable a la CA (Foundry `maxDex`; 99 = sin tope). */
  maxDex?: number;
  /** Penalizador a pruebas (Foundry `checkPenalty`). */
  checkPenalty?: number;
  /** Hueco de equipo Foundry (`body`, `shield`…). */
  slot?: string;
  /** Capacidad de los contenedores (Crónicas). */
  capacity?: number;
  /** Atacantes cubiertos por un escudo (Crónicas). */
  attackers?: number;
  /** Valor de mercado de un objeto mágico / tesoro, en monedas de oro. */
  valueGold?: number;
  /** Nivel de conjuro de pociones y pergaminos. */
  spellLevel?: number;
  notes?: string;
  tags?: string[];
  requirements?: ItemRequirements;
  /** Nombre de icono game-icons (set pixelizado del proyecto). */
  gameIcon?: string;
  /** URL pública del SVG Foundry, si se importó. */
  imageUrl?: string;
}

/** Alias semánticos: todos son `CatalogItem` discriminados por `kind`. */
export type Weapon = CatalogItem & { kind: "weapon" };
export type Armor = CatalogItem & { kind: "armor" | "shield" };
export type Gear = CatalogItem & { kind: "gear" };
export type MagicItem = CatalogItem & { kind: "magic" };

export interface SpellVariant {
  list: string;
  level: number;
  range?: string;
  duration?: string;
  description: string;
}

export interface Spell {
  id: string;
  name: string;
  /** Nivel mínimo entre todas sus listas. */
  level: number;
  lists: string[];
  /** Nivel por lista (un conjuro puede variar de nivel entre listas). */
  levels?: Record<string, number>;
  castingTime?: string;
  range?: string;
  components?: string;
  duration?: string;
  /** Tirada de salvación (Crónicas). */
  save?: string;
  /** Resistencia a la magia (Crónicas). */
  resistance?: string;
  description: string;
  /** Versiones por lista con texto propio, cuando el conjuro difiere entre listas. */
  variants?: SpellVariant[];
  /** Nombre de icono game-icons (set pixelizado del proyecto). */
  gameIcon?: string;
  /** URL pública del SVG Foundry, si se importó. */
  imageUrl?: string;
}

export interface SystemCatalogs {
  weapons: CatalogItem[];
  armor: CatalogItem[];
  gear: CatalogItem[];
  magicItems: CatalogItem[];
  spells: Spell[];
}

export interface SystemBundle {
  id: GameSystemId;
  label: string;
  shortLabel: string;
  classes: ClassDef[];
  species: SpeciesDef[];
  features: FeatureDef[];
  alignments: string[];
  catalogs: SystemCatalogs;
}
