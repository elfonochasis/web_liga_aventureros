import Image from "next/image";
import { systemLabel, systemShortLabel, type GameSystemId, resolveGameSystem } from "@/lib/rules";

const LOGO: Record<GameSystemId, { src: string; width: number; height: number; alt: string }> = {
  aventuras: {
    src: "/brand/logo-aventuras-tinta.webp",
    width: 1024,
    height: 373,
    alt: "Aventuras en la Marca del Este",
  },
  cronicas: {
    src: "/brand/logo-cronicas-tinta.webp",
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
 * Sello del sistema (logo Aventuras / Crónicas).
 * Por defecto solo logo: ambos logos ya llevan el nombre de marca y evitar
 * duplicarlo con `system-seal__label`. Pasa `showLabel` si hace falta texto.
 */
export function SystemSeal({
  system,
  short = true,
  showLabel,
  size = "sm",
  className = "",
}: {
  system: string | null | undefined;
  /** @deprecated Preferir `showLabel`. true = solo logo (comportamiento por defecto). */
  short?: boolean;
  /** Mostrar el nombre bajo el logo (por defecto no: el logo ya lo incluye). */
  showLabel?: boolean;
  size?: SealSize;
  className?: string;
}) {
  const id = resolveGameSystem(system);
  const logo = LOGO[id];
  const visibleLabel = showLabel ?? short === false;
  const label = visibleLabel ? systemLabel(id) : systemShortLabel(id);

  return (
    <span className={`system-seal ${SIZE_CLASS[size]} ${className}`.trim()} data-system={id} title={systemLabel(id)}>
      <Image
        src={logo.src}
        alt={logo.alt}
        width={logo.width}
        height={logo.height}
        className="system-seal__logo"
        priority={size === "xl"}
        sizes={
          size === "xl"
            ? "(max-width: 640px) 92vw, 560px"
            : size === "lg"
              ? "(max-width: 640px) 80vw, 400px"
              : size === "md"
                ? "(max-width: 640px) 70vw, 280px"
                : "160px"
        }
      />
      {/* Sin etiqueta visible, el alt del logo ya da el nombre: un texto oculto lo repetiría. */}
      {visibleLabel ? <span className="system-seal__label">{label}</span> : null}
    </span>
  );
}

export function systemOptionValue(system: string | null | undefined): GameSystemId {
  return resolveGameSystem(system);
}
