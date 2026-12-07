import { Icon } from "./Icon";

/** Emblema de la Liga en pixel art, engastado en una casilla. */
export function Crest({ size = 48 }: { size?: number }) {
  return (
    <span className="icon-slot icon-slot-gold" style={{ width: size, height: size }}>
      <Icon name="swords-emblem" size={size >= 64 ? 48 : 32} />
    </span>
  );
}
