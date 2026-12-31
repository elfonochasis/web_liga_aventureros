import Image from "next/image";
import type { ReactNode } from "react";
import type { EntryStatus, HeroStatus, LeagueStatus, ReportStatus } from "@/lib/types";
import { entryStatusLabel, heroStatusLabel, leagueStatusLabel, reportStatusLabel } from "@/lib/format";
import { isHttpUrl } from "@/lib/security";
import { Icon, type GameIconName } from "./Icon";
import { SectionHelp } from "./SectionHelp";

/** Ventana ornamentada al estilo de los inventarios clásicos. */
export function Panel({
  title,
  icon,
  children,
  className = "",
  id,
  helpKey,
}: {
  title?: ReactNode;
  icon?: GameIconName;
  children: ReactNode;
  className?: string;
  id?: string;
  helpKey?: string;
}) {
  return (
    <section id={id} className={`panel ${className}`}>
      <span className="panel-corner tl" />
      <span className="panel-corner tr" />
      <span className="panel-corner bl" />
      <span className="panel-corner br" />
      {title && (
        <div className="panel-title-row">
          <h2 className="panel-title">
            {icon ? <Icon name={icon} size={16} /> : null}
            {title}
          </h2>
          {helpKey ? <SectionHelp helpKey={helpKey} /> : null}
        </div>
      )}
      {children}
    </section>
  );
}

/** Mensajes de éxito o error que llegan por la URL (?ok= / ?err=). */
export function Flash({ ok, err }: { ok?: string; err?: string }) {
  if (!ok && !err) return null;
  return (
    <div className={`dialog-box mb-6 ${err ? "err" : ""}`} role={err ? "alert" : "status"} aria-live={err ? "assertive" : "polite"}>
      <span className="dialog-icon">{err ? "Error:" : "Liga:"}</span>
      <p>{err ?? ok}</p>
    </div>
  );
}

/** Anchos de página por tipo de tarea: lectura, listado/ficha o tablero de rol. */
const PAGE_SHELL_WIDTH = {
  read: "max-w-4xl",
  list: "max-w-6xl",
  board: "max-w-7xl",
  auth: "max-w-md",
} as const;

export type PageShellWidth = keyof typeof PAGE_SHELL_WIDTH;

/** Contenedor de página: mismo padding y un ancho según el tipo de pantalla. */
export function PageShell({
  width = "list",
  className = "",
  children,
}: {
  width?: PageShellWidth;
  className?: string;
  children: ReactNode;
}) {
  return <div className={`page-shell mx-auto ${PAGE_SHELL_WIDTH[width]} px-4 py-6 ${className}`}>{children}</div>;
}

export function PageHeading({
  title,
  subtitle,
  icon,
  children,
  helpKey,
  level = 1,
  size = "tool",
  art,
  artPosition = "center",
  code,
  kicker,
}: {
  title: string;
  /** Mapa de cabecera (ruta en /mapas): la cabecera pasa a ser la portada de un módulo. */
  art?: string;
  artPosition?: string;
  /** Código del módulo en la banda (p. ej. «S2»). Solo con `art`. */
  code?: string;
  /** Texto de la banda, a la derecha del código. Solo con `art`. */
  kicker?: string;
  subtitle?: string;
  icon?: GameIconName;
  children?: ReactNode;
  helpKey?: string;
  /** 2 cuando la página ya tiene un h1 en su layout (p. ej. subpáginas de liga). */
  level?: 1 | 2;
  /** `tool` densifica Operate; `hero` reserva el display grande a superficies ceremoniales. */
  size?: "tool" | "hero";
}) {
  const Heading = level === 1 ? "h1" : "h2";
  const hero = size === "hero";
  if (art) {
    return (
      <header className="module-cover mb-8">
        <div className="module-cover__band">
          {code ? <span className="module-cover__code">{code}</span> : null}
          <span className="module-cover__kicker">{kicker ?? "La Liga de Aventureros"}</span>
          {helpKey ? <SectionHelp helpKey={helpKey} className="module-cover__help" /> : null}
        </div>
        <div className="module-cover__title">
          <Heading className="module-cover__h">{title}</Heading>
          {subtitle && <p className="module-cover__sub">{subtitle}</p>}
        </div>
        <div className="module-cover__map" aria-hidden>
          <Image src={art} alt="" fill priority sizes="(max-width: 1280px) 100vw, 1200px" style={{ objectPosition: artPosition }} />
        </div>
        {children ? <div className="module-cover__foot">{children}</div> : null}
      </header>
    );
  }
  return (
    <header className={`page-heading-wrap text-center ${hero ? "mb-6 pt-4" : "mb-5 pt-2"}`}>
      {helpKey ? <SectionHelp helpKey={helpKey} className="page-heading-help" /> : null}
      {icon ? (
        <div className={`flex justify-center text-gold ${hero ? "mb-3" : "mb-2"}`} aria-hidden>
          <Icon name={icon} size={hero ? 32 : 24} />
        </div>
      ) : null}
      <Heading
        className={
          hero
            ? level === 1
              ? "title-epic text-4xl md:text-6xl"
              : "title-epic text-3xl md:text-5xl"
            : level === 1
              ? "title-tool text-3xl md:text-4xl"
              : "title-tool text-2xl md:text-3xl"
        }
      >
        {title}
      </Heading>
      {subtitle && <p className={`subtitle-flavor mx-auto max-w-2xl ${hero ? "mt-3" : "mt-2"}`}>{subtitle}</p>}
      {children}
    </header>
  );
}

export function Portrait({ name, url, fallen, className = "" }: { name: string; url?: string | null; fallen?: boolean; className?: string }) {
  const safeUrl = isHttpUrl(url) ? url! : null;
  return (
    <div className={`portrait ${fallen ? "fallen" : ""} ${className}`}>
      {safeUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeUrl}
          alt={`Retrato de ${name}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className="portrait-initial">{name.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

export function Skulls({ n, max = 5 }: { n: number; max?: number }) {
  return (
    <span className="skulls" title={`Dificultad ${n} de ${max}`} aria-label={`Dificultad ${n} de ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < n ? "" : "off"}><Icon name="death-skull" /></span>
      ))}
    </span>
  );
}

export function HeroStatusBadge({ status }: { status: HeroStatus }) {
  const cls = status === "activo" ? "badge-venom" : status === "caido" ? "badge-blood" : "badge-ghost";
  const icon: GameIconName = status === "activo" ? "crossed-swords" : status === "caido" ? "tombstone" : "beer-stein";
  return <span className={`badge ${cls}`}><Icon name={icon} /> {heroStatusLabel[status]}</span>;
}

export function LeagueStatusBadge({ status }: { status: LeagueStatus }) {
  const cls = status === "inscripcion" ? "badge-venom" : status === "en_curso" ? "badge-gold" : status === "finalizada" ? "badge-ghost" : "badge-mana";
  return <span className={`badge ${cls}`}>{leagueStatusLabel[status]}</span>;
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const cls = status === "validado" ? "badge-venom" : status === "rechazado" ? "badge-blood" : "badge-mana";
  return <span className={`badge ${cls}`}>{reportStatusLabel[status]}</span>;
}

export function EntryStatusBadge({ status }: { status: EntryStatus }) {
  const cls = status === "aprobada" ? "badge-venom" : status === "rechazada" ? "badge-blood" : "badge-mana";
  return <span className={`badge ${cls}`}>{entryStatusLabel[status]}</span>;
}

export function ValidatedBadge({ validated }: { validated: boolean }) {
  return validated ? (
    <span className="badge badge-gold"><Icon name="checked-shield" /> Validado</span>
  ) : (
    <span className="badge badge-mana"><Icon name="hourglass" /> Pendiente de validar</span>
  );
}

/** Indica que el héroe tiene PX para subir de nivel. */
export function LevelUpReadyBadge() {
  return (
    <span className="badge badge-venom">
      <Icon name="upgrade" /> Puedes subir
    </span>
  );
}

/** Estado vacío anunciado a lectores de pantalla; `action` es el siguiente paso opcional. */
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="py-6 text-center" role="status">
      <p className="subtitle-flavor">{children}</p>
      {action ? <div className="mt-3 flex justify-center">{action}</div> : null}
    </div>
  );
}

