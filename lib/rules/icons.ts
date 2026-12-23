import { pixelIcons16, type GameIconName } from "@/lib/game-icons";

const KIND_DEFAULT: Record<string, GameIconName> = {
  weapon: "broadsword",
  armor: "chest-armor",
  shield: "round-shield",
  gear: "backpack",
  magic: "sparkles",
  custom: "open-treasure-chest",
};

/** Defaults genéricos: se pueden sustituir por heurística de nombre. */
const GENERIC_ICONS = new Set<string>([
  ...Object.values(KIND_DEFAULT),
  "checked-shield",
  "cracked-shield",
  "pentacle",
  "spell-book",
]);

/** Pares [patrón en nombre/tag, icono]. Orden = prioridad (primero gana). */
const NAME_RULES: Array<[RegExp, GameIconName]> = [
  // Armas a distancia
  [/\bballesta\b|crossbow/, "crossbow"],
  [/\barco\b|\bbow\b/, "bow-arrow"],
  [/\bflecha|\barrow\b|\bvirotes?\b|\bmunicion\b/, "arrow-flights"],
  [/\bcerbatana\b|\bdardo\b|\bhonda\b|\bsling\b/, "sling"],
  [/\bbumeran\b|\bboomerang\b/, "boomerang"],
  // Armas cuerpo a cuerpo
  [/\btridente\b/, "trident"],
  [/\balabarda\b|\bhalberd\b|\bpica\b/, "halberd"],
  [/\bhacha\b|\baxe\b/, "war-axe"],
  [/\bmartillo\b|\bwarhammer\b|\bthor\b/, "warhammer"],
  [/\bmaza\b|\blucero\b|\bmace\b|\bcachiporra\b|\bgarrote\b|\bclub\b/, "flanged-mace"],
  [/\blatigo\b|\bwhip\b/, "whip"],
  [/\bbaston\b|\bstaff\b|\bcetro\b|\bvarita\b|\bwand\b/, "wizard-staff"],
  [/\blanza\b|\bjabalina\b|\bspear\b/, "halberd"],
  [/\bdaga\b|\bstiletto\b|\bcuchillo\b|\bnavaja\b/, "plain-dagger"],
  [/\bcimitarra\b|\bsable\b|\bsabre\b/, "sabers-choc"],
  [/\bespada\b|\bgladius\b|\bespadon\b|\bbastarda\b/, "pointy-sword"],
  // Armaduras / yelmos / escudos
  [/\byelmo\b|\bcasco\b|\bhelm\b|\bdiadema\b/, "helmet"],
  [/\bcota\b|\bmallas\b|\bchain\b/, "chain-mail"],
  [/\bcuero\b|\bleather\b/, "leather-armor"],
  [/\barmadura\b|\bplacas\b|\bbandas\b|\bescamas\b|\bvarillas\b|\bhueso\b|\bbrazales\b/, "chest-armor"],
  [/\bescudo\b|\bshield\b/, "round-shield"],
  // Equipo
  [/\bantorcha|\btorch\b|\bvelas?\b|\byesca\b|\bfarol\b|\blinterna\b|\blantern\b|\baceite\b/, "lantern"],
  [/\bmochila\b|\balforja|\bsaco\b|\bpetate\b|\bbackpack\b/, "backpack"],
  [/\bcuerda\b|\brope\b|\bcadena\b/, "rope-coil"],
  [/\bcaballo\b|\bmula\b|\bburro\b|\bponi\b|\bmontura\b|\bperro\b|\bhorse\b/, "horse-head"],
  [/\bracion\b|\bcomida\b|\bpienso\b|\bpan\b|\bbread\b|\bajo\b|\bvino\b|\bcerveza\b|\bodre\b/, "bread"],
  [/\bpala\b|\bherramienta|\banvil\b|\bherram/, "anvil-impact"],
  [/\bllave\b|\bcerrojo\b|\bgrillete|\bkey\b|\block\b/, "key"],
  [/\bmapa\b|\bbrujula\b|\bcatalejo\b|\bcompass\b/, "compass"],
  [/\bpergamin|\bscroll\b|\bestuche\b/, "scroll-unfurled"],
  [/\blibro\b|\btome\b|\bconjuros\b/, "spell-book"],
  [/\bpluma\b|\btinta\b|\bquill\b/, "quill-ink"],
  [/\bmoneda\b|\boro\b|\bplata\b|\bplatino\b|\bvajilla\b/, "two-coins"],
  [/\bgema\b|\brubi\b|\bzafiro\b|\besmeralda\b|\bjade\b|\bjaspe\b|\bonice\b|\bperla\b|\bdiamante\b|\bgems?\b/, "gems"],
  [/\banillo\b|\bcollar\b|\bgargantilla\b|\bbrazalete\b|\bcolgante\b|\bring\b/, "ring"],
  [/\bbotas\b|\bboots\b/, "boots"],
  [/\bsimbolo sagrado\b|\bholy\b/, "holy-symbol"],
  [/\bcopa\b|\bcaliz\b|\bgrail\b/, "holy-grail"],
  [/\bbarco\b|\bgalera\b|\bbote\b|\bcanoa\b|\bbalsa\b|\bnavio\b/, "compass"],
  [/\bfogata\b|\bcampamento\b|\bcampfire\b/, "campfire"],
  // Magia
  [/\bpocion\b|\belixir\b|\bfrasco\b|\bvial\b|\bpotion\b/, "potion-ball"],
  [/\bfire-ring\b/, "fire-ring"],
  [/\bcristal\b|\bbola\b/, "crystal-ball"],
  [/\bdragon\b/, "dragon-head"],
  [/\bfuego\b|\bllama\b|\bbrasero\b|\bflame\b/, "flame"],
  [/\btesoro\b|\bcofre\b|\bchest\b/, "open-treasure-chest"],
];

function normalize(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Comprueba si un nombre es un icono pixelizado conocido. */
export function isGameIconName(raw: string | null | undefined): raw is GameIconName {
  return !!raw && raw in pixelIcons16;
}

function iconFromName(name?: string | null, tags?: string[] | null): GameIconName | null {
  const haystack = normalize([name ?? "", ...(tags ?? [])].join(" "));
  if (!haystack.trim()) return null;
  for (const [re, icon] of NAME_RULES) {
    if (re.test(haystack) && isGameIconName(icon)) return icon;
  }
  return null;
}

/**
 * Resuelve icono de catálogo:
 * override personalizado → heurística por nombre/tags → kind → fallback.
 * Los defaults genéricos de tipo (p. ej. broadsword) ceden ante la heurística.
 */
export function resolveCatalogIcon(opts: {
  gameIcon?: string | null;
  kind?: string | null;
  name?: string | null;
  tags?: string[] | null;
  spell?: boolean;
}): GameIconName {
  if (opts.spell) {
    if (isGameIconName(opts.gameIcon) && !GENERIC_ICONS.has(opts.gameIcon)) return opts.gameIcon;
    return "spell-book";
  }

  const byName = iconFromName(opts.name, opts.tags);
  // El nombre distingue objetos que el SVG Foundry dejó todos como "ring".
  if (byName) return byName;
  if (isGameIconName(opts.gameIcon) && !GENERIC_ICONS.has(opts.gameIcon)) return opts.gameIcon;
  if (isGameIconName(opts.gameIcon)) return opts.gameIcon;

  const k = opts.kind ?? "gear";
  return KIND_DEFAULT[k] ?? "open-treasure-chest";
}

/** Lista de nombres disponibles para el picker admin. */
export function allGameIconNames(): GameIconName[] {
  return Object.keys(pixelIcons16) as GameIconName[];
}
