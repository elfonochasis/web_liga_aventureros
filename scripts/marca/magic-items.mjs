/**
 * Extractor de objetos mágicos de ambos libros.
 *
 *  - CRM (cap. 10): tablas «tipo valor» limpias + descripciones «Rótulo: texto».
 *  - AME (cap. 8): tablas markdown `|Nombre|valor|` (a una o dos columnas) y descripciones
 *    bajo rótulos `#####`. Las páginas de bastones/cetros/varitas están entrelazadas en dos
 *    columnas, por lo que su texto se recoge a mano en AME_MANUAL_NOTES.
 *
 * Los valores se expresan en monedas de oro (`valueGold`), tal como los dan los libros.
 */
import { PREFIX, norm, slug } from "./common.mjs";

const FENCE = /^\s*```\s*$/;
const val = (s) => Number(String(s).replace(/\./g, "").replace(/\s/g, ""));
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ""));
const indexOf = (L, re, from = 0) => {
  for (let i = from; i < L.length; i++) if (re.test(L[i])) return i;
  return -1;
};

function idMaker(prefix) {
  const used = new Set();
  return (name) => {
    let id = `${prefix}-magic-${slug(name, true)}`;
    while (used.has(id)) id += "-2";
    used.add(id);
    return id;
  };
}

const capFirst = (s) => s.replace(/\*\*/g, "").replace(/^\s*[a-záéíóúñ]/, (m) => m.toUpperCase());

function makeItem(mk, name, category, valueGold, notes, extra = {}) {
  return clean({
    id: mk(name),
    name,
    kind: "magic",
    category,
    cost: valueGold != null ? `${valueGold.toLocaleString("es-ES")} mo` : undefined,
    costGold: valueGold,
    valueGold,
    notes,
    ...extra,
  });
}

const GENERIC_BONUS_NOTE =
  "El bonificador es aplicable a cualquier tipo de arma, armadura o escudo convencional (p. ej. un hacha +3 o una daga +3). Un bonificador puede canjearse por capacidades especiales a razón de una capacidad por +1; el máximo es +5.";

/* ====================================================================== */
/* CRM                                                                      */
/* ====================================================================== */

const CRM_TABLES = [
  ["tabla de armas m", "arma"],
  ["tabla de armaduras y escudos", "armadura-escudo"],
  ["tabla de anillos", "anillo"],
  ["tabla de bastones", "bastón-cetro-varita"],
  ["tabla de objetos maravillosos", "objeto-maravilloso"],
  ["tabla de tipos de pergaminos", "pergamino"],
  ["tabla de pociones", "pocion"],
  ["tabla de gemas", null], // tesoro no mágico: se extrae aparte (extractTreasure)
];

export function extractCronicasMagic(L, report = []) {
  const mk = idMaker(PREFIX.cronicas);
  const start = indexOf(L, /^CApÍtuLo 10: objetos/i, 15000);
  const end = indexOf(L, /^CApÍtuLo 11: MonstRuos/i, start);
  if (start < 0 || end < 0) throw new Error("CRM: capítulo de objetos mágicos no localizado");
  const M = L.slice(start, end);

  // 1) Tablas
  const items = [];
  let cat = null;
  for (const raw of M) {
    const t = raw.replace(/```/g, "").trim();
    const hit = CRM_TABLES.find(([h]) => t.toLowerCase().startsWith(h));
    if (hit) {
      cat = hit[1]; // null = tabla que no es de objetos mágicos
      continue;
    }
    if (!cat) continue;
    const m = t.match(/^(.+?)\s+([\d.]+)\s*mo$/);
    if (m) {
      items.push({ name: m[1].trim(), value: val(m[2]), category: cat });
      continue;
    }
    // Una línea de texto corriente cierra la tabla (los rótulos "tipo valor" no).
    if (t && !/^tipo\s+valor$/i.test(t) && !/^\d{1,3}$/.test(t) && !/^\(/.test(t) && t.length > 60) cat = null;
  }
  // Pociones: "Nombre (conjuro de nivel N)" → nombre + nivel
  // 2) Descripciones «Rótulo: texto»
  const names = new Map(items.map((i) => [norm(i.name), i]));
  const ALIAS = { cuerdadetelarana: "cuerdadeenmaranar", varitadelrayocentelleante: "varitaderayocentelleante" };
  const desc = new Map();
  let key = null;
  let buf = [];
  const flush = () => {
    if (key) desc.set(key, buf.join(" ").replace(/\s+/g, " ").replace(/-\s+(?=[a-záéíóúñ])/g, "").trim());
    key = null;
    buf = [];
  };
  const SECTION_HEAD = /^(anillos|pergaminos|pociones|bastones, cetros y varitas|objetos maravillosos|armas, armaduras y escudos|tabla de .*|gemas, joyas.*)$/i;
  for (const raw of M) {
    const t = raw.replace(/```/g, "").trim();
    if (!t || /^\d{1,3}$/.test(t)) continue;
    if (SECTION_HEAD.test(t)) {
      flush();
      continue;
    }
    const m = t.match(/^([A-Za-zÁÉÍÓÚÑáéíóúñ +\dx]{3,45}):\s*(.*)$/);
    if (m) {
      const k = norm(m[1]);
      const target = k in ALIAS ? ALIAS[k] ?? k : k;
      if (names.has(target) || [...names.keys()].some((n) => n.startsWith(target) && target.length >= 6) || k === "tunicadehuesos" || k === "proteccionx") {
        flush();
        key = k in ALIAS || k === "proteccionx" || k === "tunicadehuesos" ? (ALIAS[k] ?? k) : [...names.keys()].find((n) => n.startsWith(target)) ?? k;
        buf = [m[2]];
        continue;
      }
    }
    if (key) buf.push(t.startsWith("•") ? `\n${t}` : t);
  }
  flush();

  const noteFor = (name) => {
    const k = norm(name.replace(/\s*\+\d+$/, ""));
    const direct = desc.get(norm(name));
    if (direct) return direct;
    if (/\+\d+$/.test(name) && /^(Protecci)/i.test(name)) return desc.get("proteccionx");
    if (/^(Arma|Armadura|Escudo) \+\d$/.test(name)) return GENERIC_BONUS_NOTE;
    if (/^Brazales/.test(name)) return desc.get(norm(name)) ?? desc.get("brazales4");
    return desc.get(k) ?? desc.get(ALIAS[k] ?? "");
  };

  const out = [];
  for (const it of items) {
    let { name, category } = it;
    let notes = noteFor(name);
    const extra = {};
    if (category === "pocion") {
      const m = name.match(/^(.+?)\s*\(conjuro de nivel (\d+)\)$/);
      if (m) {
        name = `Poción de ${m[1].charAt(0).toLowerCase()}${m[1].slice(1)}`;
        extra.spellLevel = Number(m[2]);
        notes = `Una vez bebida en su totalidad funciona igual que el conjuro de nivel ${m[2]} «${m[1]}».`;
      }
    }
    if (category === "pergamino") {
      const m = name.match(/nivel (\d)/i);
      if (m) {
        name = `Pergamino de conjuro de nivel ${m[1]}`;
        extra.spellLevel = Number(m[1]);
        notes = "Valor de inscribir un conjuro de ese nivel en un pergamino (orientativo). Los pergaminos pueden contener magia arcana (mago, ilusionista) o divina (clérigo, druida).";
      }
    }
    out.push(makeItem(mk, name, category, it.value, notes && capFirst(notes), extra));
  }
  // Objetos descritos pero ausentes de las tablas
  if (desc.get("tunicadehuesos") && !out.some((o) => norm(o.name) === "tunicadehuesos"))
    out.push(makeItem(mk, "Túnica de huesos", "objeto-maravilloso", undefined, desc.get("tunicadehuesos")));
  const missing = out.filter((o) => !o.notes && o.category !== "pocion" && o.category !== "pergamino").map((o) => o.name);
  if (missing.length) report.push(`[crm-magia] sin descripción: ${missing.join(", ")}`);
  return out;
}

/* ====================================================================== */
/* AME                                                                      */
/* ====================================================================== */

/** Descripciones de bastones/cetros/varitas (páginas a dos columnas fundidas en el OCR). */
const AME_MANUAL_NOTES = {
  "Bastón de defensa":
    "Fabricado en madera de roble muy resistente, concede al portador el uso de los siguientes conjuros (como si fueran lanzados por un conjurador de nivel 12): Escudo (1 carga), Muro de piedra (1 carga), Escudo protector contra la magia (3 cargas). Además, cuando el portador lleva el bastón en una de sus manos concede un bonificador de armadura de -2.",
  "Bastón de luz":
    "Bastón de madera chapado en platino, con incrustaciones de oro que representan soles llameantes, concede al portador el uso de los siguientes conjuros, como si fueran lanzados por un conjurador de nivel 8: Luz permanente (1 carga), Luz (1 carga), Disipar magia (3 cargas). Si se usa como arma, causa el doble de daño contra muertos vivientes y criaturas que se vean afectadas por la luz solar, además concede un bonificador +1 al ataque.",
  "Bastón de poder":
    "Este bastón forjado de mitral, con incrustaciones de oro y plata y con un diamante en su parte superior, concede al portador el uso de los siguientes conjuros, como si fueran lanzados por un conjurador de nivel 15: Proyectil mágico (1 carga), Levitar (1 carga), Rayo eléctrico (1 carga), Bola de fuego (2 cargas) y Resistencia al frío (3 cargas). Además el portador gana un bonificador de +2 a todas sus tiradas de salvación y un bonificador de +3 al ataque si se usa como arma.",
  "Cetro de las maravillas":
    "Este cetro de aspecto sencillo, cuya apariencia es la de un trozo de metal mal forjado, es impredecible y cuando es usado desencadena uno de los siguientes efectos al azar: 1-20%: inmoviliza a la criatura señalada durante diez asaltos (tirada de salvación contra conjuros para anular el efecto). 21-40%: conjuro de Rayo eléctrico hacia la criatura señalada, 6d6 pg, tirada de salvación para mitad de daño. 41-60%: el portador del cetro se vuelve invisible. 61-80%: lanza una bola de fuego que explota en la criatura señalada y causa 6d6 al objetivo y a todos los que se encuentren en un radio de tres metros del centro de la explosión, con tirada de salvación para mitad de daño. 81-100%: la criatura señalada se vuelve de color azul, lo que le causa confusión durante tres asaltos (penalizador a la armadura y al ataque de -2).",
  "Cetro de gobierno":
    "De apariencia magnífica, sólo los materiales con los que está fabricado tienen un valor de 5.000 mo. Permite al portador obtener la obediencia y lealtad de todas las criaturas que se encuentren en un radio de cien metros. Todas las criaturas tienen derecho a una tirada de salvación contra conjuros para no ser sometidas. Quienes no superen la tirada verán al portador como su gobernante, pero no seguirán órdenes contrarias a su alineamiento. El cetro puede ser usado durante diez horas antes de descargarse.",
  "Cetro de truenos y relámpagos":
    "Formado por una aleación de hierro y plata, el cetro puede ser usado como una maza ligera +2. Además concede los siguientes poderes al portador: Trueno: una vez al día, a elección del portador, el cetro golpea como una maza ligera +3 y, si tiene éxito en la tirada de ataque, deja sordo durante tres asaltos al oponente. Relámpago: una vez al día, a elección del portador, cuando el cetro golpea con éxito, puede causar 3d6 pg de daño adicional por electricidad.",
  "Varita de curación": "Cada uso de la varita permite al lanzador curar 3d6 pg a la criatura seleccionada.",
  "Varita de inmovilizar persona":
    "Cada uso de la varita lanza sobre la criatura designada por el portador un conjuro de Inmovilizar persona, como si lo hubiera lanzado un mago de nivel 7.",
  "Varita de proyectiles mágicos":
    "La varita lanza sobre la criatura designada por el portador un conjuro de Proyectil mágico, como si lo hubiera lanzado un mago de nivel 12.",
  "Varita de rayo relampagueante":
    "Cada uso de la varita proyecta contra la criatura designada por el portador un conjuro de Rayo eléctrico, como si lo hubiera lanzado un mago de nivel 15.",
  "Botas élficas": "Estas botas de manufactura élfica y aspecto normal permiten al portador moverse tres veces al día al triple de su capacidad de movimiento.",
  "Bote plegable":
    "Tiene el aspecto de una pequeña caja de madera que, al pronunciar la palabra de mando, se transforma en un bote de 3 x 1 x 1 metros, con un par de remos, ancla, vela y mástil. Permite la navegación de cinco criaturas humanoides y navega a una velocidad de tres metros por asalto. Con otra palabra de mando se transforma en una barcaza de dimensiones 10 x 3 x 2 metros con cubierta, seis puestos de remo, ancla, cabina de mando, mástil y vela. Se pueden transportar hasta quince individuos de tamaño humanoide. Con una tercera palabra de mando el bote o barcaza vuelve a su tamaño original.",
  "Brasero de elementales de fuego":
    "Tiene el aspecto de un brasero normal, pero si una vez encendido se vierte sobre él un poco de azufre, aparece un elemental de fuego que obedece al portador. El elemental permanecerá hasta que sus puntos de golpe se vean reducidos a cero o se extingan las brasas. Se puede convocar un elemental al día.",
  "Túnica de archimago":
    "La túnica puede ser de diferente color según el alineamiento: blanca (legal), gris (neutral) o negra (caótico). Si el portador tiene un alineamiento diferente al de la túnica obtiene tres niveles negativos, es decir, si el mago tuviera nivel 9 y usara esta túnica con un alineamiento diverso del color de la misma, su nivel efectivo de mago sería de 6. Por el contrario, si el alineamiento coincide y el portador es un mago o elfo, la túnica concede los siguientes poderes: bonificador de -5 a la CA; permite añadir un conjuro más por nivel a la lista de conjuros diarios del mago/elfo; bonificador de +4 a todas las tiradas de salvación.",
  "Túnica de huesos":
    "Esta túnica de color negro parece totalmente normal y sólo el portador se percatará de las figuras que lleva bordadas y que representan a varios muertos vivientes. Cada asalto el portador puede despegar uno de los bordados y lanzarlo. Automáticamente el mismo se convierte en el muerto viviente que representa y actúa bajo las órdenes del portador. Cuando la túnica se queda sin bordados pasa a ser una túnica normal. El Narrador decidirá la cantidad y tipo de muertos vivientes en los bordados. Los muertos vivientes que lleva bordados son los siguientes: esqueleto, zombi, sombra, momia, necrófago.",
  "Toga de resistencia a conjuros":
    "Realizada de tejido grueso y color rojo, se lleva por encima de la armadura o la vestimenta normal. Concede al portador un +4 a sus tiradas de salvación contra conjuros.",
  Luz: "El arma ilumina como si estuviera bajo los efectos del conjuro del mismo nombre.",
  Vorpalina:
    "Un arma vorpalina dobla el rango de tiradas para un crítico del arma, es decir si el aventurero saca un 19 o un 20 en la tirada de ataque, consigue un golpe crítico automático, además ha de volver a lanzar 1d20 y, si con la tirada vuelve a obtener un resultado de 19 o 20 cortará la cabeza de la criatura a la que se enfrente y la misma morirá en el acto.",
  Defensiva: "Un arma con esta característica concede un bonificador de -2 a la categoría de armadura del portador.",
  "Gafas de noche": "Aparentemente son dos lentes oscuras con una montura de cobre. Cuando se utilizan conceden al portador visión en la oscuridad con un alcance de veinte metros.",
  "Yelmo de teletransporte":
    "Parece un yelmo viejo, abollado y oxidado, sin embargo concede al portador la capacidad de teleportarse dos veces al día como si hubiera lanzado el conjuro de mismo nombre.",
  "Carcaj de Esmeril":
    "Tiene la apariencia de un carcaj de flechas convencional. Una vez que se mete dentro una sola flecha, se podrán sacar infinitas flechas de su interior. Si la flecha introducida fuera mágica, ésta sólo saldría la primera vez, el resto serían flechas normales.",
  "Cuerda de enmarañar":
    "Parece una cuerda de cáñamo normal de doce metros de longitud. Sin embargo, a una orden del portador, la cuerda se lanza hacia la víctima y trata de enmarañarla como si se tratara del conjuro de Telaraña lanzado por un mago de nivel 12.",
  "Figuritas de maravilloso poder":
    "Cada una de esta figuritas aparenta ser una estatua diminuta de aproximadamente treinta centímetros de alto. Si se lanza la figurita al tiempo que se pronuncia la palabra de mando, la misma se convertirá en el animal real que representa la figura. Leones de marfil: aparecen en parejas y se convierten en leones machos adultos con las características que aparecen en el capítulo de monstruos. Pueden ser usados una vez al día durante una hora. Si muriese alguno de ellos durante el combate, no podrán volver a ser convocados durante cinco días. Perro de arcilla: cuando se lanza y se pronuncia la palabra de mando aparece un perro de monta, dotado de inteligencia, lo cual le permite comunicarse con su amo. También tiene visión en la oscuridad. Puede ser usado una vez al día durante una hora. Si muriese durante el combate, no podrá volver a ser convocado durante cinco días.",
  "Piedra de la buena suerte":
    "Esta piedra de obsidiana perfectamente pulida concede al portador un bonificador +1 a todas sus tiradas de salvación. Una vez al día permite que el portador pueda repetir una tirada de salvación de su elección. Esta segunda tirada será definitiva aunque el resultado sea peor que el de la primera.",
  "Presea de sabiduría":
    "Esta presea consta de una cadena en la que se ha incrustado una perla. Una vez puesta concede un bonificador de +2 a la sabiduría. Una presea es una suerte de medallón.",
  Invisibilidad:
    "Aparentemente es un anillo de plata convencional, pero permite al portador volverse invisible como si se tratara del conjuro de mismo nombre, hasta un máximo de tres veces diarias.",};

/** Nombres de la tabla AME corregidos con el rótulo de su descripción. */
const AME_RENAMES = {
  "Figurita maravilloso poder": "Figuritas de maravilloso poder",
  "Brasero elementales de fuego": "Brasero de elementales de fuego",
};

export function extractAmeMagic(L, report = []) {
  const mk = idMaker(PREFIX.aventuras);
  const start = indexOf(L, /^### Capítulo 8: Objetos mágicos y tesoro/);
  const end = indexOf(L, /^## Capítulo 9: Monstruos/, start);
  if (start < 0 || end < 0) throw new Error("AME: capítulo de objetos mágicos no localizado");
  const M = L.slice(start, end);

  // Estado de sección: el marcador precede siempre a su tabla.
  const MARKERS = [
    [/A r m as\|\|Armaduras y escudos/, "arma"], // tabla de dos columnas (armas | armaduras y escudos)
    [/^(<u>)?Anillos(<\/u>)?$/, "anillo"],
    [/Bas t o n e s\s*C et ro s/, "bastón-cetro"],
    [/Va r i t a s/, "varita"],
    [/^\s*\|\|Valo r\|$/, undefined],
    [/Objetos maravillosos/, "objeto-maravilloso"],
    [/P e rgami n o s/, "pergamino"],
    [/Pociones/, "pocion"],
  ];
  let cat = null; // hasta el primer marcador se ignoran las tablas de tesoro/monedas
  const items = [];
  for (const raw of M) {
    const t = raw.trim();
    if (/^#{3,6}\s/.test(t) || !t) {
      // Los rótulos «##### Pociones Valo r» sí son marcadores; el resto de rótulos no cambian la categoría.
    }
    for (const [re, c] of MARKERS) if (c && re.test(t) && !/^\|.*\|\d/.test(t)) cat = c;
    if (/Objetos maravillosos/.test(t) && /Brasero/.test(t)) cat = "objeto-maravilloso"; // marcador embebido en línea larga
    // Filas `|Nombre|valor|` con una o dos parejas
    if (!cat) continue;
    const cells = t.startsWith("|") ? t.split("|").slice(1, -1).map((c) => c.trim()) : null;
    if (cells && cells.length >= 2) {
      for (let i = 0; i + 1 < cells.length; i += 2) {
        if (cells[i] && /^[\d.]+$/.test(cells[i + 1]) && !/^(Nivel|Valo)/i.test(cells[i])) {
          items.push({ name: cells[i], value: val(cells[i + 1]), category: cat, col: i });
        } else if (/^Nivel \d$/.test(cells[i]) && /^[\d.]+$/.test(cells[i + 1])) {
          items.push({ name: cells[i], value: val(cells[i + 1]), category: "pergamino", col: i });
        }
      }
      continue;
    }
    if (cat === "pergamino" && /^(Resurrección|Deseo)\s*\|?\s*[\d.]+$/i.test(t)) {
      const m = t.match(/^(\S+)\s*\|?\s*([\d.]+)$/);
      if (m) items.push({ name: m[1], value: val(m[2]), category: "pergamino" });
    }
    if (cat === "pocion") {
      const m = t.match(/^(Curación|Curar enfermedad|Invisibilidad|Lentificar veneno|Levitar|Quitar el miedo|Respirar bajo el agua|Resurrección|Sanar|Volar)[\t ]+(\d[\d.]*)\s*$/);
      if (m) items.push({ name: m[1], value: val(m[2]), category: "pocion" });
    }
  }

  // Corrige categorías de la tabla de dos columnas (armas | armaduras y escudos) y de bastones/cetros.
  for (const it of items) {
    if (it.category === "arma" && /^(Armadura|Escudo)/.test(it.name)) it.category = "armadura-escudo";
    if (it.category === "bastón-cetro") it.category = /^Cetro/.test(it.name) ? "cetro" : "bastón";
  }
  // El OCR repite filas sueltas fuera de tabla («Bastón de defensa 58.250 Cetro…» como texto): se ignoran.

  // Descripciones bajo «#####» y rótulos con letras separadas
  const names = new Map(items.map((i) => [norm(i.name), i]));
  const desc = new Map();
  let key = null;
  let buf = [];
  const flush = () => {
    if (key && buf.length) desc.set(key, buf.join(" ").replace(/\s+/g, " ").replace(/-\s+(?=[a-záéíóúñ])/g, "").trim());
    key = null;
    buf = [];
  };
  for (const raw of M) {
    const t = raw.trim();
    const h = t.match(/^#{4,6}\s+(.+)$/);
    if (h) {
      flush();
      const k = norm(h[1].replace(/<[^>]+>/g, ""));
      if (names.has(k) || k.startsWith("proteccion") || k === "tunicadehuesos" || k === "tresdeseos") key = k;
      continue;
    }
    if (!t || t.startsWith("|") || /^--\s*page/.test(t) || /^<u>/.test(t)) {
      if (t.startsWith("|") || /^--\s*page/.test(t)) flush();
      continue;
    }
    // Rótulo suelto con letras separadas: «I n v i s i b i l i dad»
    const spaced = norm(t);
    if (t.length < 40 && names.has(spaced)) {
      flush();
      key = spaced;
      continue;
    }
    if (key) buf.push(t);
  }
  flush();

  const mkNote = (name) => {
    const manual = AME_MANUAL_NOTES[name];
    if (manual) return manual;
    const k = norm(name);
    if (desc.get(k)) return desc.get(k);
    if (/^Protección \+\d$/.test(name)) return desc.get("proteccion123") ?? desc.get([...desc.keys()].find((x) => x.startsWith("proteccion")) ?? "");
    if (/^(Arma|Armadura|Escudo) \+\d$/.test(name)) return GENERIC_BONUS_NOTE.replace("máximo es +5", "máximo es +5 (en AME los bonificadores de armadura se aplican restando a la CA descendente)");
    return undefined;
  };

  const out = [];
  const seenNames = new Set();
  for (const it of items) {
    let { name, category } = it;
    name = AME_RENAMES[name] ?? name;
    const sig = `${category}:${name}`;
    if (seenNames.has(sig)) continue; // filas duplicadas por el OCR
    seenNames.add(sig);
    let notes = mkNote(name);
    const extra = {};
    if (category === "pocion") {
      notes = "Las pociones funcionan igual que los conjuros homónimos.";
      name = `Poción de ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
    }
    if (category === "pergamino") {
      const m = name.match(/^Nivel (\d)$/);
      notes = "Valor de inscribir un conjuro de ese nivel en un pergamino (orientativo, a discreción del Narrador).";
      if (m) {
        extra.spellLevel = Number(m[1]);
        name = `Pergamino de conjuro de nivel ${m[1]}`;
      } else name = `Pergamino de ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
    }
    out.push(makeItem(mk, name, category, it.value, notes, extra));
  }
  if (!out.some((o) => norm(o.name) === "tunicadehuesos"))
    out.push(makeItem(mk, "Túnica de huesos", "objeto-maravilloso", undefined, AME_MANUAL_NOTES["Túnica de huesos"]));
  const missing = out.filter((o) => !o.notes).map((o) => o.name);
  if (missing.length) report.push(`[ame-magia] sin descripción: ${missing.join(", ")}`);
  return out;
}

/* ====================================================================== */
/* Tesoro no mágico (gemas, objetos de arte, joyas): tabla de CRM          */
/* ====================================================================== */

/**
 * Tabla «gemas / objetos de arte / joyas» (misma lista y valores en ambos libros; el OCR de AME
 * la desordena en columnas, por eso se toma la de Crónicas). Devuelve artículos `gear`.
 */
export function extractTreasure(L, prefix) {
  const i = indexOf(L, /^tabla de gemas, joyas y objetos de arte/i, 15000);
  if (i < 0) return [];
  const kinds = ["gema", "objeto-de-arte", "joya"];
  const used = new Set();
  const out = [];
  for (let k = i + 1; k < i + 16; k++) {
    const t = L[k].trim().replace("unaperla", "una perla");
    const re = /(.+?)\s+([\d.]+)\s*mo\b/g;
    let m;
    let col = 0;
    while ((m = re.exec(t))) {
      const name = m[1].trim();
      let id = `${prefix}-gear-tesoro-${slug(name, true)}`;
      while (used.has(id)) id += "-2";
      used.add(id);
      out.push({
        id,
        name,
        kind: "gear",
        category: `tesoro-${kinds[col] ?? "otro"}`,
        cost: `${val(m[2]).toLocaleString("es-ES")} mo`,
        costGold: val(m[2]),
        valueGold: val(m[2]),
        tags: ["tesoro"],
      });
      col++;
    }
  }
  return out;
}