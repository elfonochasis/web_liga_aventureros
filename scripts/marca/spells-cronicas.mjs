/**
 * Extractor de conjuros de «Crónicas de la Marca del Este» (capítulo 8, orden alfabético).
 *
 * El markdown es limpio: cada conjuro tiene una cabecera
 *     Nombre (clase nivel N[, clase nivel N]*)
 * (a veces partida en varias líneas y envuelta en fences ```), seguida de la línea
 * de estadísticas `tl: … AlCAnCe: … CoMponentes: …` / `duraCión: … ts: … rC: …`.
 * Se ancla en la línea `tl:`, se reconstruye la cabecera hacia atrás y el cuerpo
 * llega hasta la cabecera del siguiente conjuro.
 */
import { PREFIX, capitalize, isNoiseLine, joinParagraphs, slug } from "./common.mjs";

const FENCE = /^\s*```\s*$/;
const CLASS_ID = {
  mago: "mago",
  "clérigo": "clerigo",
  clerigo: "clerigo",
  druida: "druida",
  ilusionista: "ilusionista",
};

/** Las cabeceras en minúsculas pierden los nombres propios; los restituye. */
const PROPER = ["Nébula", "Nefertiri", "Dejavú", "Silas", "Fistan", "Karkemish"];
function fixProperNouns(name) {
  return PROPER.reduce((acc, p) => acc.replace(new RegExp(`\\b${p}\\b`, "i"), p), name);
}

const bal = (s) => (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length;
const skipBack = (L, k) => {
  while (k >= 0 && (FENCE.test(L[k]) || !L[k].trim())) k--;
  return k;
};

/** Reconstruye la cabecera que precede a la línea `tl:` (índice a). */
function readHeader(L, a) {
  let j = skipBack(L, a - 1);
  let hdr = L[j].trim();
  let first = j;
  let guard = 0;
  while ((bal(hdr) !== 0 || /^\(/.test(hdr) || !/\)\s*$/.test(hdr)) && guard++ < 4) {
    first = skipBack(L, first - 1);
    hdr = `${L[first].trim()} ${hdr}`;
  }
  // Nombre partido en dos líneas: "Crecimiento vegetal/decrecimiento" + "vegetal (druida nivel 3)"
  const prev = skipBack(L, first - 1);
  if (prev >= 0 && /\/[^.]{0,40}$/.test(L[prev].trim()) && L[prev].trim().length < 70 && !/[.:)]$/.test(L[prev].trim())) {
    first = prev;
    hdr = `${L[prev].trim()} ${hdr}`;
  }
  return { hdr: hdr.replace(/\s+/g, " "), first };
}

function parseHeader(hdr) {
  const m = hdr.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
  if (!m) return null;
  const levels = {};
  for (const part of m[2].split(",")) {
    const pm = part.trim().match(/^([A-Za-zÁÉÍÓÚáéíóúñ]+)\s+(?:nivel\s+)?(\d+)$/i);
    if (!pm) continue;
    const id = CLASS_ID[pm[1].toLowerCase()];
    if (id) levels[id] = Number(pm[2]);
  }
  return { name: m[1].trim(), levels };
}

function parseStats(text) {
  const g = (re) => (text.match(re) || [])[1]?.trim();
  return {
    castingTime: g(/tl\s*:\s*(.*?)\s+al\s?c\s?an\s?c\s?e\s*:/i),
    range: g(/al\s?c\s?an\s?c\s?e\s*:\s*(.*?)\s+co\s?mponentes\s*:/i),
    components: g(/componentes\s*:\s*(.*?)\s+(?:duraci[oó]n\s*:|$)/i),
    duration: g(/duraci[oó]n\s*:\s*(.*?)\s+ts\s*:/i),
    save: g(/\bts\s*:\s*(.*?)\s+rc\s*:/i),
    resistance: g(/\brc\s*:\s*(.*)$/i),
  };
}

/** Devuelve los conjuros de Crónicas (una entrada por conjuro del libro). */
export function extractCronicasSpells(L) {
  const anchors = [];
  L.forEach((l, i) => {
    if (/^\s*tl\s*:/i.test(l)) anchors.push(i);
  });
  const entries = anchors.map((a) => ({ a, ...readHeader(L, a) }));
  const spells = [];
  const used = new Set();

  entries.forEach((e, idx) => {
    const parsed = parseHeader(e.hdr);
    if (!parsed || !Object.keys(parsed.levels).length) {
      console.warn(`[crm-spells] cabecera no interpretada (línea ${e.a + 1}): ${e.hdr}`);
      return;
    }
    // Línea de estadísticas (1–2 líneas) → duración en la siguiente línea no vacía.
    let k = e.a;
    let stats = L[k].trim();
    let nxt = k + 1;
    while (nxt < L.length && (FENCE.test(L[nxt]) || !L[nxt].trim())) nxt++;
    if (/^\s*duraci[oó]n\s*:/i.test(L[nxt] ?? "")) {
      // La duración puede partirse en 2–3 líneas hasta cerrar con `rC: …`.
      let guard = 0;
      while (guard++ < 3 && nxt < L.length && !/\brc\s*:\s*\S/i.test(stats)) {
        if (!FENCE.test(L[nxt]) && L[nxt].trim()) stats += ` ${L[nxt].trim()}`;
        k = nxt;
        nxt++;
      }
    }
    const bodyStart = k + 1;
    const bodyEnd = idx + 1 < entries.length ? entries[idx + 1].first : L.length;
    let body = L.slice(bodyStart, bodyEnd);
    if (idx + 1 === entries.length) {
      // Último conjuro: cortar en el primer número de página (empieza el capítulo siguiente).
      const cut = body.findIndex((l) => /^\d{1,3}$/.test(l.trim()));
      if (cut >= 0) body = body.slice(0, cut);
    }
    // Quita rótulos de letra capital sueltos (A, B, C…) y cabeceras de página.
    body = body.filter((l) => !/^[A-ZÑ]$/.test(l.trim()) && !/^\s*CApÍtuLo|conjuRos poR|oRden ALFAb/i.test(l));
    const description = joinParagraphs(body);

    const lists = Object.keys(parsed.levels);
    const level = Math.min(...Object.values(parsed.levels));
    const name = fixProperNouns(capitalize(parsed.name));
    let id = `${PREFIX.cronicas}-spell-${slug(name)}`;
    if (used.has(id)) id = `${id}-n${level}`;
    used.add(id);
    const st = parseStats(stats);
    spells.push({
      id,
      name,
      level,
      lists,
      levels: parsed.levels,
      castingTime: st.castingTime,
      range: st.range,
      components: st.components,
      duration: st.duration,
      save: st.save,
      resistance: st.resistance,
      description,
    });
  });
  return spells.sort((x, y) => x.level - y.level || x.name.localeCompare(y.name, "es"));
}

export { isNoiseLine };
