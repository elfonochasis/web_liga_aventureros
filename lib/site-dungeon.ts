/**
 * Plano de la web como mazmorra: cada sección es una sala y los pasillos unen las que están
 * enlazadas entre sí. El héroe (el visitante) camina por los pasillos de sala en sala.
 * Sin dependencias: lo usan el plano del servidor, la capa del héroe en el cliente y los tests.
 */

export type RoomId =
  | "puerta" | "inicio" | "ligas" | "consejo" | "cronicas" | "gestas" | "mesas" | "fama"
  | "criptas" | "director" | "tutorial" | "heroes" | "cuenta";

/** Quién puede entrar: las salas privadas se dibujan cerradas para el resto. */
export type RoomAccess = "todos" | "jugador" | "director" | "admin";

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

/** Coordenadas en casillas, dibujadas a mano para que el plano se lea como un módulo. */
export const SITE_ROOMS: SiteRoom[] = [
  { id: "consejo", name: "Salón del Consejo", label: "Consejo", href: "/admin", x: 15, y: 0, w: 4, h: 3, symbol: "throne", access: "admin" },
  { id: "cronicas", name: "Crónicas", label: "Crónicas", href: "/cronicas", x: 6, y: 6, w: 5, h: 4, symbol: "bookcase", access: "todos" },
  { id: "ligas", name: "Ligas", label: "Ligas", href: "/ligas", x: 14, y: 6, w: 6, h: 4, symbol: "statue-star", access: "todos" },
  { id: "gestas", name: "Muro de gestas", label: "Gestas", href: "/gestas", x: 23, y: 6, w: 5, h: 4, symbol: "altar", access: "todos" },
  { id: "mesas", name: "Mesas", label: "Mesas", href: "/mesas", x: 6, y: 13, w: 5, h: 5, symbol: "table-set-circle", access: "todos" },
  { id: "inicio", name: "Gran salón", label: "Gran salón", href: "/", x: 14, y: 13, w: 6, h: 5, symbol: "fountain", access: "todos" },
  { id: "fama", name: "Salón de la Fama", label: "Fama", href: "/fama", x: 23, y: 13, w: 5, h: 5, symbol: "chest", access: "todos" },
  { id: "criptas", name: "Criptas", label: "Criptas", href: "/fama?tab=cementerio", x: 31, y: 13, w: 4, h: 5, symbol: "coffin-closed", access: "todos" },
  { id: "director", name: "Mesa del Director", label: "Director", href: "/director", x: 5, y: 21, w: 5, h: 3, symbol: "table-long", access: "director" },
  { id: "tutorial", name: "Tutorial", label: "Tutorial", href: "/tutorial", x: 11, y: 21, w: 3, h: 3, symbol: "light", access: "todos" },
  { id: "puerta", name: "Puerta", label: "Puerta", href: "/login", x: 15, y: 21, w: 4, h: 3, symbol: "stairs", access: "todos" },
  { id: "heroes", name: "Tus héroes", label: "Héroes", href: "/jugador", x: 23, y: 21, w: 5, h: 3, symbol: "bed", access: "jugador" },
  { id: "cuenta", name: "Aposentos", label: "Cuenta", href: "/cuenta", x: 31, y: 21, w: 4, h: 3, symbol: "cask", access: "jugador" },
];

/** Pasillos rectos de una casilla de ancho: [sala, sala, rectángulo en casillas]. */
export const SITE_CORRIDORS: { a: RoomId; b: RoomId; x: number; y: number; w: number; h: number }[] = [
  { a: "consejo", b: "ligas", x: 17, y: 3, w: 1, h: 3 },
  { a: "ligas", b: "inicio", x: 17, y: 10, w: 1, h: 3 },
  { a: "inicio", b: "puerta", x: 17, y: 18, w: 1, h: 3 },
  { a: "cronicas", b: "ligas", x: 11, y: 8, w: 3, h: 1 },
  { a: "ligas", b: "gestas", x: 20, y: 8, w: 3, h: 1 },
  { a: "mesas", b: "inicio", x: 11, y: 15, w: 3, h: 1 },
  { a: "inicio", b: "fama", x: 20, y: 15, w: 3, h: 1 },
  { a: "fama", b: "criptas", x: 28, y: 15, w: 3, h: 1 },
  { a: "mesas", b: "director", x: 8, y: 18, w: 1, h: 3 },
  { a: "tutorial", b: "puerta", x: 14, y: 22, w: 1, h: 1 },
  { a: "fama", b: "heroes", x: 25, y: 18, w: 1, h: 3 },
  { a: "heroes", b: "cuenta", x: 28, y: 22, w: 3, h: 1 },
];

const ROOM = new Map(SITE_ROOMS.map((r) => [r.id, r]));

/** Prefijos de ruta → sala. El primero que encaje gana: los más concretos van antes. */
const ROUTES: [string, RoomId][] = [
  ["/fama?tab=cementerio", "criptas"],
  ["/cementerio", "criptas"],
  ["/admin", "consejo"],
  ["/director", "director"],
  ["/jugador", "heroes"],
  ["/heroes", "fama"],
  ["/cuenta", "cuenta"],
  ["/ligas", "ligas"],
  ["/cronicas", "cronicas"],
  ["/creditos", "cronicas"],
  ["/gestas", "gestas"],
  ["/mesas", "mesas"],
  ["/companias", "mesas"],
  ["/reclutamiento", "mesas"],
  ["/grupos", "mesas"],
  ["/fama", "fama"],
  ["/rankings", "fama"],
  ["/tutorial", "tutorial"],
  ["/login", "puerta"],
  ["/registro", "puerta"],
  ["/recuperar", "puerta"],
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
