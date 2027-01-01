import { layoutDungeon, rng, seedFrom, type Dir, type Shape } from "@/lib/dungeon";
import type { DungeonSymbol } from "@/lib/dungeon-symbols";
import { InkDefs, InkFloorplan, Sym, SymbolDefs } from "./dungeon-ink";

/** Ambientación de cada plano: qué se encuentra en sus salas y qué puertas tiene. */
export type DungeonTheme = "portada" | "ligas" | "mesas" | "fama" | "criptas" | "gestas" | "puerta" | "cronicas";

const THEMES: Record<DungeonTheme, { furniture: DungeonSymbol[]; doors: DungeonSymbol[]; entry: DungeonSymbol }> = {
  portada: { furniture: ["throne", "chest", "statue-star", "altar", "well-circle", "trap", "loot", "fountain", "cage"], doors: ["door", "door", "door-secret", "door-locked", "door-portcullis", "door-double"], entry: "stairs" },
  ligas: { furniture: ["statue-star", "chest", "trap", "loot", "altar"], doors: ["door", "door-double", "door-locked"], entry: "stairs" },
  mesas: { furniture: ["table-set-circle", "table-set", "cask", "fireplace", "bed", "table-long"], doors: ["door", "door-double", "door-archway"], entry: "door-double" },
  fama: { furniture: ["statue-star", "throne", "chest", "fountain", "loot"], doors: ["door-double", "door-archway", "door"], entry: "stairs" },
  criptas: { furniture: ["coffin-closed", "coffin-open", "grave", "altar", "coffin-closed"], doors: ["door-portcullis", "door-secret", "door-archway"], entry: "stair-spiral-circle-down" },
  gestas: { furniture: ["altar", "chest", "loot", "trap", "statue-star", "cage"], doors: ["door", "door-locked", "door-secret"], entry: "stairs" },
  puerta: { furniture: ["light", "chest", "bed", "fireplace"], doors: ["door-portcullis", "door", "door-locked"], entry: "stairs" },
  cronicas: { furniture: ["bookcase", "table-long", "light", "bookcase"], doors: ["door", "door-archway"], entry: "stairs" },
};

const CELL = 24;
const rot = (d: Dir) => (d === "N" || d === "S" ? 0 : 90);

/**
 * Plano de mazmorra generado para la Liga (nada hecho a mano ni de terceros): salas numeradas,
 * pasillos, puertas y mobiliario según la ambientación. Se dibuja en el servidor; la misma
 * semilla da siempre el mismo plano. `fill` recorta el plano para llenar su caja.
 */
export function GeneratedDungeon({
  seed,
  theme,
  rooms = 12,
  shape = "wide",
  span = 10,
  fill = true,
  className = "",
}: {
  seed: string;
  theme: DungeonTheme;
  rooms?: number;
  shape?: Shape;
  /** Alto (banda) o ancho (columna) máximo en casillas. */
  span?: number;
  fill?: boolean;
  className?: string;
}) {
  const s = seedFrom(`${theme}:${seed}`);
  const plan = layoutDungeon(rooms, s, shape, span);
  const r = rng(s ^ 0x5bd1e995);
  const t = THEMES[theme];
  const pick = <T,>(list: T[]) => list[Math.floor(r() * list.length)];
  const px = (n: number) => Math.round(n * CELL * 10) / 10;
  const pad = 1.5;
  const b = plan.bounds;
  const id = `gd${s.toString(36)}`;

  // Se eligen antes de dibujar para declarar cada símbolo una sola vez.
  const furniture = plan.rooms.map((room) => (room.index === 0 ? t.entry : pick(t.furniture)));
  const doors = plan.corridors.map(() => pick(t.doors));

  return (
    <svg
      viewBox={`${px(b.x - pad)} ${px(b.y - pad)} ${px(b.w + pad * 2)} ${px(b.h + pad * 2)}`}
      preserveAspectRatio={fill ? "xMidYMid slice" : "xMidYMid meet"}
      className={`generated-dungeon ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <InkDefs id={id} cell={CELL} />
      <SymbolDefs prefix={id} names={[...furniture, ...doors]} />
      <InkFloorplan id={id} cell={CELL} shapes={[...plan.rooms, ...plan.corridors]} />
      <g className="dg-sym">
        {plan.rooms.map((room) => {
          const isEntry = room.index === 0;
          const name = furniture[room.index];
          const big = Math.min(room.w, room.h) >= 4;
          return (
            <Sym
              key={room.index}
              prefix={id}
              name={name}
              x={px(room.x + room.w / 2 + (isEntry ? 0 : 0.6))}
              y={px(room.y + room.h / 2 + (isEntry ? 0 : 0.4))}
              size={CELL * (big ? 1.5 : 1.1) * Math.min(1, (room.w - 1.2) / (name === "table-set" || name === "table-long" ? (name === "table-set" ? 3 : 2) * 1.5 : 1.5))}
            />
          );
        })}
      </g>
      <g className="dg-door">
        {plan.corridors.map((c, i) => (
          <Sym key={`${c.from}-${c.to}`} prefix={id} name={doors[i]} x={px(c.door.x)} y={px(c.door.y)} size={CELL} rotate={rot(c.door.dir)} />
        ))}
      </g>
      <g className="dg-num">
        {plan.rooms.slice(1).map((room) => (
          <text key={room.index} x={px(room.x) + CELL * 0.7} y={px(room.y) + CELL * 1.3}>
            {room.index}
          </text>
        ))}
      </g>
    </svg>
  );
}
