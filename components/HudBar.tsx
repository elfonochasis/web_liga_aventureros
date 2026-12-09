"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type GameIconName } from "./Icon";
import { NotifBell } from "./NotifBell";
import { UserMenu, type UserMenuLink } from "./UserMenu";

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
 * Pathname en cliente sin `usePathname` (ese hook rompe el prerender de
 * `/_not-found` y `/_global-error` en Next 16 + React 19 en este proyecto).
 */
function useClientPathname() {
  const [pathname, setPathname] = useState("/");

  useEffect(() => {
    const sync = () => setPathname(window.location.pathname);
    sync();

    const onPop = () => sync();
    window.addEventListener("popstate", onPop);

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
      window.removeEventListener("popstate", onPop);
      window.history.pushState = push;
      window.history.replaceState = replace;
    };
  }, []);

  return pathname;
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
  user,
  unreadNotifs = 0,
}: {
  left: HudLink[];
  right: HudLink[];
  idle: { title: string; text: string };
  orbs: { left: { value: string; label: string }; right: { value: string; label: string } };
  user?: {
    displayName: string;
    avatarUrl: string | null;
    roleLabel: string;
    links: UserMenuLink[];
  } | null;
  unreadNotifs?: number;
}) {
  const pathname = useClientPathname();
  const [info, setInfo] = useState<{ title: string; text: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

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
            <span className="hud-btn-label">{l.label}</span>
          </button>
        </form>
      );
    }
    return (
      <Link key={l.href} href={l.href} className={`hud-btn ${isActive(l.href) ? "is-active" : ""}`} {...handlers}>
        <Icon name={l.icon} size={16} />
        <span className="hud-btn-label">{l.label}</span>
      </Link>
    );
  };

  const all = [...left, ...right];
  const primary = [left[0], left[1], left[2], right[0]].filter(Boolean);
  const rest = all.filter((l) => !primary.includes(l));

  const compactBtn = (l: HudLink) =>
    l.post ? (
      <form key={l.href} action={l.href} method="post" className="contents">
        <button type="submit" className="hud-btn" aria-label={l.title} title={l.text}>
          <Icon name={l.icon} size={20} />
          <span className="hud-btn-label">{l.label}</span>
        </button>
      </form>
    ) : (
      <Link
        key={l.href}
        href={l.href}
        className={`hud-btn ${isActive(l.href) ? "is-active" : ""}`}
        aria-label={l.title}
        title={l.text}
      >
        <Icon name={l.icon} size={20} />
        <span className="hud-btn-label">{l.label}</span>
      </Link>
    );

  const accountSlot = user ? (
    <div className="hud-account">
      <NotifBell unread={unreadNotifs} />
      <UserMenu
        displayName={user.displayName}
        avatarUrl={user.avatarUrl}
        roleLabel={user.roleLabel}
        links={user.links}
      />
    </div>
  ) : null;

  return (
    <nav className="hud" aria-label="Navegación principal">
      <div className="hud-compact">
        {menuOpen && (
          <>
            <button
              type="button"
              className="hud-sheet-backdrop"
              aria-label="Cerrar menú"
              onClick={() => setMenuOpen(false)}
            />
            <div className="hud-sheet" id="hud-sheet">
              <p className="hud-sheet-title">
                {idle.title} <span className="text-muted">· {idle.text}</span>
              </p>
              {accountSlot && <div className="mb-3 flex flex-wrap gap-2 justify-center">{accountSlot}</div>}
              <div className="hud-sheet-grid">{rest.map(compactBtn)}</div>
            </div>
          </>
        )}
        <div className="hud-compact-row">
          {primary.map(compactBtn)}
          <button
            type="button"
            className={`hud-btn ${menuOpen ? "is-active" : ""}`}
            aria-expanded={menuOpen}
            aria-controls="hud-sheet"
            aria-label={menuOpen ? "Cerrar menú de navegación" : "Abrir más destinos de la consola"}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <Icon name="spell-book" size={20} />
            Menú
          </button>
        </div>
      </div>

      <div className="hud-inner">
        <div className="hud-orb" title={orbs.left.label}>
          <div className="orb orb-life">
            <span className="orb-value">{orbs.left.value}</span>
          </div>
          <span className="hud-orb-label">{orbs.left.label}</span>
        </div>
        <div className="hud-mobile">
          <div className="hud-buttons">{left.map(renderBtn)}</div>
          <div className="hud-info" aria-live="polite">
            <p className="hud-info-title">{shown.title}</p>
            <p className="hud-info-text">{shown.text}</p>
          </div>
          <div className="hud-buttons">
            {right.map(renderBtn)}
            {accountSlot}
          </div>
        </div>
        <div className="hud-orb" title={orbs.right.label}>
          <div className="orb orb-mana">
            <span className="orb-value">{orbs.right.value}</span>
          </div>
          <span className="hud-orb-label">{orbs.right.label}</span>
        </div>
      </div>
    </nav>
  );
}
