import Link from "next/link";
import type { DungeonSymbol } from "@/lib/dungeon-symbols";
import { InkDefs, InkFloorplan, Sym, SymbolDefs } from "./dungeon-ink";
import { SITE_CELL as CELL, SITE_CORRIDORS, SITE_ROOMS, SITE_VIEWBOX, type RoomAccess } from "@/lib/site-dungeon";

/**
 * Plano de la web como mazmorra. Se carga aparte, solo al abrir «Plano» (ver DungeonCrumbs).
 * Las salas privadas a las que el visitante no puede entrar salen con la puerta cerrada.
 */
export function SiteDungeonMap({ access }: { access: Record<RoomAccess, boolean> }) {
  const px = (n: number) => n * CELL;
  const shapes = [...SITE_ROOMS, ...SITE_CORRIDORS];
  const locked = new Set(SITE_ROOMS.filter((r) => !access[r.access]).map((r) => r.id));
  const roomById = new Map(SITE_ROOMS.map((r) => [r.id, r]));

  return (
    <svg viewBox={SITE_VIEWBOX} className="site-dungeon" aria-hidden="true" focusable="false">
      <InkDefs id="sd" cell={CELL} />
      <SymbolDefs prefix="sd" names={[...SITE_ROOMS.map((r) => r.symbol as DungeonSymbol), "door", "door-locked"]} />
      <InkFloorplan id="sd" cell={CELL} shapes={shapes} />
      {SITE_ROOMS.map((r) => {
        const isLocked = locked.has(r.id);
        const body = (
          <>
            <rect className="dg-floor" x={px(r.x)} y={px(r.y)} width={px(r.w)} height={px(r.h)} />
            <g className="dg-sym">
              <Sym prefix="sd" name={r.symbol as DungeonSymbol} x={px(r.x + r.w / 2)} y={px(r.y + r.h / 2) + CELL * 0.35} size={CELL * Math.min(1.5, r.h - 1.6)} />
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
                <Sym key={`${c.a}-${c.b}-${id}`} prefix="sd" name={locked.has(id) ? "door-locked" : "door"} x={px(x)} y={px(y)} size={CELL} rotate={vertical ? 0 : 90} />
              );
            }),
        )}
      </g>
    </svg>
  );
}
