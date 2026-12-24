import Link from "next/link";
import { Icon, type GameIconName } from "@/components/Icon";

export type LeagueTab = { id: string; label: string; icon: GameIconName; short?: string };

/** Barra de pestañas del hub de liga: sticky; en móvil Tienda/Forjar van fuera del scroll. */
export function LeagueTabs({
  slug,
  tabs,
  current,
  extra,
}: {
  slug: string;
  tabs: LeagueTab[];
  current: string;
  /** Enlaces extra (tienda, forja). En móvil no entran en la fila con scroll. */
  extra?: { href: string; label: string; icon: GameIconName }[];
}) {
  return (
    <nav className="league-tabs" aria-label="Secciones de la liga">
      <div className="league-tabs-track">
        {tabs.map((t) => {
          const active = current === t.id;
          return (
            <Link
              key={t.id}
              href={`/ligas/${slug}?tab=${t.id}`}
              scroll={false}
              prefetch
              className={`league-tab ${active ? "is-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon name={t.icon} size={16} />
              <span className="league-tab-label">{t.short ?? t.label}</span>
            </Link>
          );
        })}
      </div>
      {extra && extra.length > 0 && (
        <div className="league-tabs-actions">
          {extra.map((e) => (
            <Link key={e.href} href={e.href} className="league-tab league-tab-extra">
              <Icon name={e.icon} size={16} />
              <span className="league-tab-label">{e.label}</span>
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
