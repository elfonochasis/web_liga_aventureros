"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { Icon, type GameIconName } from "./Icon";
import { NotifBell } from "./NotifBell";
import { UserMenu, type UserMenuLink } from "./UserMenu";
import { parseLeagueSlugFromPath } from "@/lib/nav/league-path";
import { setViewMode } from "@/app/actions/view-mode";
import type { ViewMode } from "@/lib/view-mode";

export interface HudLink {
  href: string;
  label: string;
  icon: GameIconName;
  title: string;
  text: string;
  post?: boolean;
}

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

/** Hub de liga: primarios + resto (tabs de página cubren el detalle). */
function leagueHubSplit(slug: string): { primary: HudLink[]; more: HudLink[] } {
  const base = `/ligas/${slug}`;
  return {
    primary: [
      { href: "/ligas", label: "Salir", icon: "exit-door", title: "Salir de la liga", text: "Volver al listado de ligas" },
      { href: base, label: "Resumen", icon: "castle", title: "Resumen", text: "Pregón y datos de la liga" },
      { href: `${base}?tab=aventuras`, label: "Aventuras", icon: "treasure-map", title: "Aventuras", text: "Misiones de la liga" },
    ],
    more: [
      { href: `${base}?tab=reglas`, label: "Reglas", icon: "stone-tablet", title: "Reglas", text: "Normativa de la convocatoria" },
      { href: `${base}?tab=clasificacion`, label: "Clasif.", icon: "podium", title: "Clasificación", text: "Ranking de esta liga" },
      { href: `${base}/tienda`, label: "Tienda", icon: "open-treasure-chest", title: "Tienda", text: "Comercio de la liga" },
      { href: `/gestas?liga=${encodeURIComponent(slug)}`, label: "Gestas", icon: "sword-brandish", title: "Gestas", text: "Hazañas de esta liga" },
    ],
  };
}

function lobbySplit(lobbyLeft: HudLink[]): { primary: HudLink[]; more: HudLink[] } {
  return { primary: lobbyLeft.slice(0, 4), more: lobbyLeft.slice(4) };
}

/**
 * Consola inferior: recibidor vs hub de liga según la ruta.
 * Cuenta aislada; móvil con Avisos/Cuenta en la barra; switch DJ en UserMenu.
 */
export function HudBar({
  lobbyLeft,
  right,
  idle,
  orbs,
  user,
  unreadNotifs = 0,
  viewMode = null,
}: {
  lobbyLeft: HudLink[];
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
  viewMode?: ViewMode | null;
}) {
  const pathname = useClientPathname();
  const [info, setInfo] = useState<{ title: string; text: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [leagueName, setLeagueName] = useState<string | null>(null);

  const leagueSlug = useMemo(() => parseLeagueSlugFromPath(pathname), [pathname]);
  const inLeague = !!leagueSlug;

  const { primary: leftPrimary, more: leftMore } = useMemo(() => {
    if (!leagueSlug) return lobbySplit(lobbyLeft);
    return leagueHubSplit(leagueSlug);
  }, [leagueSlug, lobbyLeft]);

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!leagueSlug) {
      setLeagueName(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/leagues/by-slug?slug=${encodeURIComponent(leagueSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled && j?.name) setLeagueName(String(j.name));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [leagueSlug]);

  const shown = info ?? (inLeague && leagueName ? { title: leagueName, text: "Estás en el hub de esta liga" } : idle);

  const isActive = (href: string) => {
    const pathOnly = href.split("?")[0];
    if (pathOnly === "/") return pathname === "/";
    if (href.includes("?tab=")) {
      const tab = new URLSearchParams(href.split("?")[1]).get("tab");
      if (typeof window !== "undefined") {
        const cur = new URLSearchParams(window.location.search).get("tab") || "resumen";
        return (
          pathname.startsWith(pathOnly) &&
          (tab === "resumen" ? cur === "resumen" || !window.location.search.includes("tab=") : cur === tab)
        );
      }
    }
    return pathname.startsWith(pathOnly);
  };

  const hoverHandlers = (l: HudLink) => ({
    onMouseEnter: () => setInfo({ title: l.title, text: l.text }),
    onFocus: () => setInfo({ title: l.title, text: l.text }),
    onMouseLeave: () => setInfo(null),
    onBlur: () => setInfo(null),
  });

  const renderBtn = (l: HudLink, opts?: { compact?: boolean }) => {
    const handlers = opts?.compact ? {} : hoverHandlers(l);
    const cls = `hud-btn ${isActive(l.href) ? "is-active" : ""}`;
    const iconSize = opts?.compact ? 20 : 16;
    if (l.post) {
      return (
        <form key={l.href + l.label} action={l.href} method="post" className="contents">
          <button type="submit" className={cls} aria-label={l.title} title={l.text} {...handlers}>
            <Icon name={l.icon} size={iconSize} />
            <span className="hud-btn-label">{l.label}</span>
          </button>
        </form>
      );
    }
    return (
      <Link key={l.href + l.label} href={l.href} className={cls} aria-label={l.title} title={l.text} {...handlers}>
        <Icon name={l.icon} size={iconSize} />
        <span className="hud-btn-label">{l.label}</span>
      </Link>
    );
  };

  function switchMode(mode: ViewMode) {
    const fd = new FormData();
    fd.set("mode", mode);
    startTransition(() => {
      void setViewMode(fd);
    });
  }

  const viewSwitch =
    viewMode != null ? (
      <div className="view-mode-switch" role="group" aria-label="Vista jugador o director">
        <button
          type="button"
          className={viewMode === "jugador" ? "is-active" : ""}
          disabled={pending}
          onClick={() => switchMode("jugador")}
        >
          Jugador
        </button>
        <button
          type="button"
          className={viewMode === "director" ? "is-active" : ""}
          disabled={pending}
          onClick={() => switchMode("director")}
        >
          Director
        </button>
      </div>
    ) : null;

  const moreToggle = (controlsId: string, compact?: boolean) => (
    <button
      type="button"
      className={`hud-btn ${menuOpen ? "is-active" : ""}`}
      aria-expanded={menuOpen}
      aria-controls={controlsId}
      aria-label={menuOpen ? "Cerrar más destinos" : "Más destinos"}
      onMouseEnter={() => !compact && setInfo({ title: "Más", text: "Otros destinos de la consola" })}
      onFocus={() => !compact && setInfo({ title: "Más", text: "Otros destinos de la consola" })}
      onMouseLeave={() => !compact && setInfo(null)}
      onBlur={() => !compact && setInfo(null)}
      onClick={() => setMenuOpen((v) => !v)}
    >
      <Icon name="spell-book" size={compact ? 20 : 16} />
      <span className="hud-btn-label">Más</span>
    </button>
  );

  const sheetBody = (id: string, extras: HudLink[]) =>
    menuOpen ? (
      <>
        <button type="button" className="hud-sheet-backdrop" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} />
        <div className="hud-sheet" id={id}>
          <p className="hud-sheet-title">
            {idle.title} <span className="text-muted">· {idle.text}</span>
          </p>
          {inLeague && (
            <p className="mb-2 text-center text-sm text-gold">Liga: {leagueName ?? leagueSlug}</p>
          )}
          {viewSwitch && <div className="mb-3 flex justify-center">{viewSwitch}</div>}
          <div className="hud-sheet-grid">{extras.map((l) => renderBtn(l, { compact: true }))}</div>
          <button type="button" className="hud-btn hud-sheet-more" onClick={() => setMenuOpen(false)}>
            Cerrar
          </button>
        </div>
      </>
    ) : null;

  const accountDesktop: ReactNode = user ? (
    <div className="hud-account">
      <NotifBell unread={unreadNotifs} />
      <UserMenu
        displayName={user.displayName}
        avatarUrl={user.avatarUrl}
        roleLabel={user.roleLabel}
        links={user.links}
        headerSlot={viewSwitch}
      />
    </div>
  ) : (
    <div className="hud-account hud-account--empty" aria-hidden />
  );

  /** Móvil: 3 destinos + Avisos + Cuenta (o Entrar + Más si anónimo). */
  const mobilePrimary = leftPrimary.slice(0, 3);
  const mobileExtras = [...leftMore, ...leftPrimary.slice(3), ...right];

  return (
    <nav className="hud" aria-label="Navegación principal">
      <div className="hud-compact">
        {sheetBody("hud-sheet-mobile", mobileExtras)}
        <div className="hud-compact-row">
          {mobilePrimary.map((l) => renderBtn(l, { compact: true }))}
          {user ? (
            <>
              <div className="hud-compact-slot">
                <NotifBell unread={unreadNotifs} />
              </div>
              <div className="hud-compact-slot">
                <UserMenu
                  displayName={user.displayName}
                  avatarUrl={user.avatarUrl}
                  roleLabel={user.roleLabel}
                  links={user.links}
                  headerSlot={
                    <>
                      {viewSwitch}
                      <button type="button" className="user-menu__link" onClick={() => setMenuOpen(true)}>
                        <Icon name="spell-book" size={16} /> Más destinos
                      </button>
                    </>
                  }
                />
              </div>
            </>
          ) : (
            <>
              {right[0] && renderBtn(right[0], { compact: true })}
              {moreToggle("hud-sheet-mobile", true)}
            </>
          )}
        </div>
      </div>

      <div className="hud-inner">
        <div className="hud-orb" title={orbs.left.label}>
          <div className="orb orb-life">
            <span className="orb-value">{orbs.left.value}</span>
          </div>
          <span className="hud-orb-label">{orbs.left.label}</span>
        </div>

        <div className="hud-buttons hud-buttons--left">
          {leftPrimary.map((l) => renderBtn(l))}
          {leftMore.length > 0 && moreToggle("hud-sheet-desktop")}
          {menuOpen && leftMore.length > 0 && (
            <>
              <button
                type="button"
                className="hud-sheet-backdrop hud-sheet-backdrop--desktop"
                aria-label="Cerrar más"
                onClick={() => setMenuOpen(false)}
              />
              <div className="hud-flyout" id="hud-sheet-desktop" role="menu">
                {leftMore.map((l) => renderBtn(l))}
              </div>
            </>
          )}
        </div>

        <div className="hud-info" aria-live="polite">
          <p className="hud-info-title">{shown.title}</p>
          <p className="hud-info-text">{shown.text}</p>
        </div>

        <div className="hud-buttons hud-buttons--right">{right.map((l) => renderBtn(l))}</div>

        {accountDesktop}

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
