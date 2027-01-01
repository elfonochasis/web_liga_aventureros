"use client";

import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";

export type HeroSheetView = "simple" | "classic";

const KEY = "liga_hero_sheet_view";
const Ctx = createContext<{ view: HeroSheetView; setView: (view: HeroSheetView) => void } | null>(null);

/** Recuerda Simple / Clásico y lo comparte con la hoja. */
export function HeroSheetMode({ children }: { children: ReactNode }) {
  const [view, setViewState] = useState<HeroSheetView>("simple");

  /* useLayoutEffect: aplica la vista guardada antes del primer pintado y evita el destello de Simple. */
  useLayoutEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "classic" || saved === "simple") setViewState(saved);
  }, []);

  const setView = (next: HeroSheetView) => {
    setViewState(next);
    window.localStorage.setItem(KEY, next);
    /* Cada vista empieza en su primera pestaña: en Clásico privado esa es la mesa. */
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  };

  return <Ctx.Provider value={{ view, setView }}>{children}</Ctx.Provider>;
}

/** Simple / Clásico, pensado para ir en la cabecera de la ficha. */
export function HeroSheetToggle() {
  const ctx = useContext(Ctx);
  if (!ctx) return null;
  const { view, setView } = ctx;
  return (
    <div className="view-mode-switch hero-sheet-mode" role="group" aria-label="Vista de la hoja">
      <button type="button" className={view === "simple" ? "is-active" : ""} aria-pressed={view === "simple"} onClick={() => setView("simple")} title="Equipo y rasgos en cartas, lo justo para jugar">
        Resumida
      </button>
      <button type="button" className={view === "classic" ? "is-active" : ""} aria-pressed={view === "classic"} onClick={() => setView("classic")} title="Huecos de equipo, mochila y libro, como la hoja de papel">
        Hoja clásica
      </button>
    </div>
  );
}

export function useHeroSheetView(): HeroSheetView {
  return useContext(Ctx)?.view ?? "simple";
}

/** Muestra un árbol u otro según la vista elegida. */
export function HeroSheetViews({ simple, classic }: { simple: ReactNode; classic: ReactNode }) {
  const view = useHeroSheetView();
  return view === "classic" ? classic : simple;
}
