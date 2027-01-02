/**
 * Plano de la web como mazmorra: cada sección es una sala y los pasillos unen las que están
 * enlazadas entre sí. El héroe (el visitante) camina por los pasillos de sala en sala.
 * Sin dependencias: lo usan el plano del servidor, la capa del héroe en el cliente y los tests.
 */

export type RoomId =
  | "inicio" | "ligas" | "novedades" | "actividad" | "companias" | "tutorial" | "clasificacion"
  | "caidos" | "administrar" | "entrar" | "heroes" | "dirigir" | "cuenta";

/** Quién puede entrar: las salas privadas se dibujan cerradas para el resto. */
export type RoomAccess = "todos" | "jugador" | "director" | "admin";

import { SECTIONS, type SectionId } from "./sections.ts";

export interface SiteRoom {
  id: RoomId;
  name: string;
  /** Rótulo dentro de la sala, corto para que quepa en salas de 3 o 4 casillas. */
  label: string;
  href: string;
  x: number;
  y: number;
  w: number;
  h: number;
  symbol: string;
  access: RoomAccess;
}

const room = (id: RoomId, sec: SectionId, x: number, y: number, w: number, h: number, symbol: string, access: RoomAccess): SiteRoom => ({
  id,
  name: SECTIONS[sec].label,
  label: SECTIONS[sec].label,
  href: SECTIONS[sec].href,
  x, y, w, h, symbol, access,
});

/**
 * Coordenadas en casillas. El plano sigue la jerarquía del menú: el Inicio es el salón central,
 * cada sección del menú sale de él y las subsecciones cuelgan de su sección. Así el camino más
 * corto desde el Inicio es también la miga de pan.
 */
export const SITE_ROOMS: SiteRoom[] = [
  room("inicio", "inicio", 12, 11, 10, 7, "fountain", "todos"),
  room("ligas", "ligas", 12, 4, 4, 4, "statue-star", "todos"),
  room("novedades", "novedades", 18, 4, 5, 4, "bookcase", "todos"),
  room("actividad", "actividad", 26, 4, 4, 4, "altar", "todos"),
  room("companias", "companias", 4, 10, 5, 4, "table-set-circle", "todos"),
  room("tutorial", "tutorial", 6, 15, 3, 3, "light", "todos"),
  room("clasificacion", "clasificacion", 25, 10, 5, 4, "chest", "todos"),
  room("caidos", "caidos", 33, 10, 4, 4, "coffin-closed", "todos"),
  room("administrar", "administrar", 25, 15, 5, 3, "throne", "admin"),
  room("entrar", "entrar", 11, 21, 4, 3, "stairs", "todos"),
  room("heroes", "misHeroes", 16, 21, 4, 3, "bed", "jugador"),
  room("dirigir", "dirigir", 21, 21, 4, 3, "table-long", "director"),
  room("cuenta", "cuenta", 16, 27, 4, 3, "cask", "jugador"),
];

/** Pasillos rectos de una casilla de ancho: [sala, sala, rectángulo en casillas]. Forman un árbol desde el Inicio. */
export const SITE_CORRIDORS: { a: RoomId; b: RoomId; x: number; y: number; w: number; h: number }[] = [
  { a: "inicio", b: "ligas", x: 14, y: 8, w: 1, h: 3 },
  { a: "inicio", b: "novedades", x: 20, y: 8, w: 1, h: 3 },
  { a: "novedades", b: "actividad", x: 23, y: 6, w: 3, h: 1 },
  { a: "inicio", b: "companias", x: 9, y: 12, w: 3, h: 1 },
  { a: "inicio", b: "tutorial", x: 9, y: 16, w: 3, h: 1 },
  { a: "inicio", b: "clasificacion", x: 22, y: 12, w: 3, h: 1 },
  { a: "clasificacion", b: "caidos", x: 30, y: 12, w: 3, h: 1 },
  { a: "inicio", b: "administrar", x: 22, y: 16, w: 3, h: 1 },
  { a: "inicio", b: "entrar", x: 13, y: 18, w: 1, h: 3 },
  { a: "inicio", b: "heroes", x: 18, y: 18, w: 1, h: 3 },
  { a: "inicio", b: "dirigir", x: 21, y: 18, w: 1, h: 3 },
  { a: "heroes", b: "cuenta", x: 18, y: 24, w: 1, h: 3 },
];

const ROOM = new Map(SITE_ROOMS.map((r) => [r.id, r]));

/** Prefijos de ruta → sala. El primero que encaje gana: los más concretos van antes. */
const ROUTES: [string, RoomId][] = [
  ["/fama?tab=cementerio", "caidos"],
  ["/cementerio", "caidos"],
  ["/admin", "administrar"],
  ["/director", "dirigir"],
  ["/jugador", "heroes"],
  ["/heroes", "clasificacion"],
  ["/cuenta", "cuenta"],
  ["/ligas", "ligas"],
  ["/gestas", "actividad"],
  ["/cronicas", "novedades"],
  ["/creditos", "novedades"],
  ["/mesas", "companias"],
  ["/companias", "companias"],
  ["/reclutamiento", "companias"],
  ["/grupos", "companias"],
  ["/fama", "clasificacion"],
  ["/rankings", "clasificacion"],
  ["/tutorial", "tutorial"],
  ["/compendio", "tutorial"],
  ["/login", "entrar"],
  ["/registro", "entrar"],
  ["/recuperar", "entrar"],
];

/** Sala de una página. Las que no encajan en ninguna se quedan en el gran salón. */
export function roomForPath(pathname: string, search = ""): RoomId {
  const full = pathname + search;
  for (const [prefix, room] of ROUTES) {
    if (prefix.includes("?") ? full.startsWith(prefix) : pathname === prefix || pathname.startsWith(`${prefix}/`)) return room;
  }
  return "inicio";
}

const NEIGHBOURS = new Map<RoomId, RoomId[]>();
for (const c of SITE_CORRIDORS) {
  NEIGHBOURS.set(c.a, [...(NEIGHBOURS.get(c.a) ?? []), c.b]);
  NEIGHBOURS.set(c.b, [...(NEIGHBOURS.get(c.b) ?? []), c.a]);
}

/** Camino más corto por los pasillos, salas de origen y destino incluidas. */
export function route(from: RoomId, to: RoomId): RoomId[] {
  if (from === to) return [from];
  const prev = new Map<RoomId, RoomId | null>([[from, null]]);
  const queue: RoomId[] = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const n of NEIGHBOURS.get(cur) ?? []) {
      if (prev.has(n)) continue;
      prev.set(n, cur);
      if (n === to) {
        const path: RoomId[] = [to];
        for (let p = prev.get(to); p; p = prev.get(p)) path.unshift(p);
        return path;
      }
      queue.push(n);
    }
  }
  return [from, to];
}

export const roomCenter = (id: RoomId) => {
  const r = ROOM.get(id)!;
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
};

/**
 * Puntos (en casillas) para recorrer un camino: centro de cada sala y los dos extremos de cada
 * pasillo, para que la línea siga el pasillo y no atraviese muros.
 */
export function routePoints(rooms: RoomId[]) {
  const pts = [roomCenter(rooms[0])];
  for (let i = 1; i < rooms.length; i++) {
    const c = SITE_CORRIDORS.find((k) => (k.a === rooms[i - 1] && k.b === rooms[i]) || (k.b === rooms[i - 1] && k.a === rooms[i]));
    if (c) {
      const fromCenter = roomCenter(rooms[i - 1]);
      const vertical = c.h > c.w;
      const ends = vertical
        ? [{ x: c.x + 0.5, y: c.y }, { x: c.x + 0.5, y: c.y + c.h }]
        : [{ x: c.x, y: c.y + 0.5 }, { x: c.x + c.w, y: c.y + 0.5 }];
      // Primero el extremo más cercano a la sala de la que salimos.
      const d = (p: { x: number; y: number }) => Math.hypot(p.x - fromCenter.x, p.y - fromCenter.y);
      if (d(ends[1]) < d(ends[0])) ends.reverse();
      // Desde el centro de la sala, alinearse con la boca del pasillo antes de entrar.
      pts.push(vertical ? { x: ends[0].x, y: fromCenter.y } : { x: fromCenter.x, y: ends[0].y });
      pts.push(ends[0], ends[1]);
      const toCenter = roomCenter(rooms[i]);
      pts.push(vertical ? { x: ends[1].x, y: toCenter.y } : { x: toCenter.x, y: ends[1].y });
    }
    pts.push(roomCenter(rooms[i]));
  }
  return pts;
}

export const SITE_BOUNDS = (() => {
  const xs = SITE_ROOMS.flatMap((r) => [r.x, r.x + r.w]);
  const ys = SITE_ROOMS.flatMap((r) => [r.y, r.y + r.h]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
})();

/** Casilla del dibujo y margen alrededor: el plano del servidor y la capa del héroe comparten viewBox. */
export const SITE_CELL = 24;
export const SITE_VIEWBOX = (() => {
  const pad = 1.6;
  const b = SITE_BOUNDS;
  return `${(b.x - pad) * SITE_CELL} ${(b.y - pad) * SITE_CELL} ${(b.w + pad * 2) * SITE_CELL} ${(b.h + pad * 2) * SITE_CELL}`;
})();
