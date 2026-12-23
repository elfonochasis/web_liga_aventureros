"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon, type GameIconName } from "./Icon";
import { parseLeagueSlugFromPath } from "@/lib/nav/league-path";

export interface HudLink {
  href: string;
  label: string;
  icon: GameIconName;
  title: string;
  text: string;
  post?: boolean;
}

/** Path + query para resaltar tabs y cerrar el sheet al cambiar solo `?tab=`. */
function useClientLocation() {
  const [loc, setLoc] = useState({ pathname: "/", search: "" });

  useEffect(() => {
    const sync = () =>
      setLoc({ pathname: window.location.pathname, search: window.location.search });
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

  return loc;
}

/** Hub de liga: primarios + resto (tabs de página cubren el detalle). */
function leagueHubSplit(slug: string): { primary: HudLink[]; more: HudLink[] } {
  const base = `/ligas/${slug}`;
  return {
    primary: [
      { href: "/ligas", label: "Ligas", icon: "knight-banner", title: "Todas las ligas", text: "Volver al listado de ligas" },
      { href: base, label: "Resumen", icon: "castle", title: "Resumen", text: "Pregón y datos de la liga" },
      { href: `${base}?tab=aventuras`, label: "Aventuras", icon: "treasure-map", title: "Aventuras", text: "Misiones de la liga" },
    ],
    more: [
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
 * Consola inferior de navegación (sin cuenta: eso vive en AccountCorner).
 */
export function HudBar({
  lobbyLeft,
  right,
  idle,
  orbs,
}: {
  lobbyLeft: HudLink[];
  right: HudLink[];
  idle: { title: string; text: string };
  orbs: { left: { value: string; label: string; hint?: string }; right: { value: string; label: string; hint?: string } };
}) {
  const { pathname, search } = useClientLocation();
  const [info, setInfo] = useState<{ title: string; text: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [leagueName, setLeagueName] = useState<string | null>(null);

  const leagueSlug = useMemo(() => parseLeagueSlugFromPath(pathname), [pathname]);
  const inLeague = !!leagueSlug;

  const { primary: leftPrimary, more: leftMore } = useMemo(() => {
    if (!leagueSlug) return lobbySplit(lobbyLeft);
    return leagueHubSplit(leagueSlug);
  }, [leagueSlug, lobbyLeft]);

  // Cierra al navegar (incluye solo cambio de ?tab=).
  useEffect(() => setMenuOpen(false), [pathname, search]);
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
      const curRaw = new URLSearchParams(search).get("tab") || "resumen";
      const cur = curRaw === "reglas" || curRaw === "heroes" ? "resumen" : curRaw;
      return (
        pathname.startsWith(pathOnly) &&
        (tab === "resumen" ? cur === "resumen" || !search.includes("tab=") : cur === tab)
      );
    }
    // Hub resumen sin ?tab=
    if (pathOnly.startsWith("/ligas/") && pathOnly !== "/ligas" && !href.includes("?")) {
      const curRaw = new URLSearchParams(search).get("tab");
      const onResumen = !curRaw || curRaw === "resumen" || curRaw === "reglas" || curRaw === "heroes";
      return pathname === pathOnly && onResumen;
    }
    return pathname.startsWith(pathOnly);
  };

  const hoverHandlers = (l: HudLink) => ({
    onMouseEnter: () => setInfo({ title: l.title, text: l.text }),
    onFocus: () => setInfo({ title: l.title, text: l.text }),
    onMouseLeave: () => setInfo(null),
    onBlur: () => setInfo(null),
  });

  const renderBtn = (l: HudLink, opts?: { compact?: boolean; menuItem?: boolean }) => {
    const handlers = opts?.compact ? {} : hoverHandlers(l);
    const cls = `hud-btn ${isActive(l.href) ? "is-active" : ""}`;
    const iconSize = opts?.compact ? 32 : 16;
    const itemRole = opts?.menuItem ? "menuitem" : undefined;
    if (l.post) {
      return (
        <form key={l.href + l.label} action={l.href} method="post" className="contents">
          <button type="submit" className={cls} aria-label={l.title} title={l.text} role={itemRole} {...handlers}>
            <Icon name={l.icon} size={iconSize} />
            <span className="hud-btn-label">{l.label}</span>
          </button>
        </form>
      );
    }
    return (
      <Link
        key={l.href + l.label}
        href={l.href}
        scroll={!l.href.includes("?tab=")}
        className={cls}
        aria-label={l.title}
        title={l.text}
        role={itemRole}
        onClick={() => setMenuOpen(false)}
        {...handlers}
      >
        <Icon name={l.icon} size={iconSize} />
        <span className="hud-btn-label">{l.label}</span>
      </Link>
    );
  };

  const moreToggle = (controlsId: string, compact?: boolean) => (
    <button
      type="button"
      className={`hud-btn ${menuOpen ? "is-active" : ""}`}
      aria-expanded={menuOpen}
      aria-controls={controlsId}
      aria-haspopup="menu"
      aria-label={menuOpen ? "Cerrar más destinos" : "Más destinos"}
      onMouseEnter={() => !compact && setInfo({ title: "Más", text: "Otros destinos de la consola" })}
      onFocus={() => !compact && setInfo({ title: "Más", text: "Otros destinos de la consola" })}
      onMouseLeave={() => !compact && setInfo(null)}
      onBlur={() => !compact && setInfo(null)}
      onClick={() => setMenuOpen((v) => !v)}
    >
      <Icon name="stone-tablet" size={compact ? 32 : 16} />
      <span className="hud-btn-label">Más</span>
    </button>
  );

  const mobilePrimary = leftPrimary.slice(0, 3);

  return (
    <nav className="hud" aria-label="Navegación principal">
      <div className="hud-compact">
        {menuOpen && (
          <>
            <button type="button" className="hud-sheet-backdrop" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} />
            <div className="hud-sheet" id="hud-sheet-mobile">
              <p className="hud-sheet-title">
                {idle.title} <span className="text-muted">· {idle.text}</span>
              </p>
              {inLeague && (
                <p className="mb-2 text-center text-sm text-gold">Liga: {leagueName ?? leagueSlug}</p>
              )}
              <div className="hud-sheet-grid">
                {[...leftMore, ...leftPrimary.slice(3), ...right].map((l) => renderBtn(l, { compact: true }))}
              </div>
              <button type="button" className="hud-btn hud-sheet-more" onClick={() => setMenuOpen(false)}>
                Cerrar
              </button>
            </div>
          </>
        )}
        <div className="hud-compact-row">
          {mobilePrimary.map((l) => renderBtn(l, { compact: true }))}
          {right[0] && renderBtn(right[0], { compact: true })}
          {moreToggle("hud-sheet-mobile", true)}
        </div>
      </div>

      <div className="hud-inner">
        <div className="hud-orb" title={orbs.left.hint ?? orbs.left.label}>
          <div className="orb orb-life">
            <span className="orb-value">{orbs.left.value}</span>
          </div>
          <span className="hud-orb-label">{orbs.left.label}</span>
        </div>

        <div className="hud-buttons hud-buttons--left">
          {leftPrimary.map((l) => renderBtn(l))}
          {leftMore.length > 0 && (
            <div className="hud-more">
              {moreToggle("hud-sheet-desktop")}
              {menuOpen && (
                <>
                  <button
                    type="button"
                    className="hud-sheet-backdrop hud-sheet-backdrop--desktop"
                    aria-label="Cerrar más"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="hud-flyout" id="hud-sheet-desktop" role="menu">
                    {leftMore.map((l) => renderBtn(l, { menuItem: true }))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="hud-info" aria-live="polite">
          <p className="hud-info-title">{shown.title}</p>
          <p className="hud-info-text">{shown.text}</p>
        </div>

        <div className="hud-buttons hud-buttons--right">{right.map((l) => renderBtn(l))}</div>

        <div className="hud-orb" title={orbs.right.hint ?? orbs.right.label}>
          <div className="orb orb-mana">
            <span className="orb-value">{orbs.right.value}</span>
          </div>
          <span className="hud-orb-label">{orbs.right.label}</span>
        </div>
      </div>
    </nav>
  );
}
