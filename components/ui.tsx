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
            {icon ? <Icon name={icon} size={18} /> : null}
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

export function PageHeading({
  title,
  subtitle,
  icon,
  children,
  helpKey,
  level = 1,
}: {
  title: string;
  subtitle?: string;
  icon?: GameIconName;
  children?: ReactNode;
  helpKey?: string;
  /** 2 cuando la página ya tiene un h1 en su layout (p. ej. subpáginas de liga). */
  level?: 1 | 2;
}) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <header className="page-heading-wrap mb-10 pt-6 text-center">
      {helpKey ? <SectionHelp helpKey={helpKey} className="page-heading-help" /> : null}
      {icon ? (
        <div className="mb-3 flex justify-center text-gold" aria-hidden>
          <Icon name={icon} size={40} />
        </div>
      ) : null}
      <Heading className={level === 1 ? "title-epic text-5xl md:text-7xl" : "title-epic text-4xl md:text-5xl"}>{title}</Heading>
      {subtitle && <p className="subtitle-flavor mx-auto mt-3 max-w-2xl">{subtitle}</p>}
      {children}
    </header>
  );
}

export function Orb({ value, label, kind, icon }: { value: ReactNode; label: string; kind: "life" | "mana" | "gold" | "soul"; icon?: GameIconName }) {
  return (
    <div className="flex flex-col items-center">
      <div className={`orb orb-${kind}`}>
        {icon && <Icon name={icon} size={32} className="orb-icon" />}
        <span className="orb-value">{value}</span>
      </div>
      <span className="orb-label">{label}</span>
    </div>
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

export function Empty({ children }: { children: ReactNode }) {
  return <p className="subtitle-flavor py-6 text-center">{children}</p>;
}

