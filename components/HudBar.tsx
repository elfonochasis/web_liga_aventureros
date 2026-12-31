"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type GameIconName } from "./Icon";

export interface HudLink {
  href: string;
  label: string;
  icon: GameIconName;
  title: string;
  text: string;
  post?: boolean;
  /** Acción principal (p. ej. «Unirse»): se pinta como botón de rúbrica. */
  primary?: boolean;
}

/** Path + query para resaltar la sección activa y cerrar el menú al navegar. */
function useClientLocation() {
  const [loc, setLoc] = useState({ pathname: "/", search: "" });

  useEffect(() => {
    const sync = () => setLoc({ pathname: window.location.pathname, search: window.location.search });
    sync();
    window.addEventListener("popstate", sync);
    const wrap =
      (fn: History["pushState"]) =>
      (...args: Parameters<History["pushState"]>) => {
        const ret = fn.apply(window.history, args);
        queueMicrotask(sync);
        return ret;
      };
    const push = window.history.pushState.bind(window.history);
    const replace = window.history.replaceState.bind(window.history);
    window.history.pushState = wrap(push);
    window.history.replaceState = wrap(replace);
    return () => {
      window.removeEventListener("popstate", sync);
      window.history.pushState = push;
      window.history.replaceState = replace;
    };
  }, []);

  return loc;
}

/**
 * Navegación principal. Escritorio: enlaces de texto en la cabecera superior.
 * Móvil: barra de pestañas inferior con cuatro destinos y «Más».
 * La cuenta (avisos, menú, interruptor de vista) vive en AccountCorner.
 */
export function HudBar({ sections, personal }: { sections: HudLink[]; personal: HudLink[] }) {
  const { pathname, search } = useClientLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname, search]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) => {
    const path = href.split("?")[0];
    return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`);
  };

  const item = (l: HudLink, cls: string, iconSize: number, showIcon = true) => {
    const active = isActive(l.href);
    const className = `${cls}${active ? " is-active" : ""}${l.primary ? " is-primary" : ""}`;
    const body = (
      <>
        {showIcon ? <Icon name={l.icon} size={iconSize} /> : null}
        <span className={`${cls.split(" ").pop()}__label`}>{l.label}</span>
      </>
    );
    if (l.post) {
      return (
        <form key={l.href + l.label} action={l.href} method="post" className="contents">
          <button type="submit" className={className} title={l.text}>
            {body}
          </button>
        </form>
      );
    }
    return (
      <Link
        key={l.href + l.label}
        href={l.href}
        className={className}
        title={l.text}
        aria-current={active ? "page" : undefined}
        onClick={() => setMenuOpen(false)}
      >
        {body}
      </Link>
    );
  };

  // Móvil: Inicio, las dos secciones más usadas y lo personal (Héroes o Entrar). El resto, en «Más».
  const tabs = [sections[0], sections[1], sections[2], personal[0]].filter(Boolean) as HudLink[];
  const rest = [...sections.slice(3), ...personal.slice(1)];

  return (
    <>
      <nav className="topnav" aria-label="Secciones">
        <div className="topnav__sections">{sections.slice(1).map((l) => item(l, "topnav__link", 16, false))}</div>
        <div className="topnav__personal">{personal.map((l) => item(l, l.primary ? "btn btn-blood btn-sm topnav__cta" : "topnav__link", 16))}</div>
      </nav>

      <nav className="tabbar" aria-label="Navegación principal">
        {menuOpen && (
          <>
            <button type="button" className="tabbar__backdrop" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} />
            <div className="tabbar__sheet" id="tabbar-sheet">
              {rest.map((l) => item(l, "tabbar__sheet-link", 24))}
            </div>
          </>
        )}
        <div className="tabbar__row">
          {tabs.map((l) => item(l, "tabbar__tab", 24))}
          <button
            type="button"
            className={`tabbar__tab${menuOpen ? " is-active" : ""}`}
            aria-expanded={menuOpen}
            aria-controls="tabbar-sheet"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <Icon name="stone-tablet" size={24} />
            <span className="tabbar__tab__label">Más</span>
          </button>
        </div>
      </nav>
    </>
  );
}
