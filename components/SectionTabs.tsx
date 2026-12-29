"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type SectionTab = {
  id: string;
  label: string;
  content: ReactNode;
};

/**
 * Pestañas de sección para fichas largas.
 * El hash de la URL (#hoja, #equipo…) permite enlazar una sección concreta.
 */
export function SectionTabs({
  tabs,
  label = "Secciones",
  below,
  syncHash = true,
  className = "",
}: {
  tabs: SectionTab[];
  label?: string;
  /** Contenido que se pega con las pestañas al hacer scroll (p. ej. PG/CA y atributos). */
  below?: ReactNode;
  /** false en pestañas anidadas: no tocan el hash de la página (lo usa la pestaña exterior). */
  syncHash?: boolean;
  className?: string;
}) {
  const ids = tabs.map((t) => t.id).join("|");
  const firstId = tabs[0]?.id ?? "";
  const [active, setActive] = useState(firstId);
  const stickRef = useRef<HTMLDivElement>(null);

  // Alto del bloque pegado en una variable CSS: lo que se pega debajo (p. ej. el muñeco) sabe dónde empezar.
  useEffect(() => {
    const el = stickRef.current;
    if (!el) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty("--section-stick-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--section-stick-h");
    };
  }, []);

  // useState solo usa el valor inicial en el montaje: si `tabs` cambia y el id
  // activo ya no existe, se corrige durante el render (patrón recomendado por React).
  const selected = tabs.some((t) => t.id === active) ? active : firstId;
  if (selected !== active) setActive(selected);

  useEffect(() => {
    if (!syncHash) return;
    const allowed = ids ? ids.split("|") : [];
    const sync = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash && allowed.includes(hash)) setActive(hash);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [ids, syncHash]);

  if (tabs.length === 0) return null;

  const select = (id: string) => {
    setActive(id);
    if (syncHash) history.replaceState(null, "", `#${id}`);
  };

  // Patrón de pestañas WAI-ARIA: flechas/Inicio/Fin mueven foco y selección.
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowRight" ? (i === last ? 0 : i + 1)
      : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (next < 0) return;
    e.preventDefault();
    select(tabs[next].id);
    document.getElementById(`tab-${tabs[next].id}`)?.focus();
  };

  const nav = (
    <div className={`section-tabs quiet-tabs ${className}`} role="tablist" aria-label={label}>
      {tabs.map((t, i) => {
        const on = selected === t.id;
        return (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            className={`quiet-tab ${on ? "is-active" : ""}`}
            aria-selected={on}
            aria-controls={t.id}
            tabIndex={on ? 0 : -1}
            onClick={() => select(t.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Con tira inferior, el bloque entero se pega; sin ella las pestañas siguen como hasta ahora. */}
      {below ? (
        <div className="section-tabs-stick" ref={stickRef}>
          {nav}
          {below}
        </div>
      ) : (
        nav
      )}
      {tabs.map((t) => (
        <div key={t.id} id={t.id} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={selected !== t.id}>
          {t.content}
        </div>
      ))}
    </>
  );
}
