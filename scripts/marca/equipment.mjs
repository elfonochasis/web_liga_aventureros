/**
 * Extractor de equipo (armas, armaduras, escudos, yelmos, equipo, transporte, servicios)
 * de ambos libros.
 *
 *  - AME (caja_roja.pdf.md, cap. 3 «Equipo»): tablas markdown con celdas `|Nombre|Coste|…|`;
 *    algunas filas aparecen como texto plano. CA descendente con CA ascendente entre corchetes.
 *  - CRM (Cronicasdelamarca.md, «Tablas de equipo»): filas de texto plano con VE (valor de
 *    estorbo), CA aditiva y alcance base.
 *
 * Los textos de «Descripción del equipo» se asocian como `notes` cuando el rótulo casa con el
 * nombre del objeto.
 */
import { PREFIX, norm, slug } from "./common.mjs";

const COIN = { mo: 1, mp: 0.1, mc: 0.01 };
const num = (s) => Number(String(s).replace(/\./g, "").replace(",", "."));
/** "1,5" | "½" | "1/2" | "0,25" → número (kg). */
function kg(s) {
  if (!s) return undefined;
  const t = String(s).replace(/kilos?|kg\.?/gi, "").trim();
  if (!t || /^[–-]+$/.test(t)) return undefined;
  if (t === "½") return 0.5;
  if (/^\d+\/\d+$/.test(t)) {
    const [a, b] = t.split("/").map(Number);
    return a / b;
  }
  return num(t);
}
const cost = (amount, unit) => ({ cost: `${amount} ${unit}`, costGold: Math.round(num(amount) * COIN[unit] * 1000) / 1000 });
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ""));

/** Generador de ids únicos por sistema/tipo. */
function idMaker(prefix) {
  const used = new Set();
  return (kind, name) => {
    let id = `${prefix}-${kind}-${slug(name.replace(/\([^)]*\)/g, ""), true)}`;
    while (used.has(id)) id += "-2";
    used.add(id);
    return id;
  };
}

/* ====================================================================== */
/* AME                                                                      */
/* ====================================================================== */

const indexOf = (L, re, from = 0) => {
  for (let i = from; i < L.length; i++) if (re.test(L[i])) return i;
  return -1;
};

/** Fila AME (celdas o texto plano) → {name, cost, unit, dmg, weight}. */
function parseAmeWeaponRow(raw) {
  const t = raw.replace(/\|/g, " ").replace(/\s+/g, " ").trim();
  const m = t.match(/^(.+?)\s+(\d[\d.]*)\s*(mo|mp|mc)\s+(?:(\d+d\d+(?:\s*\+\s*[A-Za-zñ]+)?)\s+)?([\d½]+(?:[,./]\d+)?)\s*Kg\.?$/);
  if (!m) return null;
  return { name: m[1], amount: m[2], unit: m[3], dmg: m[4], weight: m[5] };
}

/** Descripciones «##### Título» de la sección «Descripción del equipo» de AME. */
function ameDescriptions(L, from, to) {
  const out = new Map();
  let key = null;
  let buf = [];
  const flush = () => {
    if (key && buf.length) out.set(key.k, { title: key.title, text: buf.join(" ").replace(/\s+/g, " ").trim() });
    buf = [];
  };
  for (let i = from; i < to; i++) {
    const l = L[i];
    const h = l.match(/^#{4,6}\s+(.+)$/);
    if (h) {
      flush();
      const title = h[1].replace(/\s+/g, " ").trim();
      key = { k: norm(title), title };
      continue;
    }
    if (!l.trim() || /^--\s*page/.test(l)) continue;
    // Rótulos sin ##: línea corta aislada («Barra», «Cerrojo») o «Ma rtillo A diferencia…» con el OCR fundido.
    const inline = l.match(/^(Ma rtillo)\s+(A diferencia.*)$/);
    if (inline) {
      flush();
      key = { k: norm(inline[1]), title: inline[1] };
      buf.push(inline[2]);
      continue;
    }
    if (/^[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ ]{2,28}$/.test(l.trim()) && !/[.,:;]$/.test(l.trim())) {
      flush();
      key = { k: norm(l), title: l.trim() };
      continue;
    }
    if (key) buf.push(l.trim());
  }
  flush();
  return out;
}

export function extractAmeEquipment(L) {
  const mk = idMaker(PREFIX.aventuras);
  const iW = indexOf(L, /^#### A R M AS/);
  const iA = indexOf(L, /^#### ARMADURAS/);
  const iD = indexOf(L, /^##### Descripción del equipo/);
  const iE = indexOf(L, /^#### EQUIPO/);
  const iT = indexOf(L, /^#### T R A N SPO RTE/);
  const iEnd = indexOf(L, /^### Capítulo 4: Combate/);
  if ([iW, iA, iD, iE, iT, iEnd].some((i) => i < 0)) throw new Error("AME: no se localizan las secciones de equipo");

  const desc = ameDescriptions(L, iD, iT);
  const ALIAS = { aceite: "frascodeaceite", botellavinocristal: "botella", odre: "odre" };
  const noteFor = (name) => {
    let n = norm(name.replace(/\([^)]*\)|\*/g, ""));
    n = ALIAS[n] ?? n;
    for (const [k, v] of desc) {
      if (k.length >= 4 && (n === k || n.startsWith(k) || k.startsWith(n) || n.replace(/s$/, "") === k.replace(/s$/, ""))) return v.text;
    }
    return undefined;
  };

  /* ---- armas ---- */
  const weapons = [];
  let lastWeapon = null;
  for (let i = iW + 1; i < iA; i++) {
    const r = parseAmeWeaponRow(L[i]);
    if (!r) continue;
    const name = r.name.replace(/^\|?A RMA\|?/i, "").trim();
    if (/^Flechas|^Virotes|^Dardos/i.test(name)) {
      // La munición se repite junto a cada arma en el OCR: se conserva un único artículo por tipo.
      const ammoName = name.replace(/\s*\(\d+\)\s*/g, (m) => m);
      if (!weapons.some((w) => w.name === ammoName)) {
        weapons.push(
          clean({
            id: mk("weapon", ammoName),
            name: ammoName,
            kind: "weapon",
            category: "municion",
            ...cost(r.amount, r.unit),
            weightKg: kg(r.weight),
            tags: ["municion"],
            notes: /^Flechas/i.test(name) ? "Munición para arcos." : /^Virotes/i.test(name) ? "Munición para ballestas." : undefined,
          }),
        );
      }
      continue;
    }
    lastWeapon = name;
    const ranged = /^(Arco|Ballesta|Cerbatana|Honda|Bumerán|Dardo|Jabalina|Hacha arrojadiza)/i.test(name);
    const tags = [];
    if (ranged) tags.push("distancia");
    if (/dos manos|alabarda|pica|arco|ballesta/i.test(name)) tags.push("2h");
    weapons.push(
      clean({
        id: mk("weapon", name),
        name,
        kind: "weapon",
        category: ranged ? "distancia" : "cuerpo-a-cuerpo",
        ...cost(r.amount, r.unit),
        damage: r.dmg,
        weightKg: kg(r.weight),
        tags: tags.length ? tags : undefined,
        notes: noteFor(name),
      }),
    );
  }

  /* ---- armaduras y escudos ---- */
  const armor = [];
  for (let i = iA + 1; i < iD; i++) {
    const t = L[i].replace(/\s+/g, " ");
    const m = t.match(/^\|\s*(.+?)\s*\|\s*(\d[\d.]*)\s*(mo|mp|mc)\s*\|\s*(-?\d+)\s*\*?\s*\[(\d+)\]\s*\|\s*(\d+)\s*Kg\.?\s*\|/);
    if (!m) continue;
    const [, name, amount, unit, ca, caAsc, w] = m;
    if (/^Barda/i.test(name)) {
      armor.push(
        clean({
          id: mk("gear", name),
          name,
          kind: "gear",
          category: "barda",
          ...cost(amount, unit),
          weightKg: Number(w),
          tags: ["montura"],
          notes: "Armadura para monturas de combate. Otorga a la cabalgadura una CA de 5 [14]. Pesa unos 30 kilos.",
        }),
      );
      continue;
    }
    const isShield = /^Escudo/i.test(name);
    armor.push(
      clean({
        id: mk(isShield ? "shield" : "armor", name),
        name,
        kind: isShield ? "shield" : "armor",
        category: isShield ? "escudo" : "armadura",
        ...cost(amount, unit),
        // acAme: CA descendente (el escudo resta 1 a la CA); acAmeAlt: CA ascendente [entre corchetes].
        acAme: Number(ca),
        acAmeAlt: isShield ? undefined : Number(caAsc),
        weightKg: Number(w),
        notes: isShield ? "Usando un escudo se reduce la clase de armadura en 1." : undefined,
      }),
    );
  }
  armor.push({
    id: mk("armor", "Sin armadura"),
    name: "Sin armadura",
    kind: "armor",
    category: "armadura",
    cost: "0 mo",
    costGold: 0,
    acAme: 9,
    acAmeAlt: 10,
    weightKg: 0,
  });

  /* ---- equipo ---- */
  const gear = [];
  for (let i = iE + 1; i < iT; i++) {
    const t = L[i].replace(/\s+/g, " ");
    const m = t.match(/^\|\s*(.+?)\s*\|\s*(\d[\d.]*)\s*(mo|mp|mc)\.?\s*\|\s*([\d½]+(?:[,./]\d+)?)\s*Kg\.?\s*\|/);
    if (!m) continue;
    let name = m[1].replace(/\s*\*El ajo.*$/, "");
    const ajo = /^Ajo/.test(name);
    gear.push(
      clean({
        id: mk("gear", name),
        name: name.replace(/\*+$/, "").trim(),
        kind: "gear",
        category: "equipo",
        ...cost(m[2], m[3]),
        weightKg: kg(m[4]),
        notes: noteFor(name) ?? (ajo ? "El ajo es excepcionalmente caro en el mundo de la Marca del Este." : undefined),
      }),
    );
  }

  /* ---- transporte (dos listas «Nombre coste» en una sola línea) ---- */
  const transportLines = L.slice(iT, iEnd).filter((l) => /Transporte (terrestre|marítimo)/.test(l));
  for (const l of transportLines) {
    const marine = /marítimo/.test(l);
    const body = l.replace(/<[^>]+>/g, " ").replace(/Transporte (terrestre|marítimo) Coste/, " ");
    const re = /([A-Za-zÁÉÍÓÚÑáéíóúñ ,()]+?)\s+(\d[\d.]*)\s*(mo|mp|mc)\b/g;
    let m;
    while ((m = re.exec(body))) {
      const name = m[1].trim();
      gear.push(
        clean({
          id: mk("gear", name),
          name,
          kind: "gear",
          category: marine ? "transporte-maritimo" : /^(Burro|Caballo|Mula|Perro|Poni)/.test(name) ? "animal" : "transporte-terrestre",
          ...(/^(Burro|Caballo|Mula|Perro|Poni)/.test(name) ? { tags: ["montura"] } : {}),
          ...cost(m[2], m[3]),
          notes: noteFor(name),
        }),
      );
    }
  }
  return { weapons, armor, gear };
}

/* ====================================================================== */
/* CRM                                                                      */
/* ====================================================================== */

const FENCE = /^\s*```\s*$/;

/** Descripciones «Rótulo: texto…» de la sección «descripción del equipo» de CRM. */
function cronicasDescriptions(L, from, to) {
  const out = new Map();
  let key = null;
  let buf = [];
  const flush = () => {
    if (key) out.set(norm(key), buf.join(" ").replace(/\s+/g, " ").replace(/-\s+(?=[a-záéíóúñ])/g, "").trim());
    buf = [];
  };
  for (let i = from; i < to; i++) {
    const l = L[i];
    if (FENCE.test(l) || /^\s*\d{1,3}\s*$/.test(l)) continue;
    const m = l.match(/^([A-Za-zÁÉÍÓÚÑáéíóúñ ,()]{3,40}):\s*(.*)$/);
    if (m && /[A-Z]/.test(m[1].slice(1)) && /^[a-záéíóúñA-Z]/.test(m[1])) {
      // Los rótulos tienen mayúsculas internas (AguA benditA); evita falsos positivos en prosa.
      flush();
      key = m[1].trim();
      buf = [m[2]];
    } else if (key) buf.push(l.trim());
  }
  flush();
  return out;
}

/** Secciones de tablas CRM por su cabecera. */
const CRM_SECTIONS = [
  ["weapons", /^arma\s+coste\s+da[nñ]o/i],
  ["projectiles", /^nombre\s+coste\s+peso/i],
  ["armor", /^armadura\s+coste\s+ca/i],
  ["shields", /^escudo\s+coste\s+ca/i],
  ["helmets", /^yelmo\s+coste\s+ca/i],
  ["gear", /^equipo\s+coste\s+peso/i],
  ["transport", /^elemento\s+coste\s+peso\s+ve\s+notas/i],
  ["services", /^elemento\s+coste\s+peso\s+ve\s*$/i],
];

export function extractCronicasEquipment(L, report = []) {
  const mk = idMaker(PREFIX.cronicas);
  const starts = [];
  for (const [id, re] of CRM_SECTIONS) {
    const i = indexOf(L, re, indexOf(L, /^tAbLAs de eQuipo/i));
    if (i < 0) throw new Error(`CRM: no se localiza la tabla ${id}`);
    starts.push({ id, i });
  }
  // Las descripciones («AguA benditA: …») empiezan tras la última tabla (servicios y vestimenta).
  const iDesc = indexOf(L, /^AguA benditA/, starts[0].i);
  starts.sort((a, b) => a.i - b.i);
  const rows = (id) => {
    const k = starts.findIndex((s) => s.id === id);
    const end = k + 1 < starts.length ? starts[k + 1].i : iDesc;
    // Une las filas partidas en dos líneas dentro de la misma tabla.
    return L.slice(starts[k].i + 1, end)
      .filter((l) => !FENCE.test(l) && l.trim() && !/^\d{1,3}$/.test(l.trim()))
      .map((l) => l.trim());
  };
  const descEnd = indexOf(L, /^\s*(Hospedaje|servicios)/i, iDesc) > 0 ? L.length : L.length;
  const descStart = indexOf(L, /^descripci[oó]n del equipo/i, starts[0].i);
  const descriptions = cronicasDescriptions(L, descStart, Math.min(descStart + 520, descEnd));
  const noteFor = (name) => {
    const n = norm(name.replace(/\([^)]*\)|\*/g, ""));
    for (const [k, v] of descriptions) if (k.length >= 4 && (n === k || n.startsWith(k) || k.startsWith(n))) return v.slice(0, 900);
    return undefined;
  };

  const weapons = [];
  const armor = [];
  const gear = [];
  const seen = (name, row) => report.push(`[crm-equipo] fila no interpretada (${name}): ${row}`);

  // Armas
  for (const row of rows("weapons")) {
    const m = row.match(
      /^(.+?)((?:\s*\([a-z0-9]\))*)\*?\s+(\d[\d.]*)\s*(mo|mp|mc)\s+(\d+d\d+(?:\/\d+d\d+)?)\s+(–|[\d,]+\s*kilos?)\s+(\d+)\s+(–|\d+\s*metros?)$/,
    );
    if (!m) {
      if (/\d\s*(mo|mp)/.test(row) && !/^\(/.test(row)) seen("arma", row);
      continue;
    }
    const [, name, flags, amount, unit, dmg, w, ve, rng] = m;
    const [d1, d2] = dmg.split("/");
    const tags = [];
    if (/\(1\)/.test(flags)) tags.push("versatil");
    if (/\(2\)/.test(flags)) tags.push("2h");
    if (/\(a\)/.test(flags)) tags.push("asta");
    if (/\(m\)/.test(flags)) tags.push("caballeria");
    const rangeM = rng === "–" ? undefined : parseFloat(rng);
    weapons.push(
      clean({
        id: mk("weapon", name),
        name: name.trim(),
        kind: "weapon",
        category: rangeM ? "distancia" : "cuerpo-a-cuerpo",
        ...cost(amount, unit),
        damage: d1,
        damageTwoHands: d2,
        weightKg: kg(w),
        encumbrance: Number(ve),
        rangeM,
        tags: tags.length ? tags : undefined,
        notes:
          /Ballesta de repetición/.test(name)
            ? "Artefacto ingenioso de los tiradores dragón del ejército de Kang, diseñado en Losang por ingenieros enanos del Reino del Este. Cargador de seis virotes: dispara seis asaltos seguidos sin recargar. Costosa y muy rara."
            : undefined,
      }),
    );
  }
  // Proyectiles
  for (const row of rows("projectiles")) {
    const m = row.match(/^(.+?)\s+(\d[\d.]*)\s*(mo|mp|mc)\s+(–|[\d,]+\s*kilos?)\s+(\d+)\s+(.+)$/);
    if (!m) continue;
    weapons.push(
      clean({
        id: mk("weapon", m[1]),
        name: m[1].trim(),
        kind: "weapon",
        category: "municion",
        ...cost(m[2], m[3]),
        weightKg: kg(m[4]),
        encumbrance: Number(m[5]),
        tags: ["municion"],
        notes: m[6].trim(),
      }),
    );
  }
  // Armaduras
  for (const row of rows("armor")) {
    const m = row.match(/^(.+?)(\*?)\s+(\d[\d.]*)\s*(mo|mp|mc)\s+\+(\d+)\s+([\d,]+)\s*kilos?\s+(\d+)$/);
    if (!m) continue;
    armor.push(
      clean({
        id: mk("armor", m[1]),
        name: m[1].trim(),
        kind: "armor",
        category: "armadura",
        ...cost(m[3], m[4]),
        acBonus: Number(m[5]),
        weightKg: kg(m[6]),
        encumbrance: Number(m[7]),
        notes: m[2]
          ? "Incluye yelmo sin coste adicional (cofia de cuero con la cota de escamas, cofia de mallas con la cota de mallas, yelmo con la armadura de placas y mallas, yelmo completo con la armadura completa)."
          : undefined,
      }),
    );
  }
  // Escudos
  for (const row of rows("shields")) {
    const m = row.match(/^(.+?)\s+(\d[\d.]*)\s*(mo|mp|mc)\s+\+(\d+)\s+(\d+|todos)\s+([\d,]+)\s*kilos?\s+(\d+)$/);
    if (!m) continue;
    armor.push(
      clean({
        id: mk("shield", m[1]),
        name: m[1].trim(),
        kind: "shield",
        category: "escudo",
        ...cost(m[2], m[3]),
        acBonus: Number(m[4]),
        attackers: m[5],
        weightKg: kg(m[6]),
        encumbrance: Number(m[7]),
        notes: "«Atacantes» = contra cuántos contrincantes diferentes protege durante un mismo asalto.",
      }),
    );
  }
  // Yelmos (el bonus sólo cuenta contra golpes a la cabeza: `acBonusHead`, no `acBonus`)
  for (const row of rows("helmets")) {
    const m = row.match(/^(.+?)\s+(\d[\d.]*)\s*(mo|mp|mc)\s+\+(\d+)\s+([\d,]+)\s*kilos?\s+(\d+)$/);
    if (!m) continue;
    armor.push(
      clean({
        id: mk("armor", m[1]),
        name: m[1].trim(),
        kind: "armor",
        category: "yelmo",
        ...cost(m[2], m[3]),
        acBonusHead: Number(m[4]),
        weightKg: kg(m[5]),
        encumbrance: Number(m[6]),
        tags: ["yelmo"],
        notes: "El bonus de CA sólo se aplica contra golpes dirigidos a la cabeza. Sólo suma VE si se carga sin llevarlo puesto.",
      }),
    );
  }
  // Equipo
  for (const row of rows("gear")) {
    const m = row.match(/^(.+?)\s+(\d[\d.]*)\s*(mo|mp|mc)\s+(–|[\d,]+\s*kilos?)\s+(–|\d+)\s+(–|\d+)$/);
    if (!m) {
      if (/\d\s*(mo|mp|mc)\b/.test(row)) seen("equipo", row);
      continue;
    }
    gear.push(
      clean({
        id: mk("gear", m[1]),
        name: m[1].trim(),
        kind: "gear",
        category: "equipo",
        ...cost(m[2], m[3]),
        weightKg: kg(m[4]),
        encumbrance: m[5] === "–" ? undefined : Number(m[5]),
        capacity: m[6] === "–" ? undefined : Number(m[6]),
        notes: noteFor(m[1]),
      }),
    );
  }
  // Animales y transporte
  for (const row of rows("transport")) {
    const m = row.match(/^(.+?)(\*?)\s+(\d[\d.]*)\s*(mo|mp|mc)\s+(–|[\d,]+\s*kilos?)\s+(–|\d+)\s+(.+)$/);
    if (!m) {
      if (/\d\s*(mo|mp|mc)\b/.test(row)) seen("transporte", row);
      continue;
    }
    const animal = /^(Burro|Caballo|Mula|Perro|Poni)/.test(m[1]);
    const boat = /^(Balsa|Barcaza|Barco|Bote|Canoa|Galera)/.test(m[1]);
    gear.push(
      clean({
        id: mk("gear", m[1]),
        name: m[1].trim(),
        kind: "gear",
        category: animal ? "animal" : boat ? "transporte-maritimo" : "transporte-terrestre",
        ...cost(m[3], m[4]),
        weightKg: kg(m[5]),
        encumbrance: m[6] === "–" ? undefined : Number(m[6]),
        tags: animal ? ["montura"] : undefined,
        notes: [m[7].trim(), noteFor(m[1])].filter(Boolean).join(" — "),
      }),
    );
  }
  // Servicios y vestimenta
  for (const row of rows("services")) {
    const m = row.match(/^(.+?)\s+(\d[\d.]*)\s*(mo|mp|mc)(?:\s+(–|[\d,]+\s*kilos?)\s+(–|\d+))?$/);
    if (!m) continue;
    gear.push(
      clean({
        id: mk("gear", m[1].replace(/común\.\s/, "común, ")),
        name: m[1].replace(/común\.\s/, "común, ").trim(),
        kind: "gear",
        category: /^Muda/.test(m[1]) ? "vestimenta" : "servicio",
        ...cost(m[2], m[3]),
        weightKg: kg(m[4]),
        encumbrance: !m[5] || m[5] === "–" ? undefined : Number(m[5]),
      }),
    );
  }
  return { weapons, armor, gear };
}
