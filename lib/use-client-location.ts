"use client";

import { useEffect, useState } from "react";

const EVENT = "liga:navegar";
let patched = false;

/** Parchea pushState/replaceState una sola vez para avisar de cada navegación del router. */
function patchHistory() {
  if (patched || typeof window === "undefined") return;
  patched = true;
  for (const key of ["pushState", "replaceState"] as const) {
    const original = window.history[key].bind(window.history);
    window.history[key] = (...args: Parameters<History["pushState"]>) => {
      const ret = original(...args);
      queueMicrotask(() => window.dispatchEvent(new Event(EVENT)));
      return ret;
    };
  }
}

/** Ruta y query actuales, también en cambios solo de query (p. ej. /fama → /fama?tab=cementerio). */
export function useClientLocation() {
  const [loc, setLoc] = useState({ pathname: "/", search: "" });
  useEffect(() => {
    patchHistory();
    const sync = () => setLoc({ pathname: window.location.pathname, search: window.location.search });
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);
  return loc;
}
