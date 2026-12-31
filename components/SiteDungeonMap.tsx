import Link from "next/link";
import { DUNGEON_SYMBOLS, type DungeonSymbol } from "@/lib/dungeon-symbols";
import { SITE_CELL as CELL, SITE_CORRIDORS, SITE_ROOMS, SITE_VIEWBOX, type RoomAccess } from "@/lib/site-dungeon";

/** Trama de roca a tinta: grupos de trazos cortos en ángulos distintos, como en los mapas de Dyson. */
function hatchTile() {
  let a = 0x9e3779b9;
  const r = () => ((a = (Math.imul(a ^ (a >>> 15), 2246822519) + 0x6d2b79f5) >>> 0) / 4294967296);
  const S = 120;
  const lines: string[] = [];
  for (let gy = 0; gy < 8; gy++)
    for (let gx = 0; gx < 8; gx++) {
      const cx = gx * 15 + 7.5 + (r() - 0.5) * 5;
      const cy = gy * 15 + 7.5 + (r() - 0.5) * 5;
      const ang = r() * Math.PI;
      const len = 4.5 + r() * 3;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const n = 3 + Math.floor(r() * 3);
      for (let k = -(n - 1) / 2; k <= (n - 1) / 2; k += 1) {
        const ox = -dy * k * 2.3, oy = dx * k * 2.3;
        lines.push(`M${(cx + ox - dx * len).toFixed(1)} ${(cy + oy - dy * len).toFixed(1)}L${(cx + ox + dx * len).toFixed(1)} ${(cy + oy + dy * len).toFixed(1)}`);
      }
    }
  return { size: S, d: lines.join("") };
}
const HATCH = hatchTile();

function Sym({ name, x, y, size, rotate = 0 }: { name: DungeonSymbol; x: number; y: number; size: number; rotate?: number }) {
  const s = DUNGEON_SYMBOLS[name];
  const w = size * (s.w / 100), h = size * (s.h / 100);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) translate(${-w / 2} ${-h / 2}) scale(${w / s.w} ${h / s.h})`}>
      <path d={s.d} fillRule="evenodd" />
    </g>
  );
}

/**
 * Plano estático de la web como mazmorra (se dibuja en el servidor, sin JS).
 * Las salas privadas a las que el visitante no puede entrar salen con la puerta cerrada.
 */
export function SiteDungeonMap({ access }: { access: Record<RoomAccess, boolean> }) {
  const px = (n: number) => n * CELL;
  const shapes = [...SITE_ROOMS, ...SITE_CORRIDORS];
  const locked = new Set(SITE_ROOMS.filter((r) => !access[r.access]).map((r) => r.id));
  const roomById = new Map(SITE_ROOMS.map((r) => [r.id, r]));

  return (
    <svg viewBox={SITE_VIEWBOX} className="site-dungeon" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="sd-hatch" width={HATCH.size} height={HATCH.size} patternUnits="userSpaceOnUse">
          <path d={HATCH.d} className="dg-hatch" />
        </pattern>
        <pattern id="sd-grid" width={CELL} height={CELL} patternUnits="userSpaceOnUse">
          <path d={`M${CELL} 0V${CELL}H0`} className="dg-grid" />
        </pattern>
      </defs>
      <g fill="url(#sd-hatch)">
        {shapes.map((s, i) => (
          <rect key={i} x={px(s.x - 1.15)} y={px(s.y - 1.15)} width={px(s.w + 2.3)} height={px(s.h + 2.3)} rx={CELL * 0.9} />
        ))}
      </g>
      {/* Trazo grueso de todas las formas tapado luego por los suelos: queda solo el contorno de muros. */}
      <g className="dg-wall">
        {shapes.map((s, i) => (
          <rect key={i} x={px(s.x)} y={px(s.y)} width={px(s.w)} height={px(s.h)} />
        ))}
      </g>
      <g className="dg-floor-base">
        {shapes.map((s, i) => (
          <rect key={i} x={px(s.x)} y={px(s.y)} width={px(s.w)} height={px(s.h)} />
        ))}
      </g>
      {SITE_ROOMS.map((r) => {
        const isLocked = locked.has(r.id);
        const body = (
          <>
            <rect className="dg-floor" x={px(r.x)} y={px(r.y)} width={px(r.w)} height={px(r.h)} />
            <rect fill="url(#sd-grid)" x={px(r.x)} y={px(r.y)} width={px(r.w)} height={px(r.h)} />
            <g className="dg-sym">
              <Sym name={r.symbol as DungeonSymbol} x={px(r.x + r.w / 2)} y={px(r.y + r.h / 2) + CELL * 0.35} size={CELL * Math.min(1.5, r.h - 1.6)} />
            </g>
            <text className="sd-label" x={px(r.x + r.w / 2)} y={px(r.y) + CELL * 0.85}>
              {r.label}
            </text>
          </>
        );
        return isLocked ? (
          <g key={r.id} className="dg-room is-locked" data-room={r.id}>{body}</g>
        ) : (
          <Link key={r.id} href={r.href} className="dg-room" data-room={r.id} tabIndex={-1}>
            {body}
          </Link>
        );
      })}
      {/* Puertas solo donde el pasillo llega a una sala privada: cerrada con llave si no se puede entrar. */}
      <g className="dg-door">
        {SITE_CORRIDORS.flatMap((c) =>
          [c.a, c.b]
            .filter((id) => roomById.get(id)!.access !== "todos")
            .map((id) => {
              const room = roomById.get(id)!;
              const vertical = c.h > c.w;
              const atStart = vertical ? c.y === room.y + room.h : c.x === room.x + room.w;
              const x = vertical ? c.x + 0.5 : atStart ? c.x : c.x + c.w;
              const y = vertical ? (atStart ? c.y : c.y + c.h) : c.y + 0.5;
              return (
                <Sym key={`${c.a}-${c.b}-${id}`} name={locked.has(id) ? "door-locked" : "door"} x={px(x)} y={px(y)} size={CELL} rotate={vertical ? 0 : 90} />
              );
            }),
        )}
      </g>
    </svg>
  );
}
