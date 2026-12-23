"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type HeroSheetView = "simple" | "classic";

const KEY = "liga_hero_sheet_view";
const Ctx = createContext<{ view: HeroSheetView; setView: (view: HeroSheetView) => void } | null>(null);

/** Recuerda Simple / Clásico y lo comparte con la hoja. */
export function HeroSheetMode({ children }: { children: ReactNode }) {
  const [view, setViewState] = useState<HeroSheetView>("simple");

  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "classic" || saved === "simple") setViewState(saved);
  }, []);

  const setView = (next: HeroSheetView) => {
    setViewState(next);
    window.localStorage.setItem(KEY, next);
  };

  return (
    <Ctx.Provider value={{ view, setView }}>
      <div className="hero-sheet-mode" role="group" aria-label="Vista de la hoja">
        <button type="button" className={`btn btn-sm ${view === "simple" ? "" : "btn-ghost"}`} aria-pressed={view === "simple"} onClick={() => setView("simple")}>
          Simple
        </button>
        <button type="button" className={`btn btn-sm ${view === "classic" ? "" : "btn-ghost"}`} aria-pressed={view === "classic"} onClick={() => setView("classic")}>
          Clásico
        </button>
      </div>
      {children}
    </Ctx.Provider>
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
