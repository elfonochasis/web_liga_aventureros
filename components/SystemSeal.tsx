import Image from "next/image";
import { systemLabel, systemShortLabel, type GameSystemId, resolveGameSystem } from "@/lib/rules";

const LOGO: Record<GameSystemId, { src: string; width: number; height: number; alt: string }> = {
  aventuras: {
    src: "/brand/logo-aventuras.png",
    width: 1024,
    height: 373,
    alt: "Aventuras en la Marca del Este · Clásicos",
  },
  cronicas: {
    src: "/brand/logo-cronicas.png",
    width: 1024,
    height: 296,
    alt: "Crónicas de la Marca",
  },
};

type SealSize = "sm" | "md" | "lg" | "xl";

const SIZE_CLASS: Record<SealSize, string> = {
  sm: "system-seal--sm",
  md: "system-seal--md",
  lg: "system-seal--lg",
  xl: "system-seal--xl",
};

/**
 * Logo + nombre del sistema de juego (Aventuras / Crónicas).
 * `short` oculta el texto largo y deja el logo con alt accesible.
 */
export function SystemSeal({
  system,
  short = false,
  size = "sm",
  className = "",
}: {
  system: string | null | undefined;
  short?: boolean;
  size?: SealSize;
  className?: string;
}) {
  const id = resolveGameSystem(system);
  const logo = LOGO[id];
  const label = short ? systemShortLabel(id) : systemLabel(id);

  return (
    <span className={`system-seal ${SIZE_CLASS[size]} ${className}`.trim()} data-system={id} title={systemLabel(id)}>
      <Image
        src={logo.src}
        alt={logo.alt}
        width={logo.width}
        height={logo.height}
        className="system-seal__logo"
        sizes={
          size === "xl"
            ? "(max-width: 640px) 85vw, 420px"
            : size === "lg"
              ? "(max-width: 640px) 70vw, 320px"
              : size === "md"
                ? "180px"
                : "120px"
        }
      />
      <span className={short ? "sr-only" : "system-seal__label"}>{label}</span>
    </span>
  );
}

export function systemOptionValue(system: string | null | undefined): GameSystemId {
  return resolveGameSystem(system);
}
