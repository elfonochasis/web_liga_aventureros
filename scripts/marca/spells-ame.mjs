/**
 * Extractor de conjuros de «Aventuras en la Marca del Este» (Caja Roja, capítulo 5).
 *
 * El PDF original está maqueteado a dos columnas y el OCR mezcla columnas, parte
 * rótulos en letras sueltas ("Ala r ma"), pierde títulos de nivel y funde estadísticas
 * de conjuros vecinos en tablas. Estrategia (híbrida):
 *   1. El capítulo se divide en secciones (lista + nivel) con límites de línea fijos
 *      (SECTIONS), verificados contra el texto de cada rótulo de nivel.
 *   2. Anclas de conjuro = (a) rótulos `#####` y (b) la línea inmediatamente anterior
 *      a una línea de estadísticas (Alcance/Duración y variantes OCR). Se deduplican.
 *   3. Los nombres se reparan con `cleanHeading` (segmentación con el vocabulario de
 *      los libros) + NAME_FIXES (casos que el OCR rompe de forma irrecuperable).
 *   4. Los conjuros cuyo texto quedó entrelazado entre columnas se reconstruyen a
 *      mano en `MANUAL_SPELLS` (nombre, rango, duración, descripción), citando la línea
 *      del markdown. Siempre prevalecen sobre la extracción automática.
 *   5. El cuerpo va desde el ancla hasta la siguiente; se limpian tablas y restos
 *      «Alcance/Duración».
 */
import { PREFIX, cleanHeading, joinParagraphs, norm, slug } from "./common.mjs";
import { NAME_FIXES, DROP_ANCHORS, DROP_NAMES, STAT_OVERRIDES, SECTIONS } from "./spells-ame-data.mjs";
import { MANUAL_SPELLS } from "./spells-ame-manual.mjs";

export { SECTIONS };

const PROPER = ["Nébula", "Nefertiri", "Fistan", "Karkemish", "Usher", "Steinkel", "Nomolos", "Kurgus", "Takhsi", "Sitandras"];
const fixProper = (n) => PROPER.reduce((a, p) => a.replace(new RegExp(`\\b${p}\\b`, "i"), p), n);

/** Línea de estadísticas del conjuro (incluye variantes OCR de «Alcance»). */
const MARK =
  /A?\s?l?\s?c\s?a\s?n\s?c\s?e\s*(\*\*)?\s*:|\*{0,2}\s*l?cance\s+u?raci[oó]n|\*\*A\*\*\s*:|\*\*\s*A\s?lcance|^\|?\s*A\s*\|\s*:/i;
const STATS_FULL = /(?:A\s?l?\s?cance|\*\*A\*\*)\s*\**\s*:\s*(.{1,70}?)\s*\**\s*(?:D\s?u?\s?raci[oó]n(?:\s+y\s+efecto)?|\*\*D\*\*)\s*\**\s*:\s*(.{1,80}?)(?=\s*(?:\*\*|[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+\s+[a-záéíóúñ]+\s+[a-záéíóúñ]+)|\s*$)/;

const isLevelHeading = (t) => /^#*\s*conjuros\s+d\s?e\s+(mago|cl[ée]rigo|druida)/i.test(t.replace(/\*\*/g, "").trim());
const isHeadingLine = (t) => /^#{3,6}\s+\S/.test(t) && !isLevelHeading(t);
const isStatsFragmentLine = (t) => /^[|*\s]*l?cance\s*u?raci[oó]n[|*\s]*$/i.test(t);

/** ¿Parece un nombre de conjuro (y no prosa, tabla o marca de página)? */
function looksLikeName(t) {
  const s = t.replace(/^#+\s*/, "").replace(/\*\*/g, "").trim();
  if (!s || s.length > 60 || s.length < 2) return false;
  if (/^[|\-—]|--\s*page|^\d+$/.test(s) || s.includes("|")) return false;
  if (/[.,;:]$/.test(s) || /\.\s/.test(s) || /alcance|duraci[oó]n/i.test(s)) return false;
  if (isLevelHeading(s)) return false;
  return /[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(s) && s.split(/\s+/).length <= 16;
}

/** Limpia una línea de cuerpo: quita celdas de estadísticas de tabla y restos «Alcance/Duración». */
function cleanBodyLine(l) {
  let t = l.replace(/^#+\s*/, "");
  if (t.includes("|")) {
    t = t
      .split("|")
      .map((c) => c.trim())
      .filter((c) => c && !/^(A|D|A D|D A|[:*]+|l?cance\s*u?raci[oó]n)$/i.test(c) && !/^:\s*.{0,45}$/.test(c))
      .map((c) => c.replace(/^[AD]\s+(?=[A-ZÁÉÍÓÚÑ][a-záéíóúñ])/, ""))
      .join(" ");
  }
  return t
    .replace(/\*\*\s*A\s?l?cance\s*\*\*\s*:?\s*[^*]{0,50}?(?=\*\*|$)/gi, " ")
    .replace(/\*\*\s*Duraci[oó]n\s*\*\*\s*:?\s*[^*]{0,60}$/gi, " ")
    .replace(/\*\*/g, "")
    .replace(/\blcance\b|\buración\b/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function bodyLines(L, from, to) {
  return L.slice(from, to)
    .filter((l) => !/^\s*\|?\s*-{3,}/.test(l) && !isLevelHeading(l) && !isStatsFragmentLine(l) && !/^\s*--\s*page/.test(l))
    .map(cleanBodyLine)
    .filter(Boolean);
}

/** Rango y duración a partir de las 4 primeras líneas tras el rótulo. */
function parseRangeDuration(lines) {
  for (const raw of lines) {
    const text = raw.replace(/\|/g, " ").replace(/\s+/g, " ");
    const m = text.match(STATS_FULL);
    if (m) return { range: m[1].replace(/\*+/g, "").trim(), duration: m[2].replace(/\*+/g, "").trim() };
  }
  return {};
}

/** Quita restos «A : 80 metros D : 4d4 turnos» al inicio de la descripción (celdas de tabla fundidas). */
const stripStatPrefix = (t) =>
  t.replace(/^\s*A\s*:\s*.{1,50}?\s+D\s*:\s*.{1,50}?\s+(?=(?:Este|Esta|El|La|Los|Las|Con|Mediante|Gracias|Cuando|Una|Al|Por|Para|Mientras)\b)/, "");

const resolveName = (raw) => {
  const cleaned = fixProper(cleanHeading(raw));
  return NAME_FIXES[norm(cleaned)] ?? cleaned;
};

/**
 * Devuelve conjuros AME. `opts.debug` devuelve además los candidatos sin resolver.
 * @param {string[]} L líneas de caja_roja.pdf.md
 */
export function extractAmeSpells(L, opts = {}) {
  const raw = [];
  const unresolved = [];
  for (const [list, level, start, end] of SECTIONS) {
    const s = start - 1;
    const e = Math.min(end - 1, L.length);
    const byLine = new Map();
    for (let i = s; i < e; i++) {
      if (isHeadingLine(L[i]) && looksLikeName(L[i]) && !byLine.has(i)) {
        byLine.set(i, { nameRaw: L[i], nameLine: i });
        continue;
      }
      if (!MARK.test(L[i])) continue;
      const pre = L[i].split(MARK)[0].trim().replace(/\*\*/g, "");
      let nameRaw = null;
      let nameLine = i;
      if (pre && looksLikeName(pre)) nameRaw = pre;
      else {
        let j = i - 1;
        while (j >= s && (!L[j].trim() || isStatsFragmentLine(L[j]))) j--;
        if (j >= s && looksLikeName(L[j])) {
          nameRaw = L[j];
          nameLine = j;
        }
      }
      if (!nameRaw) {
        unresolved.push({ list, level, line: i + 1, text: L[i].slice(0, 80) });
        continue;
      }
      if (!byLine.has(nameLine)) byLine.set(nameLine, { nameRaw, nameLine });
    }
    const anchors = [...byLine.values()].sort((a, b) => a.nameLine - b.nameLine);
    anchors.forEach((a, idx) => {
      const bodyEnd = idx + 1 < anchors.length ? anchors[idx + 1].nameLine : e;
      const statStart = a.nameLine;
      raw.push({
        list,
        level,
        name: resolveName(a.nameRaw),
        nameRaw: a.nameRaw.trim(),
        line: a.nameLine + 1,
        statLines: L.slice(statStart, Math.min(statStart + 6, bodyEnd)),
        body: bodyLines(L, a.nameLine + 1, bodyEnd),
      });
    });
  }
  if (opts.debug) return { raw, unresolved };

  const spells = new Map();
  const put = (r) => {
    const key = norm(r.name);
    let rd = r.range !== undefined || r.duration !== undefined ? { range: r.range, duration: r.duration } : parseRangeDuration(r.statLines);
    const ov = STAT_OVERRIDES[norm(r.name)];
    if (!rd.range && ov) rd = { range: ov[0], duration: ov[1] };
    const description = r.description ?? stripStatPrefix(joinParagraphs(r.body).slice(0, 6000));
    const prev = spells.get(key);
    if (!prev) {
      spells.set(key, {
        id: `${PREFIX.aventuras}-spell-${slug(r.name)}`,
        name: r.name,
        level: r.level,
        lists: [r.list],
        levels: { [r.list]: r.level },
        range: rd.range,
        duration: rd.duration,
        description,
        _variants: [],
      });
      return;
    }
    if (!prev.lists.includes(r.list)) prev.lists.push(r.list);
    prev.levels[r.list] = Math.min(prev.levels[r.list] ?? 99, r.level);
    prev.level = Math.min(prev.level, r.level);
    if (description && description !== prev.description) prev._variants.push({ list: r.list, level: r.level, range: rd.range, duration: rd.duration, description });
    if (description.length > prev.description.length * 1.5) {
      prev.description = description;
      prev.range = rd.range ?? prev.range;
      prev.duration = rd.duration ?? prev.duration;
    }
  };

  const manualKeys = new Set(MANUAL_SPELLS.map((m) => `${m.list}:${norm(m.name)}`));
  for (const r of raw) {
    if (DROP_ANCHORS.has(`${r.list}:${r.level}:${r.line}`)) continue;
    if (manualKeys.has(`${r.list}:${norm(r.name)}`)) continue;
    if (/^l?cance/i.test(r.name) || DROP_NAMES.has(norm(r.name))) continue;
    put(r);
  }
  for (const m of MANUAL_SPELLS) put(m);

  return [...spells.values()]
    .map(({ _variants, ...s }) => {
      const v = _variants.filter((x) => x.description && x.description.length > 40);
      return v.length ? { ...s, variants: v } : s;
    })
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, "es"));
}
