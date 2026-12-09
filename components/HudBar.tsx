"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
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

function leagueHubLinks(slug: string): HudLink[] {
  const base = `/ligas/${slug}`;
  return [
    { href: base, label: "Resumen", icon: "castle", title: "Resumen", text: "Pregón y datos de la liga" },
    { href: `${base}?tab=reglas`, label: "Reglas", icon: "stone-tablet", title: "Reglas", text: "Normativa de la convocatoria" },
    { href: `${base}?tab=aventuras`, label: "Aventuras", icon: "treasure-map", title: "Aventuras", text: "Misiones de la liga" },
    { href: `${base}?tab=clasificacion`, label: "Clasif.", icon: "podium", title: "Clasificación", text: "Ranking de esta liga" },
    { href: `${base}/tienda`, label: "Tienda", icon: "open-treasure-chest", title: "Tienda", text: "Comercio de la liga" },
    { href: `/gestas?liga=${encodeURIComponent(slug)}`, label: "Gestas", icon: "sword-brandish", title: "Gestas", text: "Hazañas de esta liga" },
    { href: "/ligas", label: "Salir", icon: "exit-door", title: "Salir de la liga", text: "Volver al listado de ligas" },
  ];
}

/**
 * Consola inferior: recibidor vs hub de liga según la ruta.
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
  /** null = sin switch (no es DJ/admin). */
  viewMode?: ViewMode | null;
}) {
  const pathname = useClientPathname();
  const [info, setInfo] = useState<{ title: string; text: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [leagueName, setLeagueName] = useState<string | null>(null);

  const leagueSlug = useMemo(() => parseLeagueSlugFromPath(pathname), [pathname]);
  const inLeague = !!leagueSlug;

  const left = useMemo(() => {
    if (!leagueSlug) return lobbyLeft;
    return leagueHubLinks(leagueSlug);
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
        return pathname.startsWith(pathOnly) && (tab === "resumen" ? cur === "resumen" || !window.location.search.includes("tab=") : cur === tab);
      }
    }
    return pathname.startsWith(pathOnly);
  };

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
      <Link key={l.href + l.label} href={l.href} className={`hud-btn ${isActive(l.href) ? "is-active" : ""}`} {...handlers}>
        <Icon name={l.icon} size={16} />
        <span className="hud-btn-label">{l.label}</span>
      </Link>
    );
  };

  const all = [...left, ...right];
  const primary = [left[0], left[1], left[2], right[0]].filter(Boolean) as HudLink[];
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
      <Link key={l.href + l.label} href={l.href} className={`hud-btn ${isActive(l.href) ? "is-active" : ""}`} aria-label={l.title} title={l.text}>
        <Icon name={l.icon} size={20} />
        <span className="hud-btn-label">{l.label}</span>
      </Link>
    );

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

  const accountSlot = user ? (
    <div className="hud-account">
      {viewSwitch}
      <NotifBell unread={unreadNotifs} />
      <UserMenu displayName={user.displayName} avatarUrl={user.avatarUrl} roleLabel={user.roleLabel} links={user.links} />
    </div>
  ) : null;

  return (
    <nav className="hud" aria-label="Navegación principal">
      <div className="hud-compact">
        {menuOpen && (
          <>
            <button type="button" className="hud-sheet-backdrop" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} />
            <div className="hud-sheet" id="hud-sheet">
              <p className="hud-sheet-title">
                {idle.title} <span className="text-muted">· {idle.text}</span>
              </p>
              {inLeague && (
                <p className="mb-2 text-center text-sm text-gold">
                  Liga: {leagueName ?? leagueSlug}
                </p>
              )}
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
            aria-label={menuOpen ? "Cerrar menú" : "Abrir más destinos"}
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
