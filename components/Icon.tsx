import { pixelIcons16, pixelIcons24, type GameIconName } from "@/lib/game-icons";

/**
 * Icono pixel art basado en game-icons.net (CC BY 3.0).
 * Hereda el color del texto. Con tamaños grandes usa la rejilla de 24 px;
 * con tamaños de texto, la de 16 px, para que cada píxel quede nítido.
 */
export function Icon({ name, size = 16, className = "", title }: { name: GameIconName; size?: string | number; className?: string; title?: string }) {
  // Rejilla 24 si el tamaño es múltiplo de 24 (o grande); si no, 16.
  const big = typeof size === "number" && (size % 24 === 0 || (size >= 40 && size % 16 !== 0));
  const n = big ? 24 : 16;
  const d = big ? pixelIcons24[name] : pixelIcons16[name];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${n} ${n}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={`pixel-icon inline-block shrink-0 align-[-0.18em] ${className}`}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title && <title>{title}</title>}
      <path d={d} fill="currentColor" />
    </svg>
  );
}

/** Icono enmarcado como una casilla de inventario. */
export function IconSlot({ name, size = 56, className = "", tone = "gold" }: { name: GameIconName; size?: number; className?: string; tone?: "gold" | "blood" | "mana" | "bone" }) {
  // Múltiplo exacto de la rejilla para que no haya píxeles borrosos
  const inner = size >= 72 ? 48 : size >= 44 ? 32 : 24;
  return (
    <span className={`icon-slot icon-slot-${tone} ${className}`} style={{ width: size, height: size }}>
      <Icon name={name} size={inner} />
    </span>
  );
}

export type { GameIconName };
