"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, type GameIconName } from "./Icon";

export interface HudLink {
  href: string;
  label: string;
  icon: GameIconName;
  title: string;
  text: string;
  /** Formulario POST (cerrar sesión) en lugar de enlace */
  post?: boolean;
}

/**
 * Consola inferior al estilo de Diablo: orbe izquierdo, botones, cuadro de
 * información que describe lo que hay bajo el cursor, botones y orbe derecho.
 */
export function HudBar({
  left,
  right,
  idle,
  orbs,
}: {
  left: HudLink[];
  right: HudLink[];
  idle: { title: string; text: string };
  orbs: { left: { value: string; label: string }; right: { value: string; label: string } };
}) {
  const pathname = usePathname();
  const [info, setInfo] = useState<{ title: string; text: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Cerrar el menú móvil al navegar o con Escape
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const shown = info ?? idle;

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const renderBtn = (l: HudLink) => {
    const handlers = {
      onMouseEnter: () => setInfo({ title: l.title, text: l.text }),
      onFocus: () => setInfo({ title: l.title, text: l.text }),
      onMouseLeave: () => setInfo(null),
      onBlur: () => setInfo(null),
    };
    if (l.post) {
      return (
        <form key={l.href} action={l.href} method="post" className="contents">
          <button type="submit" className="hud-btn" {...handlers}>
            <Icon name={l.icon} size={16} />
            {l.label}
          </button>
        </form>
      );
    }
    return (
      <Link key={l.href} href={l.href} className={`hud-btn ${isActive(l.href) ? "is-active" : ""}`} {...handlers}>
        <Icon name={l.icon} size={16} />
        {l.label}
      </Link>
    );
  };

  const all = [...left, ...right];
  const primary = [left[0], left[1], left[2], right[1]].filter(Boolean);
  const rest = all.filter((l) => !primary.includes(l));

  const compactBtn = (l: HudLink) =>
    l.post ? (
      <form key={l.href} action={l.href} method="post" className="contents">
        <button type="submit" className="hud-btn"><Icon name={l.icon} size={16} />{l.label}</button>
      </form>
    ) : (
      <Link key={l.href} href={l.href} className={`hud-btn ${isActive(l.href) ? "is-active" : ""}`}>
        <Icon name={l.icon} size={16} />
        {l.label}
      </Link>
    );

  return (
    <nav className="hud" aria-label="Navegación principal">
      {/* Consola compacta (móvil y tableta) */}
      <div className="hud-compact">
        {menuOpen && (
          <div className="hud-sheet" id="hud-sheet">
            <p className="hud-sheet-title">{idle.title} <span className="text-muted">· {idle.text}</span></p>
            <div className="hud-sheet-grid">{rest.map(compactBtn)}</div>
          </div>
        )}
        <div className="hud-compact-row">
          {primary.map(compactBtn)}
          <button
            type="button"
            className={`hud-btn ${menuOpen ? "is-active" : ""}`}
            aria-expanded={menuOpen}
            aria-controls="hud-sheet"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <Icon name="spell-book" size={16} />
            Menú
          </button>
        </div>
      </div>

      <div className="hud-inner">
        <div className="hud-orb" title={orbs.left.label}>
          <div className="orb orb-life"><span className="orb-value">{orbs.left.value}</span></div>
          <span className="hud-orb-label">{orbs.left.label}</span>
        </div>
        <div className="hud-mobile">
          <div className="hud-buttons">{left.map(renderBtn)}</div>
          <div className="hud-info" aria-live="polite">
            <span className="hud-info-title">{shown.title}</span>
            <span className="hud-info-text">{shown.text}</span>
          </div>
          <div className="hud-buttons">{right.map(renderBtn)}</div>
        </div>
        <div className="hud-orb" title={orbs.right.label}>
          <div className="orb orb-mana"><span className="orb-value">{orbs.right.value}</span></div>
          <span className="hud-orb-label">{orbs.right.label}</span>
        </div>
      </div>
    </nav>
  );
}
