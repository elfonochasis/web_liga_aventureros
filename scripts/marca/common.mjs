/**
 * Utilidades compartidas por los extractores de catálogos de La Marca del Este.
 *
 * - Resolución de las rutas de las fuentes markdown (variables de entorno o
 *   carpeta de adjuntos de Cursor).
 * - Normalización de texto, slugs y limpieza de ruido OCR (guiones de salto de
 *   línea, números de página, fences ```).
 * - Reconstrucción de rótulos con letras separadas por el OCR ("Ala r ma" → "Alarma")
 *   mediante segmentación contra un vocabulario construido con los propios libros.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const DEFAULT_ATTACH = path.join(
  process.env.USERPROFILE || process.env.HOME || "",
  ".cursor/projects/c-Users-elfon-Documents-Proyecto-Liga-Aventureros-web-liga-aventureros/attachments/7bd75869-0a29-4189-a1c8-c6dff0f1bd88",
);

/** Carpeta con los markdown fuente. Sobrescribible con MARCA_SOURCES. */
export const SOURCES_DIR = process.env.MARCA_SOURCES || DEFAULT_ATTACH;

/** Lee un markdown fuente como array de líneas (índice 0 = línea 1). */
export function readLines(file) {
  const p = path.join(SOURCES_DIR, file);
  if (!fs.existsSync(p)) throw new Error(`No existe la fuente: ${p} (usa MARCA_SOURCES)`);
  return fs.readFileSync(p, "utf8").split(/\r?\n/);
}

export function readAmeLines() {
  return readLines("caja_roja.pdf.md");
}

export function readCronicasLines() {
  const full = path.join(SOURCES_DIR, "Cronicasdelamarca.md");
  return readLines(fs.existsSync(full) ? "Cronicasdelamarca.md" : "Cronicasdelamarca_compressed.md");
}

/** Escribe un catálogo JSON dentro de lib/rules/<sys>/catalogs. */
export function writeCatalog(systemDir, name, data) {
  const dir = path.join(ROOT, "lib", "rules", systemDir, "catalogs");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(data, null, 2) + "\n", "utf8");
}

/** Letras minúsculas sin tildes ni espacios: clave para comparar textos con OCR roto. */
export function norm(s) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const STOP = new Set(["de", "del", "la", "el", "los", "las", "para", "con", "y", "en", "a", "al", "o", "por", "un", "una"]);

/** Slug; con `dropStop` elimina preposiciones/artículos (p. ej. "cota-mallas"). */
export function slug(s, dropStop = false) {
  let parts = s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/);
  if (dropStop) {
    const kept = parts.filter((w) => !STOP.has(w));
    if (kept.length) parts = kept;
  }
  return parts.join("-");
}

/** Primera letra en mayúscula respetando numerales romanos (I, II, III…). */
export function capitalize(s) {
  const t = s.trim().replace(/\s+/g, " ");
  const withRoman = t.replace(/\b(i{1,3}|iv|v|vi{1,3}|ix|x)\b$/i, (m) => m.toUpperCase());
  return withRoman.charAt(0).toUpperCase() + withRoman.slice(1);
}

/** Ids de cada sistema. */
export const PREFIX = { aventuras: "ame", cronicas: "crm" };

const FENCE = /^\s*```\s*$/;
const PAGE_MARK = /^\s*--\s*page\s+\d+\s*--\s*$/i;

/** ¿Línea de ruido (fence, número de página, marca de página, letra capital suelta)? */
export function isNoiseLine(line) {
  const t = line.trim();
  return !t || FENCE.test(line) || PAGE_MARK.test(line) || /^\d{1,3}$/.test(t);
}

/**
 * Une líneas de un párrafo OCR: repara guiones de salto de línea, elimina fences y
 * números de página y conserva saltos de párrafo (línea corta que cierra frase) y viñetas.
 */
export function joinParagraphs(lines, { wrap = 52 } = {}) {
  const out = [];
  let cur = "";
  const flush = () => {
    if (cur.trim()) out.push(cur.trim());
    cur = "";
  };
  for (const raw of lines) {
    if (isNoiseLine(raw)) continue;
    const line = raw.replace(/```/g, "").replace(/\*\*/g, "").trim();
    if (!line) continue;
    if (/^[•\u2022]\s*/.test(line) || /^-\s+\S/.test(line)) flush();
    if (cur.endsWith("-") && /^[a-záéíóúñü]/.test(line) && /[a-záéíóúñü]-$/.test(cur)) cur = cur.slice(0, -1) + line;
    else cur = cur ? `${cur} ${line}` : line;
    if (line.length < wrap && /[.:?!)”"]$/.test(line)) flush();
  }
  flush();
  return out.join("\n\n").replace(/[ \t]+/g, " ").trim();
}

/* ------------------------------------------------------------------ */
/* Vocabulario y segmentación de rótulos con letras separadas por OCR   */
/* ------------------------------------------------------------------ */

let VOCAB = null;

/** Vocabulario {norm → {word, freq}} a partir de ambos libros. */
export function buildVocab(lineSets) {
  const freq = new Map();
  const best = new Map();
  for (const lines of lineSets) {
    for (const l of lines) {
      for (const w of l.match(/[A-Za-zÁÉÍÓÚÑÜáéíóúñü]{2,}/g) || []) {
        const lw = w.toLowerCase();
        const n = norm(lw);
        freq.set(n, (freq.get(n) || 0) + 1);
        const b = best.get(n) || new Map();
        b.set(lw, (b.get(lw) || 0) + 1);
        best.set(n, b);
      }
    }
  }
  VOCAB = new Map();
  for (const [n, f] of freq) {
    const b = best.get(n);
    const word = [...b.entries()].sort((a, c) => c[1] - a[1])[0][0];
    VOCAB.set(n, { word, freq: f });
  }
  return VOCAB;
}

/** Segmenta una cadena sin espacios en palabras del vocabulario (programación dinámica). */
export function segment(letters) {
  const n = letters.length;
  const best = Array(n + 1).fill(null);
  best[0] = { cost: 0, prev: -1 };
  for (let i = 0; i < n; i++) {
    if (!best[i]) continue;
    for (let j = i + 1; j <= Math.min(n, i + 18); j++) {
      const w = letters.slice(i, j);
      const v = VOCAB.get(w);
      let cost;
      if (v && (w.length > 2 || v.freq > 40)) cost = 1 / Math.log2(v.freq + 2) + 0.2;
      else if (j - i === 1) cost = 6;
      else continue;
      const total = best[i].cost + cost;
      if (!best[j] || total < best[j].cost) best[j] = { cost: total, prev: i };
    }
  }
  if (!best[n]) return null;
  const words = [];
  for (let k = n; k > 0; k = best[k].prev) words.unshift(letters.slice(best[k].prev, k));
  return words;
}

/**
 * Normaliza un rótulo OCR: si algún token no pertenece al vocabulario, descarta los
 * espacios y vuelve a segmentar. Restaura tildes con la forma más frecuente en el libro.
 */
export function cleanHeading(raw) {
  let t = raw
    .replace(/^#+\s*/, "")
    .replace(/\*\*/g, "")
    .replace(/[|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const tokens = t.split(" ");
  const suspicious = tokens.some((tok) => {
    const n = norm(tok);
    if (!n) return false;
    if (tok.length === 1 && !/^[aoyAOY]$/.test(tok)) return true;
    const v = VOCAB?.get(n);
    return !v || (v.freq < 2 && !/^[A-ZÁÉÍÓÚÑ]/.test(tok));
  });
  if (suspicious && VOCAB) {
    const letters = norm(t);
    const seg = letters && segment(letters);
    if (seg) t = seg.map((w) => VOCAB.get(w)?.word ?? w).join(" ");
  }
  return capitalize(t);
}
