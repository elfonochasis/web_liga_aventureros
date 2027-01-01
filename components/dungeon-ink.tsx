import { DUNGEON_SYMBOLS, type DungeonSymbol } from "@/lib/dungeon-symbols";
import type { Rect } from "@/lib/dungeon";

/** Trama de roca a tinta: grupos de trazos cortos en ángulos distintos. */
function hatchTile(seed: number) {
  let a = seed >>> 0 || 1;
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
const HATCH = hatchTile(0x9e3779b9);

/** Patrones de trama y cuadrícula; `id` evita choques si hay varios planos en la página. */
export function InkDefs({ id, cell }: { id: string; cell: number }) {
  return (
    <defs>
      <pattern id={`${id}-h`} width={HATCH.size} height={HATCH.size} patternUnits="userSpaceOnUse">
        <path d={HATCH.d} className="dg-hatch" />
      </pattern>
      <pattern id={`${id}-g`} width={cell} height={cell} patternUnits="userSpaceOnUse">
        <path d={`M${cell} 0V${cell}H0`} className="dg-grid" />
      </pattern>
    </defs>
  );
}

/**
 * Roca, muros y suelo de un conjunto de salas y pasillos (en casillas).
 * El trazo grueso de todas las formas, tapado luego por los suelos, deja solo el contorno exterior:
 * así no quedan juntas donde un pasillo entra en una sala.
 */
export function InkFloorplan({ id, cell, shapes }: { id: string; cell: number; shapes: Rect[] }) {
  const px = (n: number) => Math.round(n * cell * 10) / 10; // sin ruido de coma flotante en el HTML
  return (
    <>
      <g fill={`url(#${id}-h)`}>
        {shapes.map((s, i) => (
          <rect key={i} x={px(s.x - 1.15)} y={px(s.y - 1.15)} width={px(s.w + 2.3)} height={px(s.h + 2.3)} rx={cell * 0.9} />
        ))}
      </g>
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
      <g fill={`url(#${id}-g)`}>
        {shapes.map((s, i) => (
          <rect key={i} x={px(s.x)} y={px(s.y)} width={px(s.w)} height={px(s.h)} />
        ))}
      </g>
    </>
  );
}

/**
 * Cada símbolo usado se define una vez por plano y se reutiliza con <use>: un plano con veinte
 * ataúdes no repite veinte veces el trazo (lo que pesaba ~100 KB por cubierta en el HTML).
 */
export function SymbolDefs({ prefix, names }: { prefix: string; names: Iterable<DungeonSymbol> }) {
  return (
    <defs>
      {[...new Set(names)].map((name) => {
        const s = DUNGEON_SYMBOLS[name];
        return (
          <symbol key={name} id={`${prefix}-${name}`} viewBox={`0 0 ${s.w} ${s.h}`}>
            <path d={s.d} fillRule="evenodd" />
          </symbol>
        );
      })}
    </defs>
  );
}

/** Símbolo clásico centrado en (x, y), de `size` unidades por casilla del símbolo. Requiere sus SymbolDefs. */
export function Sym({ prefix, name, x, y, size, rotate = 0 }: { prefix: string; name: DungeonSymbol; x: number; y: number; size: number; rotate?: number }) {
  const s = DUNGEON_SYMBOLS[name];
  const w = size * (s.w / 100), h = size * (s.h / 100);
  return (
    <use
      href={`#${prefix}-${name}`}
      x={-w / 2}
      y={-h / 2}
      width={w}
      height={h}
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})${rotate ? ` rotate(${rotate})` : ""}`}
    />
  );
}
