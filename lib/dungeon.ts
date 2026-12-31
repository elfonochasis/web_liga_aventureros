/**
 * Generador de mazmorras propio de la Liga: salas rectangulares unidas por pasillos rectos,
 * colgadas en árbol desde la entrada, con algún atajo. La misma semilla da siempre el mismo plano.
 * Sin dependencias: lo usan los planos del servidor y los tests.
 */

export type Dir = "N" | "S" | "E" | "W";
export type Shape = "wide" | "tall" | "square";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlacedRoom extends Rect {
  index: number;
  parent: number | null;
}

export interface Corridor extends Rect {
  from: number;
  to: number;
  /** Puerta en el muro de la sala de llegada: punto medio del hueco (en casillas) y muro en que está. */
  door: { x: number; y: number; dir: Dir };
}

export interface DungeonLayout {
  rooms: PlacedRoom[];
  corridors: Corridor[];
  bounds: Rect;
}

/** mulberry32: pseudoaleatorio pequeño y repetible. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Semilla estable a partir de un texto. */
export function seedFrom(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const overlaps = (a: Rect, b: Rect, gap: number) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/** Pesos de dirección según el hueco donde va el plano: banda ancha, columna o bloque. */
const DIR_WEIGHTS: Record<Shape, Record<Dir, number>> = {
  wide: { E: 5, W: 3, N: 1, S: 1 },
  tall: { S: 5, N: 1, E: 1.4, W: 1.4 },
  square: { E: 2, S: 2, W: 1.4, N: 1.4 },
};

function pickDir(r: () => number, shape: Shape, tried: Set<Dir>): Dir | null {
  const opts = (Object.entries(DIR_WEIGHTS[shape]) as [Dir, number][]).filter(([d]) => !tried.has(d));
  if (!opts.length) return null;
  let t = r() * opts.reduce((s, [, w]) => s + w, 0);
  for (const [d, w] of opts) if ((t -= w) <= 0) return d;
  return opts[opts.length - 1][0];
}

/**
 * Coloca `count` salas: cada una cuelga de una anterior por un pasillo recto.
 * `maxSpan` limita el alto (banda ancha) o el ancho (columna) en casillas.
 */
export function layoutDungeon(count: number, seed: number, shape: Shape = "wide", maxSpan = 14): DungeonLayout {
  const r = rng(seed);
  const rooms: PlacedRoom[] = [];
  const corridors: Corridor[] = [];
  const free = (rect: Rect) =>
    rooms.every((o) => !overlaps(rect, o, 1)) && corridors.every((c) => !overlaps(rect, c, 0));
  const withinSpan = (rect: Rect) => {
    const ys = [...rooms.map((o) => [o.y, o.y + o.h]).flat(), rect.y, rect.y + rect.h];
    const xs = [...rooms.map((o) => [o.x, o.x + o.w]).flat(), rect.x, rect.x + rect.w];
    if (shape === "wide") return Math.max(...ys) - Math.min(...ys) <= maxSpan;
    if (shape === "tall") return Math.max(...xs) - Math.min(...xs) <= maxSpan;
    return true;
  };

  for (let i = 0; i < count; i++) {
    const w = 3 + Math.floor(r() * 4);
    const h = 3 + Math.floor(r() * 3);
    if (i === 0) {
      rooms.push({ index: 0, parent: null, x: 0, y: 0, w: Math.max(w, 4), h: Math.max(h, 4) });
      continue;
    }
    let placed = false;
    for (let attempt = 0; attempt < 150 && !placed; attempt++) {
      // Preferencia por las últimas salas: el plano avanza en vez de amontonarse en la entrada.
      const back = Math.min(rooms.length - 1, Math.floor(Math.pow(r(), 2) * rooms.length));
      const parent = rooms[rooms.length - 1 - back];
      const tried = new Set<Dir>();
      for (let d = pickDir(r, shape, tried); d && !placed; tried.add(d), d = pickDir(r, shape, tried)) {
        const len = 1 + Math.floor(r() * 3) + (attempt > 80 ? 2 : 0);
        let room: Rect, cor: Rect, door: Corridor["door"];
        if (d === "E" || d === "W") {
          const cy = parent.y + 1 + Math.floor(r() * Math.max(1, parent.h - 2));
          const x = d === "E" ? parent.x + parent.w + len : parent.x - len - w;
          const y = cy - 1 - Math.floor(r() * Math.max(1, h - 2));
          room = { x, y, w, h };
          cor = { x: d === "E" ? parent.x + parent.w : x + w, y: cy, w: len, h: 1 };
          door = { x: d === "E" ? x : x + w, y: cy + 0.5, dir: d === "E" ? "W" : "E" };
        } else {
          const cx = parent.x + 1 + Math.floor(r() * Math.max(1, parent.w - 2));
          const y = d === "S" ? parent.y + parent.h + len : parent.y - len - h;
          const x = cx - 1 - Math.floor(r() * Math.max(1, w - 2));
          room = { x, y, w, h };
          cor = { x: cx, y: d === "S" ? parent.y + parent.h : y + h, w: 1, h: len };
          door = { x: cx + 0.5, y: d === "S" ? y : y + h, dir: d === "S" ? "N" : "S" };
        }
        const corOk =
          rooms.every((o) => o === parent || !overlaps(cor, o, 0)) && corridors.every((c) => !overlaps(cor, c, 0));
        if (free(room) && corOk && withinSpan(room)) {
          rooms.push({ index: i, parent: parent.index, ...room });
          corridors.push({ ...cor, from: parent.index, to: i, door });
          placed = true;
        }
      }
    }
    if (!placed) break; // shortcut: si el hueco se llena, el plano se queda con las salas que caben.
  }

  const all = [...rooms, ...corridors];
  const minX = Math.min(...all.map((o) => o.x));
  const minY = Math.min(...all.map((o) => o.y));
  const maxX = Math.max(...all.map((o) => o.x + o.w));
  const maxY = Math.max(...all.map((o) => o.y + o.h));
  return { rooms, corridors, bounds: { x: minX, y: minY, w: maxX - minX, h: maxY - minY } };
}
