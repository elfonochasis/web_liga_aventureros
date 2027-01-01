"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Icon } from "./Icon";
import { useClientLocation } from "@/lib/use-client-location";
import { SITE_CELL as CELL, SITE_ROOMS, SITE_VIEWBOX, roomCenter, roomForPath, route, routePoints, type RoomAccess, type RoomId } from "@/lib/site-dungeon";

/** El plano completo (símbolos incluidos) solo se descarga al abrirlo o al mostrar intención. */
const loadMap = () => import("./SiteDungeonMap").then((m) => m.SiteDungeonMap);
const SiteDungeonMap = dynamic(loadMap);

type Pt = { x: number; y: number };

const TRAIL_KEY = "liga-rastro";
const VIEW_KEY = "liga-mapa";
const MAX_TRAIL = 120;
/** Casillas por segundo: un pasillo de tres casillas se cruza en menos de medio segundo. */
const SPEED = 14;

const NAMES = new Map(SITE_ROOMS.map((r) => [r.id, r.name]));
const BY_ID = new Map(SITE_ROOMS.map((r) => [r.id, r]));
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

/** Rótulo de la página actual a partir del <title> («Liga de Invierno · Marca del Este» → «Liga de Invierno»). */
function useTitleLabel(key: string) {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const read = () => {
      const t = document.title.split(" · ")[0].trim();
      setLabel(/^(La )?Liga de Aventureros/i.test(t) ? "" : t);
    };
    read();
    const el = document.querySelector("title");
    if (!el) return;
    const mo = new MutationObserver(read);
    mo.observe(el, { childList: true, characterData: true, subtree: true });
    return () => mo.disconnect();
  }, [key]);
  return label;
}

/**
 * Migas de pan visuales: el camino por la mazmorra desde el Gran salón hasta la página actual,
 * con el héroe (círculo rojo) en la sala donde está y el rastro discontinuo por los pasillos.
 * Se amplía al plano completo de la web, con el rastro de toda la visita.
 */
export function DungeonCrumbs({ access, mode, loggedIn }: { access: Record<RoomAccess, boolean>; mode: "franja" | "plano"; loggedIn: boolean }) {
  const { pathname, search } = useClientLocation();
  const [trail, setTrail] = useState<RoomId[]>([]);
  const trailRef = useRef<RoomId[]>([]);
  const [hero, setHero] = useState<Pt | null>(null);
  /** Tramo en curso mientras el héroe camina, y hasta qué sala llega el rastro ya fijado. */
  const [walking, setWalking] = useState<{ done: Pt[]; base: number } | null>(null);
  const [open, setOpen] = useState(mode === "plano");
  const [ready, setReady] = useState(false);
  const frame = useRef(0);

  useEffect(() => {
    trailRef.current = load<unknown[]>(TRAIL_KEY, []).filter(isRoom);
    setTrail(trailRef.current);
    const v = load<string | null>(VIEW_KEY, null);
    if (v === "open" || v === "closed") setOpen(v === "open");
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

  const toggle = () => {
    setOpen((o) => {
      save(VIEW_KEY, o ? "closed" : "open");
      return !o;
    });
  };
  const restart = () => {
    const here = roomForPath(pathname, search);
    trailRef.current = [here];
    setTrail([here]);
    save(TRAIL_KEY, [here]);
  };

  // Migas: del Gran salón a la sala de esta página, y una cámara más si la página está dentro de la sección.
  const here = roomForPath(pathname, search);
  const chain = route("inicio", here).map((id) => BY_ID.get(id)!);
  const room = BY_ID.get(here)!;
  const atRoot = pathname === "/" || pathname + search === room.href || (!room.href.includes("?") && pathname === room.href);
  const titleLabel = useTitleLabel(pathname + search);
  const chamber = !atRoot && titleLabel ? titleLabel : null;

  // El héroe de la franja se desliza hasta la última miga.
  const listRef = useRef<HTMLOListElement>(null);
  const heroRef = useRef<HTMLLIElement>(null);
  const lastX = useRef<number | null>(null);
  useLayoutEffect(() => {
    const list = listRef.current, dot = heroRef.current;
    const target = list?.querySelector<HTMLElement>("[aria-current='page']");
    if (!list || !dot || !target) return;
    const x = target.offsetLeft + 7;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lastX.current === null || reduce) {
      dot.style.transition = "none";
    } else {
      dot.style.transition = "transform .7s cubic-bezier(.65,0,.35,1)";
    }
    dot.style.transform = `translateX(${x}px)`;
    lastX.current = x;
    target.scrollIntoView({ block: "nearest", inline: "end" });
  }, [pathname, search, chamber]);

  const current = trail[trail.length - 1];
  // Mientras camina, el rastro fijo llega a la sala de la que salió y el tramo en curso crece con el héroe.
  const settled = trailPath(walking ? trail.slice(0, walking.base + 1) : trail);
  const visited = new Set(trail);

  return (
    <div className="crumbs-wrap">
      <nav className="crumbs" aria-label="Estás aquí">
        <ol ref={listRef} className="crumbs__list">
          <li ref={heroRef} className="crumbs__hero" aria-hidden="true" />
          {chain.map((r, i) => {
            const isLast = i === chain.length - 1 && !chamber;
            return (
              <li key={r.id} className="crumbs__item">
                {i > 0 && <span className="crumbs__corridor" aria-hidden />}
                <Link href={r.href} className="crumbs__room" aria-current={isLast ? "page" : undefined}>
                  {r.label}
                </Link>
              </li>
            );
          })}
          {chamber && (
            <li className="crumbs__item">
              <span className="crumbs__corridor" aria-hidden />
              <span className="crumbs__room crumbs__room--chamber" aria-current="page">
                {chamber}
              </span>
            </li>
          )}
        </ol>
        <div className="crumbs__tools">
          <button type="button" className="crumbs__btn" onClick={toggle} onPointerEnter={loadMap} onFocus={loadMap} aria-expanded={open} aria-controls="plano-mazmorra">
            <Icon name="treasure-map" size={18} />
            <span>{open ? "Cerrar plano" : "Plano"}</span>
          </button>
          {loggedIn ? (
            <Link href="/cuenta#mazmorra" className="crumbs__btn" title="Ajustes de la navegación por la mazmorra">
              <span>Ajustes</span>
            </Link>
          ) : null}
        </div>
      </nav>
      {open && (
        <div id="plano-mazmorra" className="crumbs-map">
          <div className="crumbs-map__plan">
            <style>{[...visited].map((id) => `.crumbs-map [data-room="${id}"] .dg-floor{fill:var(--hm-visited)}`).join("")}</style>
            <SiteDungeonMap access={access} />
            <svg viewBox={SITE_VIEWBOX} className="crumbs-map__layer" aria-hidden="true" focusable="false">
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
          <div className="crumbs-map__foot">
            <span>
              {current ? `Estás en ${NAMES.get(current)}. ` : ""}
              {visited.size} {visited.size === 1 ? "sala visitada" : "salas visitadas"} en esta visita.
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={restart}>
              Nueva expedición
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
