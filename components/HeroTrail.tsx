"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { useClientLocation } from "@/lib/use-client-location";
import { SITE_CELL as CELL, SITE_ROOMS, SITE_VIEWBOX, roomCenter, roomForPath, route, routePoints, type RoomId } from "@/lib/site-dungeon";

type Pt = { x: number; y: number };
type View = "auto" | "mini" | "open" | "folded";

const TRAIL_KEY = "liga-rastro";
const VIEW_KEY = "liga-mapa";
const MAX_TRAIL = 120;
/** Casillas por segundo: un pasillo de tres casillas se cruza en menos de medio segundo. */
const SPEED = 14;

const NAMES = new Map(SITE_ROOMS.map((r) => [r.id, r.name]));
const isRoom = (v: unknown): v is RoomId => typeof v === "string" && NAMES.has(v as RoomId);

// sessionStorage puede no existir o lanzar (modo privado, iframes): el mapa funciona igual sin memoria.
function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* sin memoria: no pasa nada */
  }
}

/** Pasillos recorridos, cada uno una sola vez: volver por el mismo pasillo no amontona trazos. */
function trailPath(trail: RoomId[]): string {
  const seen = new Set<string>();
  let d = "";
  for (let i = 1; i < trail.length; i++) {
    const key = [trail[i - 1], trail[i]].sort().join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    d += toPath(routePoints([trail[i - 1], trail[i]]));
  }
  return d;
}

/** Punto a una distancia dada sobre una polilínea, y la polilínea recorrida hasta él. */
function along(pts: Pt[], dist: number): { at: Pt; done: Pt[] } {
  const done: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (dist <= seg) {
      const k = seg ? dist / seg : 1;
      const at = { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k };
      return { at, done: [...done, at] };
    }
    dist -= seg;
    done.push(pts[i]);
  }
  return { at: pts[pts.length - 1], done };
}

const length = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);
const toPath = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${(p.x * CELL).toFixed(1)} ${(p.y * CELL).toFixed(1)}`).join("");

/**
 * Minimapa de la expedición: el héroe (círculo rojo) camina por el plano de la web
 * de sala en sala según se navega, y deja detrás un rastro discontinuo durante la visita.
 */
export function HeroTrail({ children }: { children: ReactNode }) {
  const { pathname, search } = useClientLocation();
  const [trail, setTrail] = useState<RoomId[]>([]);
  const trailRef = useRef<RoomId[]>([]);
  const [hero, setHero] = useState<Pt | null>(null);
  /** Tramo en curso mientras el héroe camina, y hasta qué sala llega el rastro ya fijado. */
  const [walking, setWalking] = useState<{ done: Pt[]; base: number } | null>(null);
  const [view, setView] = useState<View>("auto");
  const [ready, setReady] = useState(false);
  const frame = useRef(0);

  useEffect(() => {
    trailRef.current = load<unknown[]>(TRAIL_KEY, []).filter(isRoom);
    setTrail(trailRef.current);
    const v = load<View>(VIEW_KEY, "auto");
    setView(["auto", "mini", "open", "folded"].includes(v) ? v : "auto");
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const room = roomForPath(pathname, search);
    const prev = trailRef.current;
    const last = prev[prev.length - 1];
    if (last === room) {
      setHero(roomCenter(room));
      return;
    }
    const steps = last ? route(last, room) : [room];
    const next = [...prev, ...(last ? steps.slice(1) : steps)].slice(-MAX_TRAIL);
    const base = next.length - steps.length;
    trailRef.current = next;
    setTrail(next);
    save(TRAIL_KEY, next);

    const pts = last ? routePoints(steps) : [];
    cancelAnimationFrame(frame.current);
    if (pts.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setWalking(null);
      setHero(roomCenter(room));
      return;
    }
    const total = length(pts);
    const duration = Math.min(1800, Math.max(450, (total / SPEED) * 1000));
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const { at, done } = along(pts, total * eased);
      setHero(at);
      setWalking(t < 1 ? { done, base } : null);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [pathname, search, ready]);

  useEffect(() => {
    if (view !== "open") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setView("mini");
        save(VIEW_KEY, "mini");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  const changeView = (v: View) => {
    setView(v);
    save(VIEW_KEY, v);
  };
  const restart = () => {
    const here = roomForPath(pathname, search);
    trailRef.current = [here];
    setTrail([here]);
    save(TRAIL_KEY, [here]);
  };

  const current = trail[trail.length - 1];
  // Mientras camina, el rastro fijo llega a la sala de la que salió y el tramo en curso crece con el héroe.
  const settled = trailPath(walking ? trail.slice(0, walking.base + 1) : trail);
  const visited = new Set(trail);

  return (
    <aside className={`hero-map is-${view}`} aria-label="Mapa de tu expedición">
      <button type="button" className="hero-map__fab" onClick={() => changeView("mini")} aria-label="Mostrar el mapa de tu expedición">
        <span className="hero-map__dot" aria-hidden />
        <Icon name="treasure-map" size={22} />
      </button>
      <div className="hero-map__card">
        <div className="hero-map__bar">
          <p className="hero-map__where" aria-live="polite">
            <span className="hero-map__dot" aria-hidden />
            <span>{current ? NAMES.get(current) : "Entrando…"}</span>
          </p>
          <div className="hero-map__tools">
            {view === "open" ? (
              <button type="button" className="hero-map__btn" onClick={() => changeView("mini")} aria-label="Reducir el mapa">
                <Icon name="upgrade" size={16} className="rotate-180" />
              </button>
            ) : (
              <button type="button" className="hero-map__btn" onClick={() => changeView("open")} aria-label="Ampliar el mapa">
                <Icon name="upgrade" size={16} />
              </button>
            )}
            <button type="button" className="hero-map__btn" onClick={() => changeView("folded")} aria-label="Plegar el mapa">
              <Icon name="cancel" size={16} />
            </button>
          </div>
        </div>
        <div className="hero-map__plan">
          <style>{[...visited].map((id) => `.hero-map [data-room="${id}"] .dg-floor{fill:var(--hm-visited)}`).join("")}</style>
          {children}
          <svg viewBox={SITE_VIEWBOX} className="hero-map__layer" aria-hidden="true" focusable="false">
            {settled && <path d={settled} className="hero-map__trail" />}
            {walking && walking.done.length > 1 && <path d={toPath(walking.done)} className="hero-map__trail" />}
            {hero && (
              <g transform={`translate(${hero.x * CELL} ${hero.y * CELL})`}>
                <circle r={CELL * 0.75} className="hero-map__halo" />
                <circle r={CELL * 0.42} className="hero-map__hero" />
              </g>
            )}
          </svg>
        </div>
        {view === "open" && (
          <div className="hero-map__foot">
            <span>
              {visited.size} {visited.size === 1 ? "sala visitada" : "salas visitadas"} en esta visita
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={restart}>
              Nueva expedición
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
