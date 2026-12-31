import type { GameIconName } from "@/lib/game-icons";

/**
 * Icono de game-icons.net (CC BY 3.0) desde el sprite estático, como un grabado.
 * Hereda el color del texto.
 */
export function Icon({ name, size = 16, className = "", title }: { name: GameIconName; size?: string | number; className?: string; title?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      fill="currentColor"
      className={`game-icon inline-block shrink-0 align-[-0.18em] ${className}`}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title && <title>{title}</title>}
      <use href={`/icons/game-icons.svg#${name}`} />
    </svg>
  );
}

/** Icono enmarcado en una casilla. */
export function IconSlot({ name, size = 56, className = "", tone = "gold" }: { name: GameIconName; size?: number; className?: string; tone?: "gold" | "blood" | "mana" | "bone" }) {
  const inner = Math.round(size * 0.62);
  return (
    <span className={`icon-slot icon-slot-${tone} ${className}`} style={{ width: size, height: size }}>
      <Icon name={name} size={inner} />
    </span>
  );
}

export type { GameIconName };
