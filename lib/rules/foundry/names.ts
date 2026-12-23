/**
 * Normalización de nombres Foundry ↔ catálogo (tildes, género, alias).
 */

const GENDER_ALIAS: Record<string, string> = {
  maga: "mago",
  picara: "ladron",
  picaro: "ladron",
  ladrona: "ladron",
  elfa: "elfo",
  humana: "humano",
  mediana: "mediano",
  enana: "enano",
  guerrera: "guerrero",
  cleriga: "clerigo",
  asesina: "asesino",
  paladina: "paladin",
  exploradora: "explorador",
  barda: "bardo",
  barbara: "barbaro",
  semielfa: "semielfo",
  semiorca: "semiorco",
  mistica: "mistico",
  caballera: "caballero",
  ilusionista: "ilusionista",
};

/** Minúsculas, sin tildes ni signos. */
export function foldName(raw: string | null | undefined): string {
  return String(raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Clave de emparejamiento: fold + alias de género. */
export function matchKey(raw: string | null | undefined): string {
  const folded = foldName(raw);
  return GENDER_ALIAS[folded] ?? folded;
}

/** Quita el sufijo Foundry de clase: «Detectar Magia (Mago, Elfo)» → «Detectar Magia». */
export function spellBaseName(raw: string | null | undefined): string {
  return String(raw ?? "")
    .replace(/\s*\([^)]*\)\s*$/g, "")
    .trim();
}

/** Clave de conjuro ignorando el paréntesis de lista de clase. */
export function spellMatchKey(raw: string | null | undefined): string {
  return matchKey(spellBaseName(raw));
}

/** ¿El token de Foundry (`Mago`, `Maga`) nombra a esta clase? */
export function classMatchesToken(
  cls: { id: string; name: string },
  token: string,
): boolean {
  const key = matchKey(token);
  if (!key) return false;
  return matchKey(cls.id) === key || matchKey(cls.name) === key;
}

/**
 * En pickers, oculta filas legado `ame-*`/`crm-*` si ya existe la versión Foundry.
 * Las filas admin sin pareja se conservan.
 */
export function preferImportedRows<T extends { id: string; name: string }>(
  rows: T[],
  keyOf: (name: string) => string = matchKey,
): T[] {
  const modern = new Set(
    rows.filter((r) => !/^(ame|crm)-/.test(r.id)).map((r) => keyOf(r.name)),
  );
  return rows.filter((r) => !/^(ame|crm)-/.test(r.id) || !modern.has(keyOf(r.name)));
}

/** Parte listas Foundry `"Ilusionista, Mago, Místico"`. */
export function splitClassList(raw: string | null | undefined): string[] {
  return String(raw ?? "")
    .split(/[,;/]| y /i)
    .map((s) => s.trim())
    .filter(Boolean);
}
